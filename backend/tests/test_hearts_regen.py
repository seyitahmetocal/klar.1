"""Tests for hearts regeneration (iter 3): +1 every 30 min, no auto-refill, persisted via hearts_updated_at."""
import os
import uuid
from datetime import datetime, timezone, timedelta

import pytest
import requests
from motor.motor_asyncio import AsyncIOMotorClient

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://issue-resolver-120.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "klar_db")


def _new_user():
    email = f"TEST_hearts_{uuid.uuid4().hex[:8]}@klar.app"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "test123", "name": "TEST_Hearts"})
    assert r.status_code == 200, r.text
    data = r.json()
    return data["user"]["id"], {"Authorization": f"Bearer {data['token']}", "Content-Type": "application/json"}


# ----- /auth/me exposes hearts_updated_at -----
def test_me_returns_hearts_updated_at_field():
    _, headers = _new_user()
    r = requests.get(f"{API}/auth/me", headers=headers)
    assert r.status_code == 200
    me = r.json()
    assert "hearts" in me
    assert "hearts_updated_at" in me
    assert me["hearts"] == 5  # new user starts full
    # full hearts -> timer should be None
    assert me["hearts_updated_at"] is None


# ----- Lesson complete sets hearts_updated_at when hearts decrease -----
def test_lesson_complete_sets_hearts_updated_at_when_decreasing():
    _, headers = _new_user()
    r = requests.post(f"{API}/lesson/complete", headers=headers,
                      json={"lesson_id": "l1", "correct_count": 2, "total": 5})
    assert r.status_code == 200
    d = r.json()
    assert d["hearts"] == 2  # 5 - (5-2)=3 lost
    assert d["hearts_updated_at"] is not None
    # parse iso
    parsed = datetime.fromisoformat(d["hearts_updated_at"].replace("Z", "+00:00"))
    assert isinstance(parsed, datetime)


# ----- Lesson complete with all correct keeps hearts at 5 and hua=None -----
def test_lesson_complete_all_correct_keeps_full_hearts():
    _, headers = _new_user()
    r = requests.post(f"{API}/lesson/complete", headers=headers,
                      json={"lesson_id": "l1", "correct_count": 5, "total": 5})
    assert r.status_code == 200
    d = r.json()
    assert d["hearts"] == 5
    assert d["hearts_updated_at"] is None


# ----- Hearts NO LONGER auto-refill to 5 when reaching 0 -----
def test_hearts_do_not_auto_refill_on_zero():
    _, headers = _new_user()
    r = requests.post(f"{API}/lesson/complete", headers=headers,
                      json={"lesson_id": "l1", "correct_count": 0, "total": 5})
    assert r.status_code == 200
    d = r.json()
    assert d["hearts"] == 0, f"expected 0, got {d['hearts']} (auto-refill bug)"
    assert d["hearts_updated_at"] is not None
    # /me reflects same
    me = requests.get(f"{API}/auth/me", headers=headers).json()
    assert me["hearts"] == 0
    assert me["hearts_updated_at"] is not None


# ----- Regen by ±31 min in DB (uses MONGO_URL directly) -----
@pytest.mark.asyncio
async def test_hearts_regen_one_every_30_minutes():
    uid, headers = _new_user()
    # Burn 3 hearts via partial lesson complete
    r = requests.post(f"{API}/lesson/complete", headers=headers,
                      json={"lesson_id": "l1", "correct_count": 2, "total": 5})
    assert r.status_code == 200
    assert r.json()["hearts"] == 2

    # Push hearts_updated_at back 31 min in DB
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    past = (datetime.now(timezone.utc) - timedelta(minutes=31)).isoformat()
    res = await db.users.update_one({"id": uid}, {"$set": {"hearts_updated_at": past}})
    assert res.matched_count == 1

    # Hit /auth/me -> should regen +1
    me = requests.get(f"{API}/auth/me", headers=headers).json()
    assert me["hearts"] == 3, f"expected 3 after 31 min regen, got {me['hearts']}"
    assert me["hearts_updated_at"] is not None
    # New hua should be ~1 min ago (past + 30min)
    new_hua = datetime.fromisoformat(me["hearts_updated_at"])
    if new_hua.tzinfo is None:
        new_hua = new_hua.replace(tzinfo=timezone.utc)
    delta = datetime.now(timezone.utc) - new_hua
    assert 0 <= delta.total_seconds() <= 5 * 60, f"hua not advanced correctly, delta={delta}"
    client.close()


@pytest.mark.asyncio
async def test_hearts_regen_caps_at_max_and_clears_timer():
    uid, headers = _new_user()
    # Burn 1 heart
    r = requests.post(f"{API}/lesson/complete", headers=headers,
                      json={"lesson_id": "l1", "correct_count": 4, "total": 5})
    assert r.json()["hearts"] == 4

    # Push hua 200 min back -> would add 6 hearts, capped at 5
    client = AsyncIOMotorClient(MONGO_URL)
    db = client[DB_NAME]
    past = (datetime.now(timezone.utc) - timedelta(minutes=200)).isoformat()
    await db.users.update_one({"id": uid}, {"$set": {"hearts_updated_at": past}})

    me = requests.get(f"{API}/auth/me", headers=headers).json()
    assert me["hearts"] == 5
    assert me["hearts_updated_at"] is None
    client.close()


# ----- Admin endpoints still accessible via Bearer (no withCredentials) -----
class TestAdminBearerStillWorks:
    @pytest.fixture(scope="class")
    def admin_headers(self):
        r = requests.post(f"{API}/auth/admin-login",
                          json={"tc": "24350384436", "password": "Kerem66"})
        assert r.status_code == 200, r.text
        return {"Authorization": f"Bearer {r.json()['token']}", "Content-Type": "application/json"}

    def test_admin_me_via_bearer(self, admin_headers):
        r = requests.get(f"{API}/admin/me", headers=admin_headers)
        assert r.status_code == 200
        assert r.json()["role"] == "admin"

    def test_admin_stats_via_bearer(self, admin_headers):
        r = requests.get(f"{API}/admin/stats", headers=admin_headers)
        assert r.status_code == 200
        s = r.json()
        assert s["total_units"] >= 12
        assert s["total_lessons"] >= 20

    def test_admin_users_list_via_bearer(self, admin_headers):
        r = requests.get(f"{API}/admin/users", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_admin_update_user_via_bearer(self, admin_headers):
        # create disposable user
        email = f"TEST_adm_upd_{uuid.uuid4().hex[:8]}@klar.app"
        r = requests.post(f"{API}/auth/register", json={"email": email, "password": "test123", "name": "X"})
        uid = r.json()["user"]["id"]
        r = requests.put(f"{API}/admin/users/{uid}", headers=admin_headers,
                         json={"xp": 42})
        assert r.status_code == 200
        r = requests.get(f"{API}/admin/users/{uid}", headers=admin_headers)
        assert r.json()["xp"] == 42
        # cleanup
        requests.delete(f"{API}/admin/users/{uid}", headers=admin_headers)
