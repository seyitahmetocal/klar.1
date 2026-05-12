import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api, { formatApiError, getAdminToken, setAdminToken } from "../lib/api";
import { NbButton } from "../components/AppShell";
import { LogOut, BarChart3, Layers, BookOpen, Users, Megaphone, Plus, Trash2, Edit3, Eye, Shield, X, Crown, Check, AlertCircle, Award } from "lucide-react";
import { toast } from "sonner";

// ----- Custom modals (window.confirm/prompt are blocked in iframe previews) -----
function Modal({ open, onClose, children, testid }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/50" data-testid={testid}>
      <div className="nb-card p-5 w-full max-w-sm animate-fade-up relative">
        <button onClick={onClose} className="absolute top-2 right-2 text-slate-500" aria-label="close">
          <X size={18} />
        </button>
        {children}
      </div>
    </div>
  );
}

function ConfirmModal({ open, message, onConfirm, onCancel, busy }) {
  return (
    <Modal open={open} onClose={onCancel} testid="confirm-modal">
      <p className="font-heading font-black text-lg mb-4">{message}</p>
      <div className="flex gap-2">
        <NbButton variant="white" onClick={onCancel} className="flex-1" data-testid="confirm-cancel">İptal</NbButton>
        <NbButton variant="primary" onClick={onConfirm} className="flex-1" disabled={busy} data-testid="confirm-yes">
          {busy ? "..." : "Evet"}
        </NbButton>
      </div>
    </Modal>
  );
}

function RenameModal({ open, label, initial, onSave, onCancel, busy }) {
  const [v, setV] = useState(initial || "");
  useEffect(() => { setV(initial || ""); }, [initial, open]);
  return (
    <Modal open={open} onClose={onCancel} testid="rename-modal">
      <p className="font-heading font-black text-lg mb-3">{label}</p>
      <input className="nb-input mb-4" value={v} onChange={(e) => setV(e.target.value)} autoFocus data-testid="rename-input" />
      <div className="flex gap-2">
        <NbButton variant="white" onClick={onCancel} className="flex-1">İptal</NbButton>
        <NbButton variant="primary" onClick={() => onSave(v)} className="flex-1" disabled={busy || !v.trim()} data-testid="rename-save">
          {busy ? "..." : "Kaydet"}
        </NbButton>
      </div>
    </Modal>
  );
}

function Tab({ active, onClick, icon: Icon, label, testid }) {
  return (
    <button
      onClick={onClick}
      data-testid={testid}
      className={`flex-1 flex flex-col items-center gap-1 py-3 border-b-4 text-xs font-bold uppercase tracking-widest transition-colors ${
        active ? "border-[#DD5746] text-[#DD5746]" : "border-transparent text-slate-500"
      }`}
    >
      <Icon size={18} />
      {label}
    </button>
  );
}

function StatsTab() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get("/admin/stats").then(({ data }) => setS(data)); }, []);
  if (!s) return <div className="py-8 text-center text-slate-500">Yükleniyor...</div>;

  const cards = [
    { label: "Kullanıcı", val: s.total_users, style: { backgroundColor: "#DD5746", color: "#FFFFFF" } },
    { label: "Bugün Aktif", val: s.active_today, style: { backgroundColor: "#F4CE14" } },
    { label: "Üniteler", val: s.total_units, style: { backgroundColor: "#3ABEF9" } },
    { label: "Dersler", val: s.total_lessons, style: { backgroundColor: "#34D399" } },
    { label: "Toplam XP", val: s.total_xp, style: {} },
    { label: "Ortalama XP", val: s.avg_xp, style: {} },
    { label: "Tamamlanan Ders", val: s.total_completed_lessons, style: {} },
  ];

  return (
    <div data-testid="stats-tab" className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="nb-card p-4" style={c.style} data-testid={`stat-${c.label}`}>
            <p className="text-xs font-bold tracking-widest uppercase opacity-70">{c.label}</p>
            <p className="font-heading text-3xl font-black mt-1">{c.val}</p>
          </div>
        ))}
      </div>
      <div className="nb-card p-4">
        <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-2">Popüler Dersler</p>
        {s.top_lessons.length === 0 && <p className="text-sm text-slate-500">Henüz veri yok.</p>}
        {s.top_lessons.map((l, i) => (
          <div key={l.id} className="flex justify-between py-1.5 border-b last:border-b-0 border-slate-200">
            <span className="font-bold">{i + 1}. {l.title}</span>
            <span className="font-mono text-sm text-slate-600">{l.count}x</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function UnitsTab() {
  const [course, setCourse] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [newUnit, setNewUnit] = useState({ title: "", icon: "star", color: "primary", level: "A1" });
  const [renameTarget, setRenameTarget] = useState(null); // {id, title}
  const [deleteTarget, setDeleteTarget] = useState(null); // {id, title}
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get("/admin/course");
    setCourse(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addUnit = async () => {
    if (!newUnit.title.trim()) return;
    try {
      await api.post("/admin/units", newUnit);
      toast.success("Ünite eklendi");
      setShowAdd(false);
      setNewUnit({ title: "", icon: "star", color: "primary", level: "A1" });
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const doRename = async (newTitle) => {
    if (!renameTarget || !newTitle.trim() || newTitle === renameTarget.title) {
      setRenameTarget(null);
      return;
    }
    setBusy(true);
    try {
      await api.put(`/admin/units/${renameTarget.id}`, { title: newTitle });
      toast.success("Güncellendi");
      setRenameTarget(null);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/admin/units/${deleteTarget.id}`);
      toast.success("Ünite silindi");
      setDeleteTarget(null);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  const changeLevel = async (unitId, level) => {
    try {
      await api.put(`/admin/units/${unitId}`, { level });
      toast.success(`Seviye → ${level}`);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  if (!course) return <div className="py-8 text-center text-slate-500">Yükleniyor...</div>;

  return (
    <div className="space-y-3" data-testid="units-tab">
      <NbButton variant="primary" onClick={() => setShowAdd((v) => !v)} className="w-full" data-testid="add-unit-btn">
        <Plus size={16} className="inline mr-1" /> Yeni Ünite Ekle
      </NbButton>
      {showAdd && (
        <div className="nb-card p-4 space-y-2">
          <input
            className="nb-input"
            placeholder="Ünite başlığı"
            value={newUnit.title}
            onChange={(e) => setNewUnit({ ...newUnit, title: e.target.value })}
            data-testid="new-unit-title"
          />
          <div className="grid grid-cols-3 gap-2">
            <select className="nb-input" value={newUnit.icon} onChange={(e) => setNewUnit({ ...newUnit, icon: e.target.value })}>
              <option value="star">⭐ Yıldız</option>
              <option value="hand">👋 El</option>
              <option value="palette">🎨 Palet</option>
              <option value="users">👥 Kişiler</option>
              <option value="utensils">🍽️ Yemek</option>
              <option value="sun">☀️ Güneş</option>
              <option value="clock">⏰ Saat</option>
              <option value="cloud">☁️ Bulut</option>
              <option value="heart">❤️ Kalp</option>
              <option value="car">🚗 Araba</option>
              <option value="shopping">🛍️ Alışveriş</option>
              <option value="music">🎵 Müzik</option>
              <option value="book">📖 Kitap</option>
            </select>
            <select className="nb-input" value={newUnit.color} onChange={(e) => setNewUnit({ ...newUnit, color: e.target.value })}>
              <option value="primary">Terracotta</option>
              <option value="secondary">Saffron</option>
            </select>
            <select
              className="nb-input"
              value={newUnit.level}
              onChange={(e) => setNewUnit({ ...newUnit, level: e.target.value })}
              data-testid="new-unit-level"
              aria-label="Dil seviyesi"
            >
              <option value="A1">A1 - Başlangıç</option>
              <option value="A2">A2 - Temel</option>
              <option value="B1">B1 - Orta</option>
              <option value="B2">B2 - Üst Orta</option>
              <option value="C1">C1 - İleri</option>
            </select>
          </div>
          <NbButton variant="success" onClick={addUnit} className="w-full" data-testid="save-unit-btn">Kaydet</NbButton>
        </div>
      )}
      {course.units.map((u) => (
        <div key={u.id} className="nb-card p-3" data-testid={`admin-unit-${u.id}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-heading text-lg font-black truncate">{u.title}</p>
                <select
                  className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded-md border-2 border-slate-900 bg-amber-100 cursor-pointer"
                  value={u.level || "A1"}
                  onChange={(e) => changeLevel(u.id, e.target.value)}
                  data-testid={`unit-level-select-${u.id}`}
                  aria-label="Seviye"
                >
                  <option value="A1">A1</option>
                  <option value="A2">A2</option>
                  <option value="B1">B1</option>
                  <option value="B2">B2</option>
                  <option value="C1">C1</option>
                </select>
              </div>
              <p className="text-xs text-slate-500">{u.lessons.length} ders</p>
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                className="nb-tile px-2 py-1.5"
                onClick={() => setRenameTarget({ id: u.id, title: u.title })}
                aria-label="rename"
                data-testid={`rename-unit-${u.id}`}
              >
                <Edit3 size={14} />
              </button>
              <button
                className="nb-tile px-2 py-1.5"
                onClick={() => setDeleteTarget({ id: u.id, title: u.title })}
                aria-label="delete"
                data-testid={`delete-unit-${u.id}`}
              >
                <Trash2 size={14} className="text-rose-500" />
              </button>
            </div>
          </div>
        </div>
      ))}

      <RenameModal
        open={!!renameTarget}
        label="Yeni ünite başlığı"
        initial={renameTarget?.title}
        onCancel={() => setRenameTarget(null)}
        onSave={doRename}
        busy={busy}
      />
      <ConfirmModal
        open={!!deleteTarget}
        message={`"${deleteTarget?.title}" ünitesi ve içindeki tüm dersler silinecek. Devam edilsin mi?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={doDelete}
        busy={busy}
      />
    </div>
  );
}

function LessonsTab() {
  const [course, setCourse] = useState(null);
  const [adding, setAdding] = useState(null); // unit id
  const [newLesson, setNewLesson] = useState({ title: "", xp: 15 });
  const [deleteTarget, setDeleteTarget] = useState(null); // {id, title}
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const load = useCallback(async () => {
    const { data } = await api.get("/admin/course");
    setCourse(data);
  }, []);

  useEffect(() => { load(); }, [load]);

  const addLesson = async () => {
    try {
      await api.post("/admin/lessons", { ...newLesson, unit_id: adding, exercises: [] });
      setAdding(null);
      setNewLesson({ title: "", xp: 15 });
      toast.success("Ders eklendi");
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/admin/lessons/${deleteTarget.id}`);
      toast.success("Ders silindi");
      setDeleteTarget(null);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  if (!course) return <div className="py-8 text-center text-slate-500">Yükleniyor...</div>;

  return (
    <div className="space-y-4" data-testid="lessons-tab">
      {course.units.map((u) => (
        <div key={u.id} className="nb-card p-3">
          <div className="flex justify-between items-center mb-2">
            <p className="font-heading font-black">{u.title}</p>
            <button className="nb-tile px-2 py-1 text-xs" onClick={() => setAdding(u.id === adding ? null : u.id)} data-testid={`add-lesson-${u.id}`}>
              <Plus size={12} className="inline" /> Ders
            </button>
          </div>
          {adding === u.id && (
            <div className="bg-slate-100 rounded-xl p-2 mb-2 space-y-2">
              <input className="nb-input" placeholder="Ders adı" value={newLesson.title} onChange={(e) => setNewLesson({ ...newLesson, title: e.target.value })} data-testid="new-lesson-title" />
              <input className="nb-input" type="number" placeholder="XP" value={newLesson.xp} onChange={(e) => setNewLesson({ ...newLesson, xp: parseInt(e.target.value) || 15 })} />
              <NbButton variant="success" onClick={addLesson} className="w-full" data-testid="save-lesson-btn">Kaydet</NbButton>
            </div>
          )}
          {u.lessons.map((l) => (
            <div key={l.id} className="flex items-center justify-between py-2 border-b last:border-b-0 border-slate-200" data-testid={`admin-lesson-${l.id}`}>
              <div>
                <p className="font-bold text-sm">{l.title}</p>
                <p className="text-xs text-slate-500">{l.exercises?.length || 0} egz · {l.xp} XP</p>
              </div>
              <div className="flex gap-1">
                <button className="nb-tile px-2 py-1.5" onClick={() => nav(`/admin/preview/${l.id}`)} aria-label="preview"><Eye size={14} /></button>
                <button className="nb-tile px-2 py-1.5" onClick={() => nav(`/admin/lesson/${l.id}`)} aria-label="edit"><Edit3 size={14} /></button>
                <button
                  className="nb-tile px-2 py-1.5"
                  onClick={() => setDeleteTarget({ id: l.id, title: l.title })}
                  aria-label="delete"
                  data-testid={`delete-lesson-${l.id}`}
                >
                  <Trash2 size={14} className="text-rose-500" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ))}

      <ConfirmModal
        open={!!deleteTarget}
        message={`"${deleteTarget?.title}" dersi silinsin mi?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={doDelete}
        busy={busy}
      />
    </div>
  );
}

function UsersTab() {
  const [users, setUsers] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null); // {id, name}
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const load = async () => setUsers((await api.get("/admin/users")).data);
  useEffect(() => { load(); }, []);

  const doDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.delete(`/admin/users/${deleteTarget.id}`);
      toast.success("Kullanıcı silindi");
      setDeleteTarget(null);
      load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  return (
    <div data-testid="users-tab">
      <div className="nb-card p-1 overflow-hidden">
        {users.length === 0 && <div className="p-4 text-center text-slate-500 text-sm">Kullanıcı yok</div>}
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between px-3 py-2 border-b last:border-b-0 border-slate-200" data-testid={`admin-user-${u.id}`}>
            <button className="flex-1 text-left" onClick={() => nav(`/admin/user/${u.id}`)}>
              <p className="font-bold">{u.name}</p>
              <p className="text-xs text-slate-500">{u.email} · {u.xp} XP · {u.streak}🔥</p>
            </button>
            <button
              className="nb-tile px-2 py-1.5"
              onClick={() => setDeleteTarget({ id: u.id, name: u.name || u.email })}
              aria-label="delete"
              data-testid={`delete-user-${u.id}`}
            >
              <Trash2 size={14} className="text-rose-500" />
            </button>
          </div>
        ))}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        message={`"${deleteTarget?.name}" kullanıcısı ve tüm verileri silinsin mi?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={doDelete}
        busy={busy}
      />
    </div>
  );
}

function PremiumTab() {
  const [settings, setSettings] = useState(null);
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("pending"); // pending|approved|rejected|all
  const [busy, setBusy] = useState(false);
  // local form state
  const [price, setPrice] = useState(48);
  const [currency, setCurrency] = useState("TL");
  const [iban, setIban] = useState("");
  const [accountName, setAccountName] = useState("");
  const [xpBonus, setXpBonus] = useState(100);
  const [freezeBonus, setFreezeBonus] = useState(2);
  const [unlimitedHearts, setUnlimitedHearts] = useState(true);
  const [unlockAll, setUnlockAll] = useState(true);
  const [durationDays, setDurationDays] = useState(30);
  const [actionTarget, setActionTarget] = useState(null); // {req, action}
  const [adminNote, setAdminNote] = useState("");

  const loadSettings = useCallback(async () => {
    try {
      const { data } = await api.get("/admin/premium/settings");
      setSettings(data);
      setPrice(data.price);
      setCurrency(data.currency);
      setIban(data.iban || "");
      setAccountName(data.account_name || "");
      setXpBonus(data.rewards?.xp_bonus ?? 100);
      setFreezeBonus(data.rewards?.freeze_bonus ?? 2);
      setUnlimitedHearts(!!data.rewards?.unlimited_hearts);
      setUnlockAll(!!data.rewards?.unlock_all);
      setDurationDays(data.rewards?.duration_days ?? 30);
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  }, []);

  const loadRequests = useCallback(async () => {
    try {
      const params = filter === "all" ? {} : { status: filter };
      const { data } = await api.get("/admin/premium/requests", { params });
      setRequests(data);
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  }, [filter]);

  useEffect(() => { loadSettings(); }, [loadSettings]);
  useEffect(() => { loadRequests(); }, [loadRequests]);

  const saveSettings = async () => {
    setBusy(true);
    try {
      await api.put("/admin/premium/settings", {
        price: parseFloat(price),
        currency,
        iban,
        account_name: accountName,
        rewards: {
          xp_bonus: parseInt(xpBonus) || 0,
          freeze_bonus: parseInt(freezeBonus) || 0,
          unlimited_hearts: unlimitedHearts,
          unlock_all: unlockAll,
          duration_days: parseInt(durationDays) || 0,
        },
      });
      toast.success("Premium ayarları kaydedildi");
      loadSettings();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  const doAction = async () => {
    if (!actionTarget) return;
    setBusy(true);
    try {
      await api.put(`/admin/premium/requests/${actionTarget.req.id}`, {
        action: actionTarget.action,
        admin_note: adminNote,
      });
      toast.success(actionTarget.action === "approve" ? "Premium aktif edildi" : "Reddedildi");
      setActionTarget(null);
      setAdminNote("");
      loadRequests();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  if (!settings) return <div className="py-8 text-center text-slate-500">Yükleniyor...</div>;

  const statusStyle = (s) => ({
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-emerald-100 text-emerald-800",
    rejected: "bg-rose-100 text-rose-800",
  })[s] || "bg-slate-100";

  const statusLabel = (s) => ({ pending: "Bekliyor", approved: "Onaylı", rejected: "Reddedildi" })[s] || s;

  return (
    <div className="space-y-3" data-testid="premium-tab">
      <div className="nb-card p-4 bg-gradient-to-br from-amber-50 to-orange-50">
        <p className="font-heading text-lg font-black flex items-center gap-1">
          <Crown size={18} className="text-amber-500" /> Premium Ayarları
        </p>
        <p className="text-xs text-slate-500 mt-1 mb-3">Fiyat, IBAN ve premium ödüllerini düzenle.</p>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Fiyat</label>
            <input
              className="nb-input"
              type="number"
              step="0.01"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              data-testid="premium-price-input"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Para Birimi</label>
            <input
              className="nb-input"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              maxLength={8}
              data-testid="premium-currency-input"
            />
          </div>
        </div>
        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-2 block">IBAN</label>
        <input
          className="nb-input font-mono text-sm"
          value={iban}
          onChange={(e) => setIban(e.target.value.toUpperCase())}
          placeholder="TR.. ...."
          maxLength={64}
          data-testid="premium-iban-input"
        />
        <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-2 block">Hesap Sahibi</label>
        <input
          className="nb-input"
          value={accountName}
          onChange={(e) => setAccountName(e.target.value)}
          placeholder="Ad Soyad"
          maxLength={120}
          data-testid="premium-account-input"
        />
      </div>

      <div className="nb-card p-4">
        <p className="font-heading text-base font-black mb-2">Ödüller</p>
        <div className="grid grid-cols-3 gap-2 mb-2">
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500">+XP</label>
            <input className="nb-input" type="number" value={xpBonus} onChange={(e) => setXpBonus(e.target.value)} data-testid="premium-xp-bonus" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500">+Freeze</label>
            <input className="nb-input" type="number" min="0" max="3" value={freezeBonus} onChange={(e) => setFreezeBonus(e.target.value)} data-testid="premium-freeze-bonus" />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-slate-500">Süre (gün)</label>
            <input className="nb-input" type="number" value={durationDays} onChange={(e) => setDurationDays(e.target.value)} data-testid="premium-duration" />
          </div>
        </div>
        <label className="flex items-center gap-2 font-bold cursor-pointer text-sm">
          <input type="checkbox" checked={unlimitedHearts} onChange={(e) => setUnlimitedHearts(e.target.checked)} className="w-4 h-4" data-testid="premium-unlimited-hearts" />
          Sınırsız can
        </label>
        <label className="flex items-center gap-2 font-bold cursor-pointer text-sm mt-1">
          <input type="checkbox" checked={unlockAll} onChange={(e) => setUnlockAll(e.target.checked)} className="w-4 h-4" data-testid="premium-unlock-all" />
          Tüm dersleri aç
        </label>
        <NbButton variant="primary" onClick={saveSettings} disabled={busy} className="w-full mt-3" data-testid="save-premium-settings">
          {busy ? "Kaydediliyor..." : "Ayarları Kaydet"}
        </NbButton>
      </div>

      {/* Requests */}
      <div className="nb-card p-4">
        <div className="flex items-center justify-between mb-2 gap-2 flex-wrap">
          <p className="font-heading text-base font-black">Premium Talepleri</p>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="nb-input text-xs py-1 w-auto" data-testid="premium-filter">
            <option value="pending">Bekleyen</option>
            <option value="approved">Onaylı</option>
            <option value="rejected">Reddedilen</option>
            <option value="all">Hepsi</option>
          </select>
        </div>
        {requests.length === 0 && (
          <div className="text-center text-slate-500 py-6 text-sm">Bu filtreye uygun talep yok.</div>
        )}
        <div className="space-y-2">
          {requests.map((r) => (
            <div key={r.id} className="border-2 border-slate-900 rounded-xl p-3" data-testid={`req-row-${r.id}`}>
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="font-bold text-sm">{r.user_name || r.user_email}</p>
                  <p className="text-[11px] text-slate-500">{r.user_email}</p>
                </div>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${statusStyle(r.status)}`}>
                  {statusLabel(r.status)}
                </span>
              </div>
              <p className="text-xs mt-1">{r.amount} {r.currency} · {new Date(r.created_at).toLocaleString("tr-TR")}</p>
              {r.payment_ref && <p className="text-xs text-slate-700 mt-0.5">Ref: {r.payment_ref}</p>}
              {r.note && <p className="text-xs text-slate-600 mt-0.5">Not: {r.note}</p>}
              {r.admin_note && <p className="text-xs text-emerald-700 mt-0.5">Admin: {r.admin_note}</p>}
              {r.status === "pending" && (
                <div className="flex gap-2 mt-2">
                  <NbButton
                    variant="success"
                    onClick={() => { setActionTarget({ req: r, action: "approve" }); setAdminNote(""); }}
                    className="flex-1 text-xs"
                    data-testid={`approve-${r.id}`}
                  >
                    <Check size={14} className="inline mr-1" /> Onayla
                  </NbButton>
                  <NbButton
                    variant="white"
                    onClick={() => { setActionTarget({ req: r, action: "reject" }); setAdminNote(""); }}
                    className="flex-1 text-xs"
                    data-testid={`reject-${r.id}`}
                  >
                    <X size={14} className="inline mr-1" /> Reddet
                  </NbButton>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <Modal open={!!actionTarget} onClose={() => setActionTarget(null)} testid="premium-action-modal">
        <p className="font-heading font-black text-lg mb-2 flex items-center gap-1">
          {actionTarget?.action === "approve" ? <><Check size={18} className="text-emerald-500" /> Talebi onayla</> : <><AlertCircle size={18} className="text-rose-500" /> Talebi reddet</>}
        </p>
        <p className="text-sm text-slate-600 mb-3">{actionTarget?.req?.user_email}</p>
        <textarea
          className="nb-input min-h-[60px] mb-3"
          placeholder="Not (kullanıcıya gösterilecek, isteğe bağlı)"
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          maxLength={500}
          data-testid="admin-note-input"
        />
        <div className="flex gap-2">
          <NbButton variant="white" onClick={() => setActionTarget(null)} className="flex-1" disabled={busy}>İptal</NbButton>
          <NbButton
            variant={actionTarget?.action === "approve" ? "success" : "primary"}
            onClick={doAction}
            className="flex-1"
            disabled={busy}
            data-testid="confirm-action-btn"
          >
            {busy ? "..." : (actionTarget?.action === "approve" ? "Onayla" : "Reddet")}
          </NbButton>
        </div>
      </Modal>
    </div>
  );
}

function BadgesTab() {
  const [list, setList] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await api.get("/admin/badges");
    setList(data || []);
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (form, isEdit) => {
    setBusy(true);
    try {
      if (isEdit) {
        await api.put(`/admin/badges/${form.id}`, {
          name: form.name, icon: form.icon, desc: form.desc,
          rule: form.ruleType === "manual" ? { type: "manual" } : { type: form.ruleType, threshold: parseInt(form.threshold) || 0 },
        });
      } else {
        await api.post("/admin/badges", {
          id: form.id, name: form.name, icon: form.icon, desc: form.desc,
          rule: form.ruleType === "manual" ? { type: "manual" } : { type: form.ruleType, threshold: parseInt(form.threshold) || 0 },
        });
      }
      toast.success(isEdit ? "Rozet güncellendi" : "Rozet eklendi");
      setShowAdd(false); setEditing(null); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
    finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm(`'${id}' rozetini sil?`)) return;
    try {
      await api.delete(`/admin/badges/${id}`);
      toast.success("Silindi"); load();
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div className="space-y-3" data-testid="badges-tab">
      <div className="flex items-center justify-between">
        <p className="font-heading font-black text-lg">Özel Rozetler</p>
        <NbButton variant="primary" onClick={() => setShowAdd(true)} className="text-xs px-3 py-2" data-testid="add-badge-btn">
          <Plus size={14} className="inline mr-1" /> Yeni
        </NbButton>
      </div>
      {list.length === 0 && (
        <p className="text-sm text-slate-500 text-center py-6">Henüz özel rozet yok. "Yeni" ile ekle.</p>
      )}
      {list.map((b) => (
        <div key={b.id} className="nb-card p-3 flex items-center gap-3" data-testid={`badge-row-${b.id}`}>
          <div className="w-12 h-12 rounded-xl border-2 border-slate-900 bg-amber-100 flex items-center justify-center text-2xl shrink-0">{b.icon}</div>
          <div className="flex-1 min-w-0">
            <p className="font-bold truncate">{b.name}</p>
            <p className="text-[10px] text-slate-500 font-mono">{b.id}</p>
            <p className="text-[11px] text-slate-600 truncate">{b.desc || "—"}</p>
            <p className="text-[10px] mt-0.5">
              <span className="inline-block px-1.5 py-0.5 rounded border border-slate-400 bg-slate-50 font-bold">
                {b.rule?.type === "manual" || !b.rule?.type ? "Manuel" : `${b.rule.type} ≥ ${b.rule.threshold}`}
              </span>
            </p>
          </div>
          <button onClick={() => setEditing(b)} className="nb-tile p-2" aria-label="edit"><Edit3 size={14} /></button>
          <button onClick={() => remove(b.id)} className="nb-tile p-2 text-rose-500" aria-label="delete"><Trash2 size={14} /></button>
        </div>
      ))}
      <BadgeFormModal
        open={showAdd || !!editing}
        initial={editing}
        busy={busy}
        onClose={() => { setShowAdd(false); setEditing(null); }}
        onSave={(form) => save(form, !!editing)}
      />
    </div>
  );
}

function BadgeFormModal({ open, initial, busy, onClose, onSave }) {
  const [form, setForm] = useState({ id: "", name: "", icon: "🏅", desc: "", ruleType: "manual", threshold: 0 });
  useEffect(() => {
    if (open) {
      setForm({
        id: initial?.id || "",
        name: initial?.name || "",
        icon: initial?.icon || "🏅",
        desc: initial?.desc || "",
        ruleType: initial?.rule?.type || "manual",
        threshold: initial?.rule?.threshold || 0,
      });
    }
  }, [open, initial]);
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} testid="badge-form-modal">
      <p className="font-heading font-black text-lg mb-3">{initial ? "Rozeti Düzenle" : "Yeni Rozet"}</p>
      {!initial && (
        <>
          <label className="text-[10px] font-bold uppercase text-slate-500">ID (kısa, harf+rakam)</label>
          <input className="nb-input mb-2" value={form.id} onChange={(e) => setForm({ ...form, id: e.target.value })} placeholder="ornek: hizli_baslangic" data-testid="badge-id-input" />
        </>
      )}
      <label className="text-[10px] font-bold uppercase text-slate-500">Ad</label>
      <input className="nb-input mb-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} data-testid="badge-name-input" />
      <label className="text-[10px] font-bold uppercase text-slate-500">İkon (emoji)</label>
      <input className="nb-input mb-2" value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} maxLength={4} data-testid="badge-icon-input" />
      <label className="text-[10px] font-bold uppercase text-slate-500">Açıklama</label>
      <textarea className="nb-input mb-2 min-h-[60px]" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} maxLength={200} data-testid="badge-desc-input" />
      <label className="text-[10px] font-bold uppercase text-slate-500">Otomatik Kazanma Kuralı</label>
      <select className="nb-input mb-2" value={form.ruleType} onChange={(e) => setForm({ ...form, ruleType: e.target.value })} data-testid="badge-rule-type">
        <option value="manual">Manuel (admin elle verir)</option>
        <option value="lessons_count">X ders tamamlanırsa</option>
        <option value="xp">X XP'ye ulaşırsa</option>
        <option value="streak">X günlük seri</option>
      </select>
      {form.ruleType !== "manual" && (
        <>
          <label className="text-[10px] font-bold uppercase text-slate-500">Eşik</label>
          <input className="nb-input mb-3" type="number" value={form.threshold} onChange={(e) => setForm({ ...form, threshold: e.target.value })} data-testid="badge-threshold-input" />
        </>
      )}
      <div className="flex gap-2">
        <NbButton variant="white" onClick={onClose} className="flex-1" disabled={busy}>İptal</NbButton>
        <NbButton variant="primary" onClick={() => onSave(form)} className="flex-1" disabled={busy || !form.name.trim() || (!initial && !form.id.trim())} data-testid="save-badge-btn">
          {busy ? "..." : "Kaydet"}
        </NbButton>
      </div>
    </Modal>
  );
}

function AnnouncementTab() {
  const [text, setText] = useState("");
  const [active, setActive] = useState(false);

  useEffect(() => {
    api.get("/announcement").then(({ data }) => {
      setText(data.text || "");
      setActive(!!data.active);
    });
  }, []);

  const save = async () => {
    try {
      await api.put("/admin/announcement", { text, active });
      toast.success("Duyuru güncellendi");
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  return (
    <div className="space-y-3" data-testid="announcement-tab">
      <div className="nb-card p-4 space-y-3">
        <div>
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Duyuru Metni</label>
          <textarea
            className="nb-input mt-1.5 min-h-[100px] resize-y"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Tüm kullanıcıların üst kısımda göreceği mesaj..."
            data-testid="announcement-text"
          />
        </div>
        <label className="flex items-center gap-2 font-bold cursor-pointer">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="w-5 h-5" data-testid="announcement-active" />
          Aktif (kullanıcılara göster)
        </label>
        <NbButton variant="primary" onClick={save} className="w-full" data-testid="save-announcement-btn">Kaydet</NbButton>
      </div>
      <div className="nb-card p-3" style={{ backgroundColor: "#F4CE14" }}>
        <p className="text-xs font-bold tracking-widest uppercase opacity-70 mb-1">Önizleme</p>
        <p className="text-sm font-bold">{text || "(boş)"}</p>
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("stats");
  const [authed, setAuthed] = useState(false);
  const nav = useNavigate();

  // Token-based auth check (no /admin/me round-trip needed)
  useEffect(() => {
    const t = getAdminToken();
    if (!t) {
      nav("/admin/login");
      return;
    }
    setAuthed(true);
  }, [nav]);

  const logout = () => {
    setAdminToken(null);
    nav("/");
  };

  if (!authed) return null;

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="admin-dashboard">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b-2 border-slate-900">
        <div className="max-w-md mx-auto flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 font-heading text-xl font-black tracking-tighter">
            <Shield size={20} /> Admin
          </div>
          <button onClick={logout} className="text-sm font-bold flex items-center gap-1" data-testid="admin-logout">
            <LogOut size={16} /> Çıkış
          </button>
        </div>
      </header>
      <div className="max-w-md mx-auto bg-white border-b-2 border-slate-900 flex overflow-x-auto">
        <Tab active={tab === "stats"} onClick={() => setTab("stats")} icon={BarChart3} label="İstatistik" testid="tab-stats" />
        <Tab active={tab === "units"} onClick={() => setTab("units")} icon={Layers} label="Ünite" testid="tab-units" />
        <Tab active={tab === "lessons"} onClick={() => setTab("lessons")} icon={BookOpen} label="Ders" testid="tab-lessons" />
        <Tab active={tab === "users"} onClick={() => setTab("users")} icon={Users} label="Üye" testid="tab-users" />
        <Tab active={tab === "premium"} onClick={() => setTab("premium")} icon={Crown} label="Premium" testid="tab-premium" />
        <Tab active={tab === "badges"} onClick={() => setTab("badges")} icon={Award} label="Rozet" testid="tab-badges" />
        <Tab active={tab === "ann"} onClick={() => setTab("ann")} icon={Megaphone} label="Duyuru" testid="tab-ann" />
      </div>
      <main className="max-w-md mx-auto px-4 py-6">
        {tab === "stats" && <StatsTab />}
        {tab === "units" && <UnitsTab />}
        {tab === "lessons" && <LessonsTab />}
        {tab === "users" && <UsersTab />}
        {tab === "premium" && <PremiumTab />}
        {tab === "badges" && <BadgesTab />}
        {tab === "ann" && <AnnouncementTab />}
      </main>
    </div>
  );
}
