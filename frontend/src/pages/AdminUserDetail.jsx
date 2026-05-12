import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api, { formatApiError } from "../lib/api";
import { NbButton } from "../components/AppShell";
import { ArrowLeft, Save, MessageCircle, Shield, ShieldCheck, Crown, Award } from "lucide-react";
import { toast } from "sonner";

export default function AdminUserDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [u, setU] = useState(null);
  const [tutor, setTutor] = useState([]);
  const [showTutor, setShowTutor] = useState(false);
  const [edit, setEdit] = useState({});
  const [toggling, setToggling] = useState(false);
  const [premToggling, setPremToggling] = useState(false);
  const [allBadges, setAllBadges] = useState([]);
  const [badgeBusy, setBadgeBusy] = useState("");

  useEffect(() => {
    api.get(`/admin/users/${id}`).then(({ data }) => {
      setU(data);
      setEdit({ name: data.name, xp: data.xp, streak: data.streak, hearts: data.hearts });
    }).catch(() => nav("/admin"));
    api.get("/badges").then(({ data }) => setAllBadges(data || [])).catch(() => {});
  }, [id, nav]);

  const save = async () => {
    try {
      await api.put(`/admin/users/${id}`, edit);
      toast.success("Güncellendi");
      const { data } = await api.get(`/admin/users/${id}`);
      setU(data);
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const toggleAdmin = async () => {
    if (!u) return;
    const next = !u.is_admin;
    if (!window.confirm(next ? "Bu kullanıcıya ADMIN yetkisi verilsin mi?" : "Admin yetkisi geri alınsın mı?")) return;
    setToggling(true);
    try {
      await api.put(`/admin/users/${id}/admin`, { is_admin: next });
      toast.success(next ? "Admin yetkisi verildi" : "Admin yetkisi alındı");
      const { data } = await api.get(`/admin/users/${id}`);
      setU(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally {
      setToggling(false);
    }
  };

  const togglePremium = async () => {
    if (!u) return;
    const next = !u.is_premium;
    if (!window.confirm(next ? "Bu kullanıcıya PREMIUM verilsin mi? (Ödüller otomatik uygulanır)" : "Premium iptal edilsin mi?")) return;
    setPremToggling(true);
    try {
      await api.put(`/admin/users/${id}/premium`, { is_premium: next });
      toast.success(next ? "Premium verildi" : "Premium iptal edildi");
      const { data } = await api.get(`/admin/users/${id}`);
      setU(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally {
      setPremToggling(false);
    }
  };

  const loadTutor = async () => {
    const { data } = await api.get(`/admin/users/${id}/tutor`);
    setTutor(data);
    setShowTutor(true);
  };

  const toggleBadge = async (badgeId, hasIt) => {
    setBadgeBusy(badgeId);
    try {
      const { data } = await api.put(`/admin/users/${id}/badges`, {
        action: hasIt ? "remove" : "add",
        badge_id: badgeId,
      });
      setU({ ...u, achievements: data.achievements || [] });
      toast.success(hasIt ? "Rozet alındı" : "Rozet verildi");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally {
      setBadgeBusy("");
    }
  };

  if (!u) return <div className="p-8 text-center text-slate-500">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="admin-user-detail">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b-2 border-slate-900">
        <div className="max-w-md mx-auto flex items-center gap-3 px-4 py-3">
          <Link to="/admin" className="flex items-center gap-1 text-sm font-bold"><ArrowLeft size={18} /> Geri</Link>
          <span className="font-heading text-lg font-black ml-auto">{u.name}</span>
        </div>
      </header>
      <main className="max-w-md mx-auto px-4 py-6 space-y-3">
        <div className="nb-card p-4">
          <p className="text-xs font-bold tracking-widest uppercase text-slate-500">E-posta</p>
          <p className="font-bold mb-2">{u.email}</p>
          <p className="text-xs text-slate-500">Kayıt: {u.created_at?.slice(0, 10)} · Son ders: {u.last_lesson_date || "-"}</p>
          <p className="text-xs text-slate-500 mt-1">Tamamlanan ders: {u.completed_count} · AI mesaj: {u.tutor_message_count}</p>
        </div>

        {/* Admin role toggle */}
        <div className={`nb-card p-4 flex items-center gap-3 ${u.is_admin ? "bg-amber-50" : ""}`} data-testid="admin-toggle-card">
          <div className={`w-12 h-12 rounded-xl border-2 border-slate-900 flex items-center justify-center shrink-0 ${u.is_admin ? "bg-[#F4CE14]" : "bg-slate-100"}`}>
            {u.is_admin ? <ShieldCheck size={22} className="text-slate-900" /> : <Shield size={22} className="text-slate-500" />}
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Yetki</p>
            <p className="font-heading font-black text-base">{u.is_admin ? "Admin" : "Standart Kullanıcı"}</p>
          </div>
          <NbButton
            variant={u.is_admin ? "white" : "primary"}
            onClick={toggleAdmin}
            disabled={toggling}
            data-testid="toggle-admin-btn"
            className="text-xs"
          >
            {u.is_admin ? "Yetkiyi Al" : "Admin Yap"}
          </NbButton>
        </div>

        {/* Premium toggle */}
        <div className={`nb-card p-4 flex items-center gap-3 ${u.is_premium ? "bg-gradient-to-br from-amber-100 to-orange-100" : ""}`} data-testid="premium-toggle-card">
          <div className={`w-12 h-12 rounded-xl border-2 border-slate-900 flex items-center justify-center shrink-0 ${u.is_premium ? "bg-[#F4CE14]" : "bg-slate-100"}`}>
            <Crown size={22} className={u.is_premium ? "text-slate-900" : "text-slate-400"} />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Premium</p>
            <p className="font-heading font-black text-base">{u.is_premium ? "Aktif" : "Standart"}</p>
            {u.is_premium && u.premium_until && (
              <p className="text-[10px] text-slate-600 font-medium">
                {new Date(u.premium_until).toLocaleDateString("tr-TR")} bitiş
              </p>
            )}
          </div>
          <NbButton
            variant={u.is_premium ? "white" : "primary"}
            onClick={togglePremium}
            disabled={premToggling}
            data-testid="toggle-premium-btn"
            className="text-xs"
          >
            {u.is_premium ? "İptal Et" : "Premium Ver"}
          </NbButton>
        </div>

        <div className="nb-card p-4 space-y-2">
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">İsim</label>
          <input className="nb-input" value={edit.name || ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} data-testid="edit-user-name" />
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-bold tracking-widest uppercase text-slate-500">XP</label>
              <input className="nb-input" type="number" value={edit.xp ?? 0} onChange={(e) => setEdit({ ...edit, xp: parseInt(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Seri</label>
              <input className="nb-input" type="number" value={edit.streak ?? 0} onChange={(e) => setEdit({ ...edit, streak: parseInt(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Can</label>
              <input className="nb-input" type="number" value={edit.hearts ?? 0} onChange={(e) => setEdit({ ...edit, hearts: parseInt(e.target.value) || 0 })} />
            </div>
          </div>
          <NbButton variant="primary" onClick={save} className="w-full" data-testid="save-user-btn">
            <Save size={16} className="inline mr-1" /> Kaydet
          </NbButton>
        </div>

        <div className="nb-card p-4">
          <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-2">Tamamlanan Dersler ({u.completed_lessons.length})</p>
          {u.completed_lessons.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz yok.</p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {u.completed_lessons.map((id) => (
                <span key={id} className="text-xs font-mono bg-emerald-100 px-2 py-1 rounded-md border border-emerald-300">{id}</span>
              ))}
            </div>
          )}
        </div>

        <NbButton variant="secondary" onClick={loadTutor} className="w-full" data-testid="show-tutor-btn">
          <MessageCircle size={16} className="inline mr-1" /> AI Tutor Geçmişi
        </NbButton>

        {/* Badges management */}
        <div className="nb-card p-4" data-testid="admin-badges-card">
          <div className="flex items-center gap-2 mb-3">
            <Award size={18} className="text-[#DD5746]" />
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">
              Rozetler ({(u.achievements || []).length}/{allBadges.length})
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {allBadges.map((b) => {
              const has = (u.achievements || []).includes(b.id);
              const busy = badgeBusy === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  disabled={busy}
                  onClick={() => toggleBadge(b.id, has)}
                  data-testid={`admin-badge-${b.id}`}
                  className={`p-2 rounded-xl border-2 border-slate-900 text-center transition active:translate-y-0.5 ${
                    has ? "bg-[#F4CE14] shadow-[3px_3px_0_#0f172a]" : "bg-slate-100 grayscale opacity-70 hover:opacity-100"
                  } ${busy ? "opacity-50" : ""}`}
                  title={b.desc}
                >
                  <div className="text-xl leading-none">{b.icon}</div>
                  <div className="text-[10px] font-bold mt-1 line-clamp-1">{b.name}</div>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-slate-500 mt-2">Tıkla: rozet ver/al</p>
        </div>

        {showTutor && (
          <div className="nb-card p-3 space-y-2 max-h-[60vh] overflow-y-auto">
            {tutor.length === 0 && <p className="text-sm text-slate-500 text-center py-4">Mesaj yok.</p>}
            {tutor.map((m, i) => (
              <div key={i} className={`p-2 rounded-xl border-2 border-slate-300 ${m.role === "user" ? "bg-[#DD5746]/10" : "bg-white"}`}>
                <p className="text-xs font-bold uppercase opacity-60 mb-0.5">{m.role}</p>
                <p className="text-sm whitespace-pre-wrap">{m.text}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
