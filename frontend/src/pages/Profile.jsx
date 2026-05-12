import { Shell, NbButton } from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { LogOut, Trophy, Flame, Heart, Zap, Award, Timer, Snowflake, Lock, Crown, Edit3, Sparkles } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import PremiumFrame, { AvatarContent } from "../components/PremiumFrame";

const HEARTS_MAX = 5;
const REGEN_MIN = 30;
const FREEZE_MAX = 3;

function HeartsRegenCard({ user }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const isPremium = !!user.is_premium;
  const hearts = isPremium ? HEARTS_MAX : (user.hearts ?? HEARTS_MAX);
  const isFull = hearts >= HEARTS_MAX;
  let nextEta = null;
  let fullEta = null;
  if (!isPremium && !isFull && user.hearts_updated_at) {
    try {
      const last = new Date(user.hearts_updated_at).getTime();
      const nextMs = last + REGEN_MIN * 60000 - now;
      const fullMs = last + (HEARTS_MAX - hearts) * REGEN_MIN * 60000 - now;
      nextEta = Math.max(0, Math.ceil(nextMs / 60000));
      fullEta = Math.max(0, Math.ceil(fullMs / 60000));
    } catch {}
  }

  return (
    <div
      className="nb-card p-4 mb-4"
      data-testid="hearts-regen-card"
      style={{ backgroundColor: isPremium ? "#FFEFC2" : (isFull ? "#10B981" : "#FFFFFF"), color: !isPremium && isFull ? "#FFFFFF" : undefined }}
    >
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-white text-rose-500 border-2 border-slate-900 rounded-xl flex items-center justify-center shrink-0">
          <Heart size={24} className="fill-rose-500" />
        </div>
        <div className="flex-1">
          <p className="text-xs font-bold tracking-widest uppercase opacity-70">Canlar</p>
          {isPremium ? (
            <div className="flex items-center gap-2 mt-0.5">
              <Heart size={18} className="fill-rose-500 text-rose-500" />
              <span className="font-heading font-black text-lg">∞ Sınırsız</span>
              <Crown size={16} className="text-amber-600" />
            </div>
          ) : (
            <div className="flex items-center gap-1 mt-0.5">
              {Array.from({ length: HEARTS_MAX }).map((_, i) => (
                <Heart
                  key={i}
                  size={18}
                  className={i < hearts ? "fill-rose-500 text-rose-500" : "text-slate-300"}
                />
              ))}
              <span className="ml-2 font-heading font-black text-lg">{hearts}/{HEARTS_MAX}</span>
            </div>
          )}
        </div>
      </div>
      {!isPremium && !isFull && nextEta != null && (
        <div className="mt-3 pt-3 border-t-2 border-slate-200 flex items-center gap-2">
          <Timer size={16} className="text-slate-500" />
          <p className="text-xs font-bold flex-1">
            Sonraki can: <span className="font-mono">{nextEta} dk</span>
            {hearts < HEARTS_MAX - 1 && (
              <span className="text-slate-500"> · Tam doluluk: <span className="font-mono">{fullEta} dk</span></span>
            )}
          </p>
        </div>
      )}
      {!isPremium && isFull && (
        <div className="mt-3 pt-3 border-t-2 border-white/30 flex items-center gap-2">
          <span className="text-xs font-bold">✓ Tüm canların dolu — derslere başla!</span>
        </div>
      )}
      {isPremium ? (
        <p className="text-[10px] text-amber-700 mt-2 font-bold">👑 Premium üye — canların hiç bitmez.</p>
      ) : (
        <p className="text-[10px] text-slate-500 mt-2">Her 30 dakikada bir +1 can otomatik yenilenir (max 5).</p>
      )}
    </div>
  );
}

function EditProfileModal({ open, user, onClose, onSaved }) {
  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || "");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setName(user?.name || "");
      setBio(user?.bio || "");
      setAvatarUrl(user?.avatar_url || "");
    }
  }, [open, user]);

  if (!open) return null;

  const save = async () => {
    setBusy(true);
    try {
      const { data } = await api.put("/users/me/profile", {
        name,
        bio,
        avatar_url: avatarUrl,
      });
      toast.success("Profil güncellendi");
      onSaved(data);
      onClose();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Güncellenemedi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50" data-testid="edit-profile-modal">
      <div className="nb-card p-5 w-full max-w-sm bg-white animate-fade-up max-h-[90vh] overflow-y-auto">
        <h3 className="font-heading text-xl font-black mb-3">Profili Düzenle</h3>
        <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Ad</label>
        <input
          className="nb-input mb-3"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          data-testid="edit-name-input"
        />
        <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Profil Foto URL (isteğe bağlı)</label>
        <input
          className="nb-input mb-3"
          value={avatarUrl}
          onChange={(e) => setAvatarUrl(e.target.value)}
          placeholder="https://..."
          data-testid="edit-avatar-input"
        />
        {avatarUrl && (
          <div className="mb-3 flex items-center gap-3">
            <img src={avatarUrl} alt="" className="w-14 h-14 rounded-full border-2 border-slate-900 object-cover" onError={(e)=>{e.currentTarget.style.display="none";}} />
            <p className="text-xs text-slate-500">Önizleme</p>
          </div>
        )}
        <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Biyografi</label>
        <textarea
          className="nb-input mb-3 min-h-[80px]"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder="Kısa bir tanıtım yaz... (en fazla 500 karakter)"
          maxLength={500}
          data-testid="edit-bio-input"
        />
        <div className="flex gap-2">
          <NbButton variant="white" onClick={onClose} className="flex-1" disabled={busy}>İptal</NbButton>
          <NbButton variant="primary" onClick={save} className="flex-1" disabled={busy} data-testid="save-profile-btn">
            {busy ? "Kaydediliyor..." : "Kaydet"}
          </NbButton>
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const nav = useNavigate();
  const [course, setCourse] = useState(null);
  const [allBadges, setAllBadges] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [showcasePick, setShowcasePick] = useState(false);

  useEffect(() => {
    api.get("/course").then(({ data }) => setCourse(data));
    api.get("/badges").then(({ data }) => setAllBadges(data)).catch(() => {});
  }, []);

  if (!user) return null;
  const totalLessons = course?.units.reduce((acc, u) => acc + u.lessons.length, 0) || 0;
  const completed = (user.completed_lessons || []).length;
  const pct = totalLessons ? Math.round((completed / totalLessons) * 100) : 0;
  const earnedSet = new Set(user.achievements || []);
  const freezes = user.streak_freezes ?? 0;
  const isPremium = !!user.is_premium;

  const completedSet = new Set(user.completed_lessons || []);
  const byLevel = {};
  if (course) {
    for (const u of course.units) {
      const lvl = u.level || "A1";
      if (!byLevel[lvl]) byLevel[lvl] = { total: 0, done: 0 };
      byLevel[lvl].total += u.lessons.length;
      byLevel[lvl].done += u.lessons.filter((l) => completedSet.has(l.id)).length;
    }
  }
  const levelOrder = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const levels = Object.keys(byLevel).sort((a, b) => {
    const ia = levelOrder.indexOf(a);
    const ib = levelOrder.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const stats = [
    { icon: Zap, label: "XP", val: user.xp, color: "text-amber-500" },
    { icon: Flame, label: "Seri", val: user.streak, color: "text-orange-500" },
    { icon: Heart, label: "Can", val: isPremium ? "∞" : user.hearts, color: "text-rose-500" },
    { icon: Award, label: "Ders", val: completed, color: "text-emerald-500" },
  ];

  return (
    <Shell>
      <div data-testid="profile-page">
        <div className="flex items-center gap-4 mb-2">
          <PremiumFrame isPremium={isPremium} sizeCls="w-20 h-20" crownSize={16}>
            <AvatarContent user={user} emojiSize="text-3xl" />
          </PremiumFrame>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-heading text-2xl font-black tracking-tight" data-testid="profile-name">{user.name}</h2>
              {isPremium && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-md border-2 border-slate-900 bg-amber-100" data-testid="premium-badge">
                  <Crown size={11} /> PREMIUM
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 font-medium truncate" data-testid="profile-email">{user.email}</p>
          </div>
          <button
            onClick={() => setEditOpen(true)}
            className="nb-tile p-2 shrink-0"
            aria-label="profili düzenle"
            data-testid="edit-profile-btn"
          >
            <Edit3 size={16} />
          </button>
        </div>
        {user.bio && (
          <p className="text-sm text-slate-600 mb-4 italic font-medium" data-testid="profile-bio">"{user.bio}"</p>
        )}

        {/* Premium card / CTA */}
        {isPremium ? (
          <div className="nb-card p-4 mb-4 bg-gradient-to-br from-amber-100 via-amber-50 to-orange-100 border-2 border-slate-900" data-testid="premium-card">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#F4CE14] border-2 border-slate-900 rounded-xl flex items-center justify-center shrink-0 shadow-[0_4px_0_0_#0F172A]">
                <Crown size={22} className="text-slate-900" strokeWidth={2.5} />
              </div>
              <div className="flex-1">
                <p className="font-heading text-lg font-black flex items-center gap-1">Premium Üye <Sparkles size={14} className="text-amber-500" /></p>
                {user.premium_until ? (
                  <p className="text-[11px] font-bold text-slate-600">
                    {new Date(user.premium_until).toLocaleDateString("tr-TR")} tarihine kadar
                  </p>
                ) : (
                  <p className="text-[11px] font-bold text-slate-600">Süresiz</p>
                )}
              </div>
            </div>
          </div>
        ) : (
          <Link to="/premium" className="block mb-4" data-testid="premium-cta">
            <div className="nb-card p-4 bg-gradient-to-br from-amber-50 to-orange-100 hover:translate-y-[-2px] transition-transform">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-[#F4CE14] border-2 border-slate-900 rounded-xl flex items-center justify-center shrink-0">
                  <Crown size={22} className="text-slate-900" />
                </div>
                <div className="flex-1">
                  <p className="font-heading text-lg font-black">Premium'a Geç ✨</p>
                  <p className="text-xs text-slate-600 font-medium">Sınırsız can, tüm dersler açık, +100 XP, +2 freeze</p>
                </div>
              </div>
            </div>
          </Link>
        )}

        <HeartsRegenCard user={user} />

        {/* Level progress (A1, A2, ...) */}
        {levels.length > 0 && (
          <div className="nb-card p-4 mb-4" data-testid="levels-card">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-3">Seviye İlerlemesi</p>
            <div className="space-y-3">
              {levels.map((lvl) => {
                const { total, done } = byLevel[lvl];
                const lvlPct = total ? Math.round((done / total) * 100) : 0;
                const finished = total > 0 && done >= total;
                return (
                  <div key={lvl} data-testid={`level-${lvl}`}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className={`text-[11px] font-black uppercase px-2 py-0.5 rounded-md border-2 border-slate-900 ${finished ? "bg-emerald-200" : "bg-amber-100"}`}>
                          {lvl}
                        </span>
                        {finished && <span className="text-xs font-black text-emerald-600">✓ Tamamlandı</span>}
                      </div>
                      <p className="text-xs font-black text-slate-700">{done}/{total}</p>
                    </div>
                    <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden border-2 border-slate-900">
                      <div
                        className={`h-full ${finished ? "bg-emerald-500" : "bg-[#F4CE14]"}`}
                        style={{ width: `${lvlPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Streak Freeze card */}
        <div className="nb-card p-4 mb-4 flex items-center gap-3" data-testid="streak-freeze-card">
          <div className="w-12 h-12 bg-sky-100 border-2 border-slate-900 rounded-xl flex items-center justify-center shrink-0">
            <Snowflake size={22} className="text-sky-600" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Streak Freeze</p>
            <div className="flex items-center gap-1 mt-0.5">
              {Array.from({ length: FREEZE_MAX }).map((_, i) => (
                <Snowflake
                  key={i}
                  size={18}
                  className={i < freezes ? "fill-sky-400 text-sky-500" : "text-slate-300"}
                />
              ))}
              <span className="ml-2 font-heading font-black text-lg" data-testid="freeze-count">
                {freezes}/{FREEZE_MAX}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 mt-1">Her 5 günlük seride +1 kazanırsın. 1 günü atlarsan otomatik kullanılır.</p>
          </div>
        </div>

        {/* Achievements */}
        {allBadges.length > 0 && (
          <div className="nb-card p-4 mb-4" data-testid="badges-card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Rozetler</p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowcasePick((s) => !s)}
                  className={`text-[10px] font-black uppercase px-2 py-1 rounded-md border-2 border-slate-900 ${showcasePick ? "bg-[#DD5746] text-white" : "bg-white"}`}
                  data-testid="showcase-toggle-btn"
                >
                  {showcasePick ? "Bitir" : "Vitrin Seç"}
                </button>
                <p className="font-heading font-black text-sm">{earnedSet.size}/{allBadges.length}</p>
              </div>
            </div>
            {showcasePick && (
              <p className="text-[10px] text-slate-600 mb-2 italic">
                Profilinde gösterilecek 3 rozeti seç. ({(user.showcase_badges || []).length}/3)
              </p>
            )}
            <div className="grid grid-cols-4 gap-2">
              {allBadges.map((b) => {
                const earned = earnedSet.has(b.id);
                const showcase = (user.showcase_badges || []).includes(b.id);
                const handleClick = async () => {
                  if (!showcasePick || !earned) return;
                  const cur = user.showcase_badges || [];
                  let next;
                  if (cur.includes(b.id)) next = cur.filter((x) => x !== b.id);
                  else if (cur.length >= 3) {
                    toast.error("En fazla 3 rozet seçebilirsin");
                    return;
                  } else next = [...cur, b.id];
                  try {
                    const { data } = await api.put("/users/me/showcase", { badge_ids: next });
                    setUser({ ...user, showcase_badges: data.showcase_badges });
                  } catch (e) { toast.error(e.response?.data?.detail || "Hata"); }
                };
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={handleClick}
                    title={`${b.name}\n${b.desc}`}
                    data-testid={`badge-${b.id}`}
                    disabled={showcasePick && !earned}
                    className={`relative aspect-square rounded-2xl border-2 flex flex-col items-center justify-center text-center p-1 transition ${
                      earned ? "bg-amber-100 border-slate-900 shadow-[0_3px_0_0_#0F172A]" : "bg-slate-100 border-slate-900 opacity-60"
                    } ${showcase ? "ring-4 ring-[#DD5746] ring-offset-1" : ""} ${showcasePick && earned ? "cursor-pointer hover:translate-y-[-2px]" : ""}`}
                  >
                    <span className={`text-2xl ${earned ? "" : "grayscale"}`}>{b.icon}</span>
                    <span className="text-[9px] font-black leading-tight mt-0.5 line-clamp-2">{b.name}</span>
                    {!earned && (
                      <Lock size={10} className="absolute top-1 right-1 text-slate-400" />
                    )}
                    {showcase && (
                      <span className="absolute -top-1 -right-1 bg-[#DD5746] text-white text-[8px] font-black w-4 h-4 rounded-full border border-slate-900 flex items-center justify-center">★</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="nb-card p-4 mb-4">
          <div className="flex justify-between items-end mb-2">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Toplam İlerleme</p>
            <p className="font-heading font-black">{pct}%</p>
          </div>
          <div className="h-3 bg-slate-200 rounded-full overflow-hidden border-2 border-slate-900">
            <div className="h-full bg-[#DD5746]" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-slate-500 mt-2 font-medium">{completed} / {totalLessons} ders</p>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-6">
          {stats.map(({ icon: Icon, label, val, color }) => (
            <div key={label} className="nb-card p-4 flex flex-col items-center" data-testid={`stat-${label}`}>
              <Icon size={24} className={color} />
              <p className="font-heading text-2xl font-black mt-1">{val}</p>
              <p className="text-xs font-bold tracking-widest uppercase text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        <NbButton
          variant="white"
          onClick={async () => { await logout(); nav("/"); }}
          className="w-full"
          data-testid="logout-btn"
        >
          <span className="inline-flex items-center gap-2"><LogOut size={18} /> Çıkış Yap</span>
        </NbButton>
      </div>

      <EditProfileModal
        open={editOpen}
        user={user}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => setUser(updated)}
      />
    </Shell>
  );
}
