from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import logging
import uuid
import bcrypt
import jwt
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Dict, Any

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

from seed_data import COURSE

# ----- Setup -----
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"

app = FastAPI()
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


# ----- Helpers -----
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))


def create_access_token(user_id: str, email: str, role: str = "user") -> str:
    payload = {"sub": user_id, "email": email, "role": role, "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


# Admin credentials (loaded from env)
ADMIN_TC = os.environ['ADMIN_TC']
ADMIN_PASSWORD = os.environ['ADMIN_PASSWORD']


def create_admin_token() -> str:
    payload = {"sub": "admin", "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(days=7), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def require_admin(request: Request) -> dict:
    # Admin auth uses Authorization Bearer ONLY (no cookie fallback)
    # so a regular user's access_token cookie can't accidentally trigger 403.
    auth = request.headers.get("Authorization", "")
    token = auth[7:] if auth.startswith("Bearer ") else None
    if not token:
        raise HTTPException(status_code=401, detail="Yetkilendirme gerekli")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Sadece admin")
        return {"id": "admin", "role": "admin"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Oturum süresi doldu")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Geçersiz token")


def serialize_user(u: dict) -> dict:
    return {
        "id": u["id"],
        "email": u["email"],
        "name": u.get("name", ""),
        "xp": u.get("xp", 0),
        "streak": u.get("streak", 0),
        "hearts": u.get("hearts", 5),
        "hearts_updated_at": u.get("hearts_updated_at"),
        "completed_lessons": u.get("completed_lessons", []),
        "last_lesson_date": u.get("last_lesson_date"),
        "avatar": u.get("avatar", "🌟"),
        "achievements": u.get("achievements", []),
        "showcase_badges": list(u.get("showcase_badges", []) or [])[:3],
        "streak_freezes": u.get("streak_freezes", 0),
        "is_admin": bool(u.get("is_admin", False)),
        "is_premium": bool(u.get("is_premium", False)),
        "premium_until": u.get("premium_until"),
        "bio": u.get("bio", ""),
        "avatar_url": u.get("avatar_url", ""),
        "weekly_xp": int(u.get("weekly_xp", 0) or 0),
    }


# ----- Achievements / Badges -----
BADGES = [
    {"id": "first_step", "name": "İlk Adım", "icon": "🎯", "desc": "İlk dersini tamamla"},
    {"id": "five_lessons", "name": "Beşli Atak", "icon": "⭐", "desc": "5 ders tamamla"},
    {"id": "ten_lessons", "name": "Onlu Vuruş", "icon": "✨", "desc": "10 ders tamamla"},
    {"id": "twenty_lessons", "name": "Çalışkan", "icon": "📚", "desc": "20 ders tamamla"},
    {"id": "all_lessons", "name": "Bitirici", "icon": "🎓", "desc": "Tüm dersleri bitir"},
    {"id": "streak_3", "name": "3 Gün Seri", "icon": "🔥", "desc": "3 günlük streak"},
    {"id": "streak_7", "name": "Haftalık", "icon": "🌟", "desc": "7 günlük streak"},
    {"id": "streak_30", "name": "Aylık Şampiyon", "icon": "👑", "desc": "30 günlük streak"},
    {"id": "xp_100", "name": "Yüzlük", "icon": "💯", "desc": "100 XP topla"},
    {"id": "xp_500", "name": "Beş Yüzlük", "icon": "💎", "desc": "500 XP topla"},
    {"id": "xp_1000", "name": "Bin XP Ustası", "icon": "🏆", "desc": "1000 XP topla"},
    {"id": "perfect", "name": "Mükemmel", "icon": "🎖️", "desc": "Bir dersi hatasız bitir"},
]
BADGE_BY_ID = {b["id"]: b for b in BADGES}

STREAK_FREEZE_MAX = 3
STREAK_FREEZE_EVERY = 5  # +1 freeze every N-day streak milestone


def compute_new_badges(state: dict, perfect_run: bool, total_lessons: int, custom_badges: Optional[List[dict]] = None):
    """Return (full_achievement_list, newly_unlocked_ids).

    Built-in rules + admin-defined custom_badges with rule={type, threshold}.
    """
    earned = list(state.get("achievements", []) or [])
    earned_set = set(earned)
    completed_count = len(state.get("completed_lessons", []) or [])
    xp = state.get("xp", 0)
    streak = state.get("streak", 0)
    rules = [
        ("first_step", completed_count >= 1),
        ("five_lessons", completed_count >= 5),
        ("ten_lessons", completed_count >= 10),
        ("twenty_lessons", completed_count >= 20),
        ("all_lessons", total_lessons > 0 and completed_count >= total_lessons),
        ("streak_3", streak >= 3),
        ("streak_7", streak >= 7),
        ("streak_30", streak >= 30),
        ("xp_100", xp >= 100),
        ("xp_500", xp >= 500),
        ("xp_1000", xp >= 1000),
        ("perfect", perfect_run),
    ]
    # Add admin-defined custom rules (skip 'manual' type)
    for cb in (custom_badges or []):
        rule = cb.get("rule") or {}
        rtype = rule.get("type")
        thr = int(rule.get("threshold", 0) or 0)
        if rtype == "lessons_count":
            cond = completed_count >= thr
        elif rtype == "xp":
            cond = xp >= thr
        elif rtype == "streak":
            cond = streak >= thr
        else:
            continue  # manual or unknown → admin assigns directly
        rules.append((cb["id"], cond))
    new_ids = []
    for bid, cond in rules:
        if cond and bid not in earned_set:
            earned.append(bid)
            earned_set.add(bid)
            new_ids.append(bid)
    return earned, new_ids


def _iso_week_id(dt: Optional[datetime] = None) -> str:
    dt = dt or datetime.now(timezone.utc)
    y, w, _ = dt.isocalendar()
    return f"{y}-W{w:02d}"


def _days_between_iso(date_str: str) -> Optional[int]:
    """Days from date_str (YYYY-MM-DD) to today (UTC). None if unparseable."""
    if not date_str:
        return None
    try:
        d = datetime.fromisoformat(date_str).date()
    except Exception:
        return None
    return (datetime.now(timezone.utc).date() - d).days


# ----- Hearts regeneration: +1 heart every 30 minutes, capped at MAX -----
HEARTS_MAX = 5
HEARTS_REGEN_MIN = 30


async def apply_hearts_regen(user: dict) -> dict:
    hearts = user.get("hearts", HEARTS_MAX)
    if hearts >= HEARTS_MAX:
        return user
    hua = user.get("hearts_updated_at")
    if not hua:
        # initialize timer from now (no instant gain)
        now_iso = datetime.now(timezone.utc).isoformat()
        await db.users.update_one({"id": user["id"]}, {"$set": {"hearts_updated_at": now_iso}})
        user["hearts_updated_at"] = now_iso
        return user
    try:
        last = datetime.fromisoformat(hua)
        if last.tzinfo is None:
            last = last.replace(tzinfo=timezone.utc)
    except Exception:
        last = datetime.now(timezone.utc)
    elapsed_min = (datetime.now(timezone.utc) - last).total_seconds() / 60
    add = int(elapsed_min // HEARTS_REGEN_MIN)
    if add <= 0:
        return user
    new_hearts = min(HEARTS_MAX, hearts + add)
    if new_hearts >= HEARTS_MAX:
        new_hua = None  # full → stop timer
    else:
        new_hua = (last + timedelta(minutes=add * HEARTS_REGEN_MIN)).isoformat()
    update = {"hearts": new_hearts, "hearts_updated_at": new_hua}
    await db.users.update_one({"id": user["id"]}, {"$set": update})
    user["hearts"] = new_hearts
    user["hearts_updated_at"] = new_hua
    return user


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Yetkilendirme gerekli")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="Kullanıcı bulunamadı")
        # Apply hearts regen on every authenticated request
        user = await apply_hearts_regen(user)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Oturum süresi doldu")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Geçersiz token")


def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7 * 24 * 60 * 60,
        path="/",
    )


# ----- Models -----
class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str = Field(min_length=1)


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class CompleteLessonIn(BaseModel):
    lesson_id: str
    correct_count: int
    total: int


class ChatIn(BaseModel):
    message: str
    session_id: Optional[str] = None


class AdminLoginIn(BaseModel):
    tc: str
    password: str


class UnitIn(BaseModel):
    title: str
    icon: str = "star"
    color: str = "primary"
    level: str = "A1"
    order: Optional[int] = None


class LessonIn(BaseModel):
    unit_id: str
    title: str
    xp: int = 15
    exercises: List[Dict[str, Any]] = Field(default_factory=list)
    order: Optional[int] = None


class LessonUpdateIn(BaseModel):
    title: Optional[str] = None
    xp: Optional[int] = None
    exercises: Optional[List[Dict[str, Any]]] = None
    order: Optional[int] = None


class UnitUpdateIn(BaseModel):
    title: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    level: Optional[str] = None
    order: Optional[int] = None


# ----- Auth -----
@api.post("/auth/register")
async def register(data: RegisterIn, response: Response):
    email = data.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=400, detail="Bu e-posta zaten kayıtlı")
    user_id = str(uuid.uuid4())
    user = {
        "id": user_id,
        "email": email,
        "name": data.name,
        "password_hash": hash_password(data.password),
        "xp": 0,
        "streak": 0,
        "hearts": 5,
        "completed_lessons": [],
        "last_lesson_date": None,
        "avatar": "🌟",
        "achievements": [],
        "streak_freezes": 0,
        "is_admin": False,
        "is_premium": False,
        "premium_until": None,
        "bio": "",
        "avatar_url": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user)
    token = create_access_token(user_id, email)
    set_auth_cookie(response, token)
    return {"user": serialize_user(user), "token": token}


@api.post("/auth/login")
async def login(data: LoginIn, response: Response):
    email = data.email.lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="E-posta veya şifre hatalı")
    role = "admin" if user.get("is_admin") else "user"
    token = create_access_token(user["id"], email, role=role)
    set_auth_cookie(response, token)
    return {"user": serialize_user(user), "token": token}


@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return serialize_user(user)


# ----- Course / Lessons (DB-backed) -----
async def _build_course():
    units = await db.units.find({}, {"_id": 0}).sort("order", 1).to_list(200)
    # Batch-fetch all lessons (avoid N+1)
    all_lessons = await db.lessons.find(
        {}, {"_id": 0, "exercises": 0}
    ).sort("order", 1).to_list(2000)
    by_unit: Dict[str, list] = {}
    for l in all_lessons:
        by_unit.setdefault(l["unit_id"], []).append(l)
    for u in units:
        u["lessons"] = by_unit.get(u["id"], [])
    return {"id": "a1", "title": "A1 - Başlangıç", "description": "Almanca'ya ilk adımınız", "units": units}


async def _get_lesson_db(lesson_id: str):
    return await db.lessons.find_one({"id": lesson_id}, {"_id": 0})


@api.get("/course")
async def course():
    return await _build_course()


@api.get("/lesson/{lesson_id}")
async def lesson(lesson_id: str, user: dict = Depends(get_current_user)):
    l = await _get_lesson_db(lesson_id)
    if not l:
        raise HTTPException(status_code=404, detail="Ders bulunamadı")
    return l


def _today_str() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def _yesterday_str() -> str:
    return (datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat()


@api.post("/lesson/complete")
async def complete_lesson(data: CompleteLessonIn, user: dict = Depends(get_current_user)):
    l = await _get_lesson_db(data.lesson_id)
    if not l:
        raise HTTPException(status_code=404, detail="Ders bulunamadı")

    earned_xp = max(5, int(l["xp"] * (data.correct_count / max(1, data.total))))
    today = _today_str()
    last = user.get("last_lesson_date")
    prev_streak = user.get("streak", 0)
    new_streak = prev_streak
    freezes = int(user.get("streak_freezes", 0) or 0)
    freeze_used = False

    if last == today:
        # already counted today
        pass
    elif last == _yesterday_str():
        new_streak += 1
    else:
        # Missed at least 1 day — try to use a streak freeze if exactly 1 day was missed
        days_gap = _days_between_iso(last) if last else None
        if last and days_gap == 2 and freezes > 0 and prev_streak > 0:
            freezes -= 1
            new_streak += 1
            freeze_used = True
        else:
            new_streak = 1

    # Streak freeze rewards: +1 freeze when crossing a multiple of STREAK_FREEZE_EVERY
    freeze_rewarded = False
    if (
        new_streak > prev_streak
        and new_streak >= STREAK_FREEZE_EVERY
        and (new_streak // STREAK_FREEZE_EVERY) > (prev_streak // STREAK_FREEZE_EVERY)
        and freezes < STREAK_FREEZE_MAX
    ):
        freezes += 1
        freeze_rewarded = True

    completed = list(user.get("completed_lessons", []))
    if data.lesson_id not in completed:
        completed.append(data.lesson_id)

    new_xp = user.get("xp", 0) + earned_xp
    hearts_lost = max(0, data.total - data.correct_count)
    cur_hearts = user.get("hearts", HEARTS_MAX)
    is_premium = _is_user_premium(user)
    if is_premium:
        new_hearts = HEARTS_MAX
        new_hua = None
    else:
        new_hearts = max(0, cur_hearts - hearts_lost)
        # Start regen timer if hearts went below max (and weren't already counting)
        new_hua = user.get("hearts_updated_at")
        if new_hearts < HEARTS_MAX and (new_hua is None or new_hearts < cur_hearts):
            new_hua = datetime.now(timezone.utc).isoformat()
        if new_hearts >= HEARTS_MAX:
            new_hua = None

    # Compute badges (built-in + admin custom)
    perfect_run = (data.correct_count >= data.total and data.total > 0)
    total_lessons = await db.lessons.count_documents({})
    custom_badges = await db.custom_badges.find({}, {"_id": 0}).to_list(500)
    state_for_badges = {
        "achievements": user.get("achievements", []),
        "completed_lessons": completed,
        "xp": new_xp,
        "streak": new_streak,
    }
    full_achievements, new_badges = compute_new_badges(state_for_badges, perfect_run, total_lessons, custom_badges)

    # Weekly XP tracking (resets on ISO week change)
    cur_week = _iso_week_id()
    last_week = user.get("weekly_xp_week")
    weekly_xp = int(user.get("weekly_xp", 0) or 0)
    weekly_xp = (weekly_xp + earned_xp) if last_week == cur_week else earned_xp

    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {
            "xp": new_xp,
            "streak": new_streak,
            "hearts": new_hearts,
            "hearts_updated_at": new_hua,
            "completed_lessons": completed,
            "last_lesson_date": today,
            "achievements": full_achievements,
            "streak_freezes": freezes,
            "weekly_xp": weekly_xp,
            "weekly_xp_week": cur_week,
        }},
    )
    # Build badge metadata for new_badges (built-in + custom)
    custom_by_id = {cb["id"]: cb for cb in custom_badges}
    nb_meta = []
    for b in new_badges:
        if b in BADGE_BY_ID:
            nb_meta.append(BADGE_BY_ID[b])
        elif b in custom_by_id:
            cb = custom_by_id[b]
            nb_meta.append({"id": cb["id"], "name": cb["name"], "icon": cb["icon"], "desc": cb.get("desc", "")})
    return {
        "earned_xp": earned_xp,
        "xp": new_xp,
        "streak": new_streak,
        "hearts": new_hearts,
        "hearts_updated_at": new_hua,
        "completed_lessons": completed,
        "achievements": full_achievements,
        "streak_freezes": freezes,
        "new_badges": nb_meta,
        "freeze_used": freeze_used,
        "freeze_rewarded": freeze_rewarded,
        "perfect": perfect_run,
        "weekly_xp": weekly_xp,
    }


# ----- Leaderboard -----
@api.get("/leaderboard")
async def leaderboard():
    cursor = db.users.find(
        {},
        {"_id": 0, "id": 1, "name": 1, "xp": 1, "avatar": 1, "streak": 1, "is_premium": 1, "avatar_url": 1, "premium_until": 1},
    ).sort("xp", -1).limit(20)
    rows = await cursor.to_list(20)
    # Compute live is_premium (handles expiry)
    for r in rows:
        if r.get("is_premium"):
            pu = r.get("premium_until")
            if pu:
                try:
                    if datetime.fromisoformat(pu) <= datetime.now(timezone.utc):
                        r["is_premium"] = False
                except Exception:
                    pass
        r.pop("premium_until", None)
        r["is_premium"] = bool(r.get("is_premium"))
    return rows


# ----- AI Tutor -----
TUTOR_SYSTEM = (
    "Sen 'Klar' adlı, Türkçe konuşan kullanıcılara Almanca öğreten samimi bir AI öğretmensin. "
    "Cevapların KISA olsun (3-5 cümle). Almanca cümleler kullandığında, hemen ardından parantez içinde Türkçe açıklama ekle. "
    "Kullanıcının seviyesine göre (A1) basit Almanca kullan. Hatalarını nazikçe düzelt. "
    "Kullanıcıyı motive et, sohbeti canlı tut, sorular sor."
)


@api.post("/tutor/chat")
async def tutor_chat(data: ChatIn, user: dict = Depends(get_current_user)):
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="LLM anahtarı yok")

    session_id = data.session_id or f"{user['id']}-tutor"

    # load prior history from db
    history = await db.tutor_messages.find(
        {"user_id": user["id"], "session_id": session_id},
        {"_id": 0}
    ).sort("ts", 1).to_list(50)

    chat = LlmChat(api_key=api_key, session_id=session_id, system_message=TUTOR_SYSTEM).with_model("anthropic", "claude-sonnet-4-5-20250929")

    # replay history into chat (library manages its own history per session)
    # For simplicity, send only the latest user message
    msg = UserMessage(text=data.message)
    try:
        response_text = await chat.send_message(msg)
    except Exception as e:
        logger.exception("Tutor error")
        raise HTTPException(status_code=500, detail=f"AI hatası: {str(e)}")

    now = datetime.now(timezone.utc).isoformat()
    await db.tutor_messages.insert_many([
        {"user_id": user["id"], "session_id": session_id, "role": "user", "text": data.message, "ts": now},
        {"user_id": user["id"], "session_id": session_id, "role": "assistant", "text": response_text, "ts": now},
    ])
    return {"reply": response_text, "session_id": session_id}


@api.get("/tutor/history")
async def tutor_history(user: dict = Depends(get_current_user)):
    session_id = f"{user['id']}-tutor"
    msgs = await db.tutor_messages.find(
        {"user_id": user["id"], "session_id": session_id},
        {"_id": 0, "role": 1, "text": 1, "ts": 1}
    ).sort("ts", 1).to_list(200)
    return msgs


@api.delete("/tutor/history")
async def tutor_clear_history(user: dict = Depends(get_current_user)):
    session_id = f"{user['id']}-tutor"
    res = await db.tutor_messages.delete_many({"user_id": user["id"], "session_id": session_id})
    return {"ok": True, "deleted": res.deleted_count}


# ----- Admin -----
@api.post("/auth/admin-login")
async def admin_login(data: AdminLoginIn):
    if data.tc.strip() != ADMIN_TC or data.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="TC kimlik veya şifre hatalı")
    token = create_admin_token()
    return {"role": "admin", "token": token}


@api.get("/admin/me")
async def admin_me(admin: dict = Depends(require_admin)):
    return {"role": "admin"}


@api.get("/admin/course")
async def admin_course(admin: dict = Depends(require_admin)):
    units = await db.units.find({}, {"_id": 0}).sort("order", 1).to_list(200)
    # Batch-fetch all lessons (avoid N+1)
    all_lessons = await db.lessons.find({}, {"_id": 0}).sort("order", 1).to_list(2000)
    by_unit: Dict[str, list] = {}
    for l in all_lessons:
        by_unit.setdefault(l["unit_id"], []).append(l)
    for u in units:
        u["lessons"] = by_unit.get(u["id"], [])
    return {"units": units}


@api.post("/admin/units")
async def admin_create_unit(data: UnitIn, admin: dict = Depends(require_admin)):
    if data.order is None:
        cnt = await db.units.count_documents({})
        data_order = cnt
    else:
        data_order = data.order
    u = {"id": str(uuid.uuid4()), "title": data.title, "icon": data.icon, "color": data.color, "level": data.level, "order": data_order}
    await db.units.insert_one(u)
    u.pop("_id", None)
    return u


@api.put("/admin/units/{unit_id}")
async def admin_update_unit(unit_id: str, data: UnitUpdateIn, admin: dict = Depends(require_admin)):
    upd = {k: v for k, v in data.model_dump().items() if v is not None}
    if not upd:
        raise HTTPException(status_code=400, detail="Güncellenecek alan yok")
    res = await db.units.update_one({"id": unit_id}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ünite bulunamadı")
    return {"ok": True}


@api.delete("/admin/units/{unit_id}")
async def admin_delete_unit(unit_id: str, admin: dict = Depends(require_admin)):
    await db.lessons.delete_many({"unit_id": unit_id})
    res = await db.units.delete_one({"id": unit_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ünite bulunamadı")
    return {"ok": True}


@api.post("/admin/lessons")
async def admin_create_lesson(data: LessonIn, admin: dict = Depends(require_admin)):
    unit = await db.units.find_one({"id": data.unit_id})
    if not unit:
        raise HTTPException(status_code=404, detail="Ünite bulunamadı")
    if data.order is None:
        cnt = await db.lessons.count_documents({"unit_id": data.unit_id})
        order = cnt
    else:
        order = data.order
    l = {
        "id": str(uuid.uuid4()),
        "unit_id": data.unit_id,
        "title": data.title,
        "xp": data.xp,
        "exercises": data.exercises,
        "order": order,
    }
    await db.lessons.insert_one(l)
    l.pop("_id", None)
    return l


@api.put("/admin/lessons/{lesson_id}")
async def admin_update_lesson(lesson_id: str, data: LessonUpdateIn, admin: dict = Depends(require_admin)):
    upd = {k: v for k, v in data.model_dump().items() if v is not None}
    if not upd:
        raise HTTPException(status_code=400, detail="Güncellenecek alan yok")
    res = await db.lessons.update_one({"id": lesson_id}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ders bulunamadı")
    return {"ok": True}


@api.delete("/admin/lessons/{lesson_id}")
async def admin_delete_lesson(lesson_id: str, admin: dict = Depends(require_admin)):
    res = await db.lessons.delete_one({"id": lesson_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Ders bulunamadı")
    return {"ok": True}


@api.get("/admin/lessons/{lesson_id}")
async def admin_get_lesson(lesson_id: str, admin: dict = Depends(require_admin)):
    l = await db.lessons.find_one({"id": lesson_id}, {"_id": 0})
    if not l:
        raise HTTPException(status_code=404, detail="Ders bulunamadı")
    return l


# ----- Admin: Users -----
def _serialize_admin_user(u: dict) -> dict:
    return {
        "id": u["id"],
        "email": u["email"],
        "name": u.get("name", ""),
        "xp": u.get("xp", 0),
        "streak": u.get("streak", 0),
        "hearts": u.get("hearts", 5),
        "completed_count": len(u.get("completed_lessons", [])),
        "last_lesson_date": u.get("last_lesson_date"),
        "created_at": u.get("created_at"),
        "is_admin": bool(u.get("is_admin", False)),
        "is_premium": bool(u.get("is_premium", False)),
        "premium_until": u.get("premium_until"),
        "bio": u.get("bio", ""),
        "avatar_url": u.get("avatar_url", ""),
        "achievements": list(u.get("achievements", []) or []),
    }


class UserUpdateIn(BaseModel):
    name: Optional[str] = None
    xp: Optional[int] = None
    streak: Optional[int] = None
    hearts: Optional[int] = None


class AdminToggleIn(BaseModel):
    is_admin: bool


class AdminBadgeIn(BaseModel):
    action: str  # "add" | "remove"
    badge_id: str


class PremiumToggleIn(BaseModel):
    is_premium: bool
    duration_days: Optional[int] = None  # if granting; None → use settings default


class ProfileUpdateIn(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    avatar: Optional[str] = None  # emoji


class PremiumRequestIn(BaseModel):
    note: Optional[str] = ""
    payment_ref: Optional[str] = ""  # transfer reference / sender name


class PremiumRequestActionIn(BaseModel):
    action: str  # "approve" | "reject"
    admin_note: Optional[str] = ""


class PremiumRewardsIn(BaseModel):
    xp_bonus: int = 100
    freeze_bonus: int = 2
    unlimited_hearts: bool = True
    unlock_all: bool = True
    duration_days: int = 30


class PremiumSettingsUpdateIn(BaseModel):
    price: Optional[float] = None
    currency: Optional[str] = None
    iban: Optional[str] = None
    account_name: Optional[str] = None
    rewards: Optional[PremiumRewardsIn] = None


# ----- App settings (single doc) -----
DEFAULT_SETTINGS = {
    "_id": "settings",
    "premium_price": 48.0,
    "premium_currency": "TL",
    "premium_iban": "",
    "premium_account_name": "",
    "premium_rewards": {
        "xp_bonus": 100,
        "freeze_bonus": 2,
        "unlimited_hearts": True,
        "unlock_all": True,
        "duration_days": 30,
    },
}


async def get_settings() -> dict:
    s = await db.app_settings.find_one({"_id": "settings"})
    if not s:
        await db.app_settings.insert_one(DEFAULT_SETTINGS)
        s = DEFAULT_SETTINGS
    # ensure all keys present
    merged = {**DEFAULT_SETTINGS, **s}
    merged["premium_rewards"] = {**DEFAULT_SETTINGS["premium_rewards"], **(s.get("premium_rewards") or {})}
    return merged


def _settings_public(s: dict) -> dict:
    return {
        "price": s["premium_price"],
        "currency": s["premium_currency"],
        "iban": s["premium_iban"],
        "account_name": s["premium_account_name"],
        "rewards": s["premium_rewards"],
    }


def _is_user_premium(u: dict) -> bool:
    if not u.get("is_premium"):
        return False
    pu = u.get("premium_until")
    if not pu:
        return True  # lifetime / no expiry set
    try:
        until = datetime.fromisoformat(pu)
    except Exception:
        return True
    return datetime.now(timezone.utc) < until


@api.get("/admin/users")
async def admin_list_users(admin: dict = Depends(require_admin)):
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("xp", -1).to_list(500)
    return [_serialize_admin_user(u) for u in users]


@api.get("/admin/users/{user_id}")
async def admin_user_detail(user_id: str, admin: dict = Depends(require_admin)):
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    tutor_count = await db.tutor_messages.count_documents({"user_id": user_id})
    return {
        **_serialize_admin_user(u),
        "completed_lessons": u.get("completed_lessons", []),
        "tutor_message_count": tutor_count,
    }


@api.get("/admin/users/{user_id}/tutor")
async def admin_user_tutor(user_id: str, admin: dict = Depends(require_admin)):
    msgs = await db.tutor_messages.find(
        {"user_id": user_id}, {"_id": 0, "role": 1, "text": 1, "ts": 1}
    ).sort("ts", 1).to_list(500)
    return msgs


@api.put("/admin/users/{user_id}")
async def admin_update_user(user_id: str, data: UserUpdateIn, admin: dict = Depends(require_admin)):
    upd = {k: v for k, v in data.model_dump().items() if v is not None}
    if not upd:
        raise HTTPException(status_code=400, detail="Güncellenecek alan yok")
    res = await db.users.update_one({"id": user_id}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    return {"ok": True}


@api.delete("/admin/users/{user_id}")
async def admin_delete_user(user_id: str, admin: dict = Depends(require_admin)):
    res = await db.users.delete_one({"id": user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    await db.tutor_messages.delete_many({"user_id": user_id})
    return {"ok": True}


@api.put("/admin/users/{user_id}/admin")
async def admin_toggle_admin(user_id: str, data: AdminToggleIn, admin: dict = Depends(require_admin)):
    res = await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_admin": bool(data.is_admin)}},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    return {"ok": True, "is_admin": bool(data.is_admin)}


@api.put("/admin/users/{user_id}/badges")
async def admin_manage_badge(user_id: str, data: AdminBadgeIn, admin: dict = Depends(require_admin)):
    badge_id = (data.badge_id or "").strip()
    if badge_id not in BADGE_BY_ID:
        raise HTTPException(status_code=400, detail="Geçersiz rozet")
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "achievements": 1})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    achievements = list(user.get("achievements", []) or [])
    action = (data.action or "").lower()
    if action == "add":
        if badge_id not in achievements:
            achievements.append(badge_id)
    elif action == "remove":
        achievements = [b for b in achievements if b != badge_id]
    else:
        raise HTTPException(status_code=400, detail="Geçersiz işlem")
    await db.users.update_one({"id": user_id}, {"$set": {"achievements": achievements}})
    return {"ok": True, "achievements": achievements}


# ----- Admin: Stats -----
@api.get("/admin/stats")
async def admin_stats(admin: dict = Depends(require_admin)):
    total_users = await db.users.count_documents({})
    today = datetime.now(timezone.utc).date().isoformat()
    active_today = await db.users.count_documents({"last_lesson_date": today})
    total_units = await db.units.count_documents({})
    total_lessons = await db.lessons.count_documents({})

    # avg xp
    pipeline = [{"$group": {"_id": None, "avg": {"$avg": "$xp"}, "total": {"$sum": "$xp"}}}]
    agg = await db.users.aggregate(pipeline).to_list(1)
    avg_xp = round(agg[0]["avg"], 1) if agg else 0
    total_xp = agg[0]["total"] if agg else 0

    # total completed lesson actions
    completed_pipe = [
        {"$project": {"c": {"$size": {"$ifNull": ["$completed_lessons", []]}}}},
        {"$group": {"_id": None, "total": {"$sum": "$c"}}},
    ]
    cagg = await db.users.aggregate(completed_pipe).to_list(1)
    total_completed = cagg[0]["total"] if cagg else 0

    # top lessons
    top_pipe = [
        {"$unwind": "$completed_lessons"},
        {"$group": {"_id": "$completed_lessons", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 5},
    ]
    tops = await db.users.aggregate(top_pipe).to_list(5)
    top_lessons = []
    if tops:
        ids = [t["_id"] for t in tops]
        lessons_map = {
            l["id"]: l for l in await db.lessons.find(
                {"id": {"$in": ids}}, {"_id": 0, "id": 1, "title": 1}
            ).to_list(len(ids))
        }
        for t in tops:
            l = lessons_map.get(t["_id"])
            if l:
                top_lessons.append({"id": l["id"], "title": l["title"], "count": t["count"]})

    return {
        "total_users": total_users,
        "active_today": active_today,
        "total_units": total_units,
        "total_lessons": total_lessons,
        "avg_xp": avg_xp,
        "total_xp": total_xp,
        "total_completed_lessons": total_completed,
        "top_lessons": top_lessons,
    }


# ----- Admin: Announcement -----
class AnnouncementIn(BaseModel):
    text: str = ""
    active: bool = False


@api.get("/announcement")
async def get_announcement():
    s = await db.settings.find_one({"key": "announcement"}, {"_id": 0})
    if not s:
        return {"text": "", "active": False}
    return {"text": s.get("text", ""), "active": s.get("active", False)}


@api.put("/admin/announcement")
async def set_announcement(data: AnnouncementIn, admin: dict = Depends(require_admin)):
    await db.settings.update_one(
        {"key": "announcement"},
        {"$set": {"text": data.text, "active": data.active}},
        upsert=True,
    )
    return {"ok": True}


# ----- Profile (user-self) -----
@api.put("/users/me/profile")
async def update_my_profile(data: ProfileUpdateIn, user: dict = Depends(get_current_user)):
    update: Dict[str, Any] = {}
    if data.name is not None:
        n = data.name.strip()[:80]
        if n:
            update["name"] = n
    if data.bio is not None:
        update["bio"] = data.bio.strip()[:500]
    if data.avatar_url is not None:
        v = data.avatar_url.strip()[:500]
        # basic validation: must be http(s) or empty
        if v and not (v.startswith("http://") or v.startswith("https://") or v.startswith("data:image/")):
            raise HTTPException(status_code=400, detail="Geçerli bir resim URL'si girin")
        update["avatar_url"] = v
    if data.avatar is not None:
        update["avatar"] = data.avatar.strip()[:8] or "🌟"
    if not update:
        return serialize_user(user)
    await db.users.update_one({"id": user["id"]}, {"$set": update})
    new_user = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return serialize_user(new_user)


# ----- Premium (user-facing) -----
@api.get("/premium/info")
async def get_premium_info(user: dict = Depends(get_current_user)):
    s = await get_settings()
    return {
        **_settings_public(s),
        "is_premium": _is_user_premium(user),
        "premium_until": user.get("premium_until"),
    }


@api.post("/premium/request")
async def submit_premium_request(data: PremiumRequestIn, user: dict = Depends(get_current_user)):
    # Block duplicate pending requests
    existing = await db.premium_requests.find_one({"user_id": user["id"], "status": "pending"})
    if existing:
        raise HTTPException(status_code=400, detail="Zaten bekleyen bir talebin var")
    s = await get_settings()
    req = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_email": user.get("email"),
        "user_name": user.get("name", ""),
        "amount": s["premium_price"],
        "currency": s["premium_currency"],
        "status": "pending",
        "note": (data.note or "").strip()[:500],
        "payment_ref": (data.payment_ref or "").strip()[:200],
        "admin_note": "",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "processed_at": None,
    }
    await db.premium_requests.insert_one(req)
    req.pop("_id", None)
    return req


@api.get("/premium/my-requests")
async def my_premium_requests(user: dict = Depends(get_current_user)):
    rows = await db.premium_requests.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    return rows


# ----- Premium (admin) -----
@api.get("/admin/premium/settings")
async def admin_get_premium_settings(admin: dict = Depends(require_admin)):
    s = await get_settings()
    return _settings_public(s)


@api.put("/admin/premium/settings")
async def admin_update_premium_settings(data: PremiumSettingsUpdateIn, admin: dict = Depends(require_admin)):
    update: Dict[str, Any] = {}
    if data.price is not None:
        if data.price < 0:
            raise HTTPException(status_code=400, detail="Fiyat negatif olamaz")
        update["premium_price"] = float(data.price)
    if data.currency is not None:
        update["premium_currency"] = data.currency.strip()[:8] or "TL"
    if data.iban is not None:
        update["premium_iban"] = data.iban.strip()[:64]
    if data.account_name is not None:
        update["premium_account_name"] = data.account_name.strip()[:120]
    if data.rewards is not None:
        update["premium_rewards"] = data.rewards.model_dump()
    if not update:
        s = await get_settings()
        return _settings_public(s)
    await db.app_settings.update_one(
        {"_id": "settings"},
        {"$set": update},
        upsert=True,
    )
    s = await get_settings()
    return _settings_public(s)


@api.get("/admin/premium/requests")
async def admin_list_premium_requests(status: Optional[str] = None, admin: dict = Depends(require_admin)):
    q: Dict[str, Any] = {}
    if status:
        q["status"] = status
    rows = await db.premium_requests.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    return rows


@api.put("/admin/premium/requests/{req_id}")
async def admin_action_premium_request(req_id: str, data: PremiumRequestActionIn, admin: dict = Depends(require_admin)):
    if data.action not in ("approve", "reject"):
        raise HTTPException(status_code=400, detail="Geçersiz işlem")
    req = await db.premium_requests.find_one({"id": req_id})
    if not req:
        raise HTTPException(status_code=404, detail="Talep bulunamadı")
    if req["status"] != "pending":
        raise HTTPException(status_code=400, detail="Talep zaten işlendi")
    new_status = "approved" if data.action == "approve" else "rejected"
    await db.premium_requests.update_one(
        {"id": req_id},
        {"$set": {
            "status": new_status,
            "admin_note": (data.admin_note or "").strip()[:500],
            "processed_at": datetime.now(timezone.utc).isoformat(),
        }},
    )
    if data.action == "approve":
        await _grant_premium(req["user_id"], None)
    return {"ok": True, "status": new_status}


async def _grant_premium(user_id: str, duration_days: Optional[int]):
    """Mark user premium and apply reward bonuses (XP, freezes, hearts)."""
    s = await get_settings()
    rewards = s["premium_rewards"]
    days = duration_days if duration_days is not None else int(rewards.get("duration_days", 30) or 30)
    until = (datetime.now(timezone.utc) + timedelta(days=days)).isoformat() if days > 0 else None
    user = await db.users.find_one({"id": user_id})
    if not user:
        return
    inc: Dict[str, Any] = {}
    set_doc: Dict[str, Any] = {
        "is_premium": True,
        "premium_until": until,
    }
    xp_bonus = int(rewards.get("xp_bonus", 0) or 0)
    if xp_bonus:
        inc["xp"] = xp_bonus
    fb = int(rewards.get("freeze_bonus", 0) or 0)
    if fb:
        cur = int(user.get("streak_freezes", 0) or 0)
        set_doc["streak_freezes"] = min(STREAK_FREEZE_MAX, cur + fb)
    if rewards.get("unlimited_hearts"):
        set_doc["hearts"] = HEARTS_MAX
        set_doc["hearts_updated_at"] = None
    update: Dict[str, Any] = {"$set": set_doc}
    if inc:
        update["$inc"] = inc
    await db.users.update_one({"id": user_id}, update)


@api.put("/admin/users/{user_id}/premium")
async def admin_toggle_premium(user_id: str, data: PremiumToggleIn, admin: dict = Depends(require_admin)):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    if data.is_premium:
        await _grant_premium(user_id, data.duration_days)
    else:
        await db.users.update_one(
            {"id": user_id},
            {"$set": {"is_premium": False, "premium_until": None}},
        )
    return {"ok": True, "is_premium": bool(data.is_premium)}


# ----- Badges metadata -----
@api.get("/badges")
async def list_badges():
    custom = await db.custom_badges.find({}, {"_id": 0, "id": 1, "name": 1, "icon": 1, "desc": 1, "rule": 1}).sort("created_at", 1).to_list(500)
    return [
        *BADGES,
        *[{"id": c["id"], "name": c["name"], "icon": c["icon"], "desc": c.get("desc", ""), "custom": True, "rule": c.get("rule")} for c in custom],
    ]


# ----- Custom Badge admin CRUD -----
class CustomBadgeRule(BaseModel):
    type: str  # 'lessons_count' | 'xp' | 'streak' | 'manual'
    threshold: Optional[int] = 0


class CustomBadgeIn(BaseModel):
    id: str
    name: str
    icon: str = "🏅"
    desc: str = ""
    rule: Optional[CustomBadgeRule] = None


class CustomBadgeUpdateIn(BaseModel):
    name: Optional[str] = None
    icon: Optional[str] = None
    desc: Optional[str] = None
    rule: Optional[CustomBadgeRule] = None


def _slug(s: str) -> str:
    s = (s or "").strip().lower()
    out = "".join(c if c.isalnum() else "_" for c in s)
    out = "_".join(p for p in out.split("_") if p)
    return out[:40]


@api.get("/admin/badges")
async def admin_list_custom_badges(admin: dict = Depends(require_admin)):
    rows = await db.custom_badges.find({}, {"_id": 0}).sort("created_at", 1).to_list(500)
    return rows


@api.post("/admin/badges")
async def admin_create_custom_badge(data: CustomBadgeIn, admin: dict = Depends(require_admin)):
    bid = _slug(data.id)
    if not bid:
        raise HTTPException(status_code=400, detail="Geçersiz id")
    if bid in BADGE_BY_ID:
        raise HTTPException(status_code=400, detail="Bu id yerleşik bir rozetle çakışıyor")
    if await db.custom_badges.find_one({"id": bid}):
        raise HTTPException(status_code=400, detail="Bu id zaten var")
    doc = {
        "id": bid,
        "name": data.name.strip()[:60] or bid,
        "icon": (data.icon or "🏅")[:6],
        "desc": (data.desc or "").strip()[:200],
        "rule": data.rule.model_dump() if data.rule else None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.custom_badges.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api.put("/admin/badges/{badge_id}")
async def admin_update_custom_badge(badge_id: str, data: CustomBadgeUpdateIn, admin: dict = Depends(require_admin)):
    upd: Dict[str, Any] = {}
    if data.name is not None:
        upd["name"] = data.name.strip()[:60]
    if data.icon is not None:
        upd["icon"] = (data.icon or "🏅")[:6]
    if data.desc is not None:
        upd["desc"] = data.desc.strip()[:200]
    if data.rule is not None:
        upd["rule"] = data.rule.model_dump()
    if not upd:
        raise HTTPException(status_code=400, detail="Güncellenecek alan yok")
    res = await db.custom_badges.update_one({"id": badge_id}, {"$set": upd})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Rozet bulunamadı")
    doc = await db.custom_badges.find_one({"id": badge_id}, {"_id": 0})
    return doc


@api.delete("/admin/badges/{badge_id}")
async def admin_delete_custom_badge(badge_id: str, admin: dict = Depends(require_admin)):
    if badge_id in BADGE_BY_ID:
        raise HTTPException(status_code=400, detail="Yerleşik rozet silinemez")
    res = await db.custom_badges.delete_one({"id": badge_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Rozet bulunamadı")
    # Remove from all users' achievements + showcase
    await db.users.update_many({}, {"$pull": {"achievements": badge_id, "showcase_badges": badge_id}})
    return {"ok": True}


# ----- Public profile + Follow + Search -----
async def _badge_meta_by_id(bid: str) -> Optional[dict]:
    if bid in BADGE_BY_ID:
        return BADGE_BY_ID[bid]
    cb = await db.custom_badges.find_one({"id": bid}, {"_id": 0, "id": 1, "name": 1, "icon": 1, "desc": 1})
    return cb


@api.get("/users/search")
async def users_search(q: str = "", user: dict = Depends(get_current_user)):
    q = (q or "").strip()
    if len(q) < 2:
        return []
    safe = q.replace("\\", "\\\\").replace(".", "\\.").replace("*", "\\*").replace("+", "\\+")
    rows = await db.users.find(
        {"name": {"$regex": safe, "$options": "i"}},
        {"_id": 0, "id": 1, "name": 1, "avatar": 1, "avatar_url": 1, "xp": 1, "is_premium": 1, "premium_until": 1},
    ).limit(20).to_list(20)
    out = []
    for r in rows:
        if r.get("is_premium"):
            pu = r.get("premium_until")
            if pu:
                try:
                    if datetime.fromisoformat(pu.replace("Z", "+00:00")) <= datetime.now(timezone.utc):
                        r["is_premium"] = False
                except Exception:
                    pass
        r.pop("premium_until", None)
        r["is_premium"] = bool(r.get("is_premium"))
        out.append(r)
    return out


@api.get("/users/{user_id}/profile")
async def public_profile(user_id: str, user: dict = Depends(get_current_user)):
    u = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0, "email": 0})
    if not u:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    is_premium = _is_user_premium(u)
    followers_count = await db.follows.count_documents({"followed_id": user_id})
    following_count = await db.follows.count_documents({"follower_id": user_id})
    is_following = False
    if user["id"] != user_id:
        is_following = bool(await db.follows.find_one({"follower_id": user["id"], "followed_id": user_id}))
    showcase_ids = list(u.get("showcase_badges", []) or [])[:3]
    showcase = []
    for bid in showcase_ids:
        meta = await _badge_meta_by_id(bid)
        if meta:
            showcase.append(meta)
    return {
        "id": u["id"],
        "name": u.get("name", ""),
        "avatar": u.get("avatar", "🌟"),
        "avatar_url": u.get("avatar_url", ""),
        "bio": u.get("bio", ""),
        "xp": u.get("xp", 0),
        "weekly_xp": int(u.get("weekly_xp", 0) or 0),
        "streak": u.get("streak", 0),
        "is_premium": is_premium,
        "completed_count": len(u.get("completed_lessons", []) or []),
        "achievements": list(u.get("achievements", []) or []),
        "showcase": showcase,
        "followers_count": followers_count,
        "following_count": following_count,
        "is_following": is_following,
        "is_self": user["id"] == user_id,
    }


@api.post("/users/{user_id}/follow")
async def follow_user(user_id: str, user: dict = Depends(get_current_user)):
    if user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Kendini takip edemezsin")
    target = await db.users.find_one({"id": user_id}, {"_id": 0, "id": 1})
    if not target:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    existing = await db.follows.find_one({"follower_id": user["id"], "followed_id": user_id})
    if existing:
        return {"ok": True, "is_following": True}
    await db.follows.insert_one({
        "id": str(uuid.uuid4()),
        "follower_id": user["id"],
        "followed_id": user_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    return {"ok": True, "is_following": True}


@api.delete("/users/{user_id}/follow")
async def unfollow_user(user_id: str, user: dict = Depends(get_current_user)):
    await db.follows.delete_one({"follower_id": user["id"], "followed_id": user_id})
    return {"ok": True, "is_following": False}


async def _user_card(u: dict) -> dict:
    is_premium = _is_user_premium(u)
    return {
        "id": u["id"],
        "name": u.get("name", ""),
        "avatar": u.get("avatar", "🌟"),
        "avatar_url": u.get("avatar_url", ""),
        "xp": u.get("xp", 0),
        "is_premium": is_premium,
    }


@api.get("/users/{user_id}/followers")
async def followers_list(user_id: str, user: dict = Depends(get_current_user)):
    rows = await db.follows.find({"followed_id": user_id}, {"_id": 0, "follower_id": 1}).to_list(500)
    ids = [r["follower_id"] for r in rows]
    if not ids:
        return []
    users = await db.users.find({"id": {"$in": ids}}, {"_id": 0, "password_hash": 0}).to_list(500)
    return [await _user_card(u) for u in users]


@api.get("/users/{user_id}/following")
async def following_list(user_id: str, user: dict = Depends(get_current_user)):
    rows = await db.follows.find({"follower_id": user_id}, {"_id": 0, "followed_id": 1}).to_list(500)
    ids = [r["followed_id"] for r in rows]
    if not ids:
        return []
    users = await db.users.find({"id": {"$in": ids}}, {"_id": 0, "password_hash": 0}).to_list(500)
    return [await _user_card(u) for u in users]


# ----- Friends leaderboard (weekly XP) -----
@api.get("/leaderboard/friends")
async def friends_leaderboard(user: dict = Depends(get_current_user)):
    cur_week = _iso_week_id()
    rows = await db.follows.find({"follower_id": user["id"]}, {"_id": 0, "followed_id": 1}).to_list(500)
    ids = [r["followed_id"] for r in rows] + [user["id"]]
    users = await db.users.find(
        {"id": {"$in": ids}},
        {"_id": 0, "id": 1, "name": 1, "avatar": 1, "avatar_url": 1, "xp": 1, "is_premium": 1, "premium_until": 1, "weekly_xp": 1, "weekly_xp_week": 1},
    ).to_list(500)
    out = []
    for u in users:
        wxp = int(u.get("weekly_xp", 0) or 0) if u.get("weekly_xp_week") == cur_week else 0
        is_p = bool(u.get("is_premium"))
        if is_p:
            pu = u.get("premium_until")
            if pu:
                try:
                    if datetime.fromisoformat(pu.replace("Z", "+00:00")) <= datetime.now(timezone.utc):
                        is_p = False
                except Exception:
                    pass
        out.append({
            "id": u["id"],
            "name": u.get("name", ""),
            "avatar": u.get("avatar", "🌟"),
            "avatar_url": u.get("avatar_url", ""),
            "xp": u.get("xp", 0),
            "weekly_xp": wxp,
            "is_premium": is_p,
            "is_self": u["id"] == user["id"],
        })
    out.sort(key=lambda x: (-x["weekly_xp"], -x["xp"]))
    return out


# ----- Showcase badges -----
class ShowcaseIn(BaseModel):
    badge_ids: List[str] = Field(default_factory=list)


@api.put("/users/me/showcase")
async def update_showcase(data: ShowcaseIn, user: dict = Depends(get_current_user)):
    earned = set(user.get("achievements", []) or [])
    selected = [b for b in (data.badge_ids or []) if b in earned][:3]
    await db.users.update_one({"id": user["id"]}, {"$set": {"showcase_badges": selected}})
    return {"ok": True, "showcase_badges": selected}


# ----- Direct messaging (DM) -----
class DMSendIn(BaseModel):
    text: str


@api.post("/dm/{user_id}")
async def dm_send(user_id: str, data: DMSendIn, user: dict = Depends(get_current_user)):
    if user_id == user["id"]:
        raise HTTPException(status_code=400, detail="Kendine mesaj gönderemezsin")
    target = await db.users.find_one({"id": user_id}, {"_id": 0, "id": 1})
    if not target:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı")
    text = (data.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Mesaj boş olamaz")
    if len(text) > 1000:
        raise HTTPException(status_code=400, detail="Mesaj çok uzun")
    msg = {
        "id": str(uuid.uuid4()),
        "from_user_id": user["id"],
        "to_user_id": user_id,
        "text": text,
        "ts": datetime.now(timezone.utc).isoformat(),
        "read_at": None,
        "thread": "_".join(sorted([user["id"], user_id])),
    }
    await db.dm_messages.insert_one(msg)
    msg.pop("_id", None)
    return msg


@api.get("/dm/{user_id}")
async def dm_thread(user_id: str, user: dict = Depends(get_current_user)):
    thread_id = "_".join(sorted([user["id"], user_id]))
    msgs = await db.dm_messages.find(
        {"thread": thread_id}, {"_id": 0}
    ).sort("ts", 1).to_list(500)
    # mark received messages as read
    await db.dm_messages.update_many(
        {"thread": thread_id, "to_user_id": user["id"], "read_at": None},
        {"$set": {"read_at": datetime.now(timezone.utc).isoformat()}},
    )
    return msgs


@api.get("/dm")
async def dm_conversations(user: dict = Depends(get_current_user)):
    """List conversations: most recent message + counterparty + unread count."""
    pipeline = [
        {"$match": {"$or": [{"from_user_id": user["id"]}, {"to_user_id": user["id"]}]}},
        {"$sort": {"ts": -1}},
        {"$group": {
            "_id": "$thread",
            "last_text": {"$first": "$text"},
            "last_ts": {"$first": "$ts"},
            "last_from": {"$first": "$from_user_id"},
            "last_to": {"$first": "$to_user_id"},
        }},
        {"$sort": {"last_ts": -1}},
        {"$limit": 50},
    ]
    rows = await db.dm_messages.aggregate(pipeline).to_list(50)
    out = []
    for r in rows:
        other = r["last_to"] if r["last_from"] == user["id"] else r["last_from"]
        ou = await db.users.find_one({"id": other}, {"_id": 0, "id": 1, "name": 1, "avatar": 1, "avatar_url": 1, "is_premium": 1, "premium_until": 1})
        if not ou:
            continue
        unread = await db.dm_messages.count_documents({
            "thread": r["_id"], "to_user_id": user["id"], "read_at": None,
        })
        out.append({
            "user": await _user_card(ou),
            "last_text": r["last_text"],
            "last_ts": r["last_ts"],
            "unread": unread,
        })
    return out


# ----- Health -----
@api.get("/")
async def root():
    return {"message": "Klar API hazır 🌟"}


# Include router
app.include_router(api)

# CORS — use regex to support both dev preview and deployed subdomains while keeping credentials
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://.*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def seed_course_if_empty():
    """Idempotent migrate: insert any units/lessons from seed_data missing in DB.

    Also backfills missing 'level' field on existing units (defaults to 'A1').
    """
    for uidx, unit in enumerate(COURSE["units"]):
        existing = await db.units.find_one({"id": unit["id"]})
        if not existing:
            await db.units.insert_one({
                "id": unit["id"],
                "title": unit["title"],
                "icon": unit["icon"],
                "color": unit["color"],
                "level": unit.get("level", "A1"),
                "order": uidx,
            })
        else:
            # Backfill level for older docs without it
            if "level" not in existing:
                await db.units.update_one(
                    {"id": unit["id"]},
                    {"$set": {"level": unit.get("level", "A1")}},
                )
        for lidx, lesson in enumerate(unit["lessons"]):
            existing_l = await db.lessons.find_one({"id": lesson["id"]})
            if not existing_l:
                await db.lessons.insert_one({
                    "id": lesson["id"],
                    "unit_id": unit["id"],
                    "title": lesson["title"],
                    "xp": lesson["xp"],
                    "exercises": lesson["exercises"],
                    "order": lidx,
                })
    # Final safety: any unit still without level → "A1"
    await db.units.update_many(
        {"level": {"$exists": False}},
        {"$set": {"level": "A1"}},
    )
    logger.info("Course seed checked")


@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.users.create_index("name")
    await db.units.create_index("id", unique=True)
    await db.lessons.create_index("id", unique=True)
    await db.lessons.create_index("unit_id")
    await db.custom_badges.create_index("id", unique=True)
    await db.follows.create_index([("follower_id", 1), ("followed_id", 1)], unique=True)
    await db.follows.create_index("followed_id")
    await db.dm_messages.create_index([("thread", 1), ("ts", 1)])
    await db.dm_messages.create_index("to_user_id")
    await seed_course_if_empty()
    logger.info("Klar API başladı")


@app.on_event("shutdown")
async def shutdown():
    client.close()
