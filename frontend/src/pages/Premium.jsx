import { useEffect, useState } from "react";
import { Shell, NbButton } from "../components/AppShell";
import api from "../lib/api";
import { Crown, Check, Heart, Lock, Snowflake, Zap, Copy, Clock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";

const STATUS_LABEL = {
  pending: { tr: "Bekliyor", color: "bg-amber-100 text-amber-800" },
  approved: { tr: "Onaylandı ✓", color: "bg-emerald-100 text-emerald-800" },
  rejected: { tr: "Reddedildi", color: "bg-rose-100 text-rose-800" },
};

export default function Premium() {
  const { user, refresh } = useAuth();
  const [info, setInfo] = useState(null);
  const [requests, setRequests] = useState([]);
  const [paymentRef, setPaymentRef] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [{ data: i }, { data: r }] = await Promise.all([
        api.get("/premium/info"),
        api.get("/premium/my-requests"),
      ]);
      setInfo(i);
      setRequests(r);
    } catch (e) {
      toast.error("Premium bilgisi yüklenemedi");
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async () => {
    setBusy(true);
    try {
      await api.post("/premium/request", { payment_ref: paymentRef, note });
      toast.success("Talebin alındı! Admin onayını bekle.");
      setPaymentRef("");
      setNote("");
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || "Talep oluşturulamadı");
    } finally {
      setBusy(false);
    }
  };

  const copyIban = () => {
    if (!info?.iban) return;
    navigator.clipboard?.writeText(info.iban);
    toast.success("IBAN kopyalandı");
  };

  if (!info) return <Shell><div className="text-center py-20 text-slate-500">Yükleniyor...</div></Shell>;

  const isPremium = !!user?.is_premium;
  const hasPending = requests.some((r) => r.status === "pending");

  const benefits = [
    { icon: Heart, text: "Sınırsız can — hatadan ders çık" },
    { icon: Lock, text: "Tüm üniteler kilitsiz, istediğinden başla" },
    { icon: Zap, text: `+${info.rewards.xp_bonus} XP bonus` },
    { icon: Snowflake, text: `+${info.rewards.freeze_bonus} streak freeze` },
  ];

  return (
    <Shell>
      <div data-testid="premium-page" className="space-y-4">
        <div className="text-center mb-3">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 border-2 border-slate-900 shadow-[0_4px_0_0_#0F172A] mb-3 rotate-[-3deg]">
            <Crown size={40} className="text-slate-900" strokeWidth={2.5} />
          </div>
          <h1 className="font-heading text-3xl font-black tracking-tighter">Klar Premium</h1>
          <p className="text-sm text-slate-600 font-medium mt-1">Almancanı ücretsiz duvarlardan kurtar.</p>
        </div>

        {isPremium && (
          <div className="nb-card p-5 bg-emerald-100 text-center" data-testid="already-premium">
            <Crown size={32} className="text-amber-600 mx-auto mb-2" />
            <p className="font-heading text-xl font-black">Sen zaten Premium üyesin 👑</p>
            {user?.premium_until && (
              <p className="text-xs text-slate-700 font-bold mt-1">
                <Clock size={12} className="inline mr-1" />
                {new Date(user.premium_until).toLocaleDateString("tr-TR")} tarihine kadar geçerli
              </p>
            )}
          </div>
        )}

        {/* Benefits */}
        <div className="nb-card p-4">
          <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-3">Premium ile</p>
          <div className="space-y-2">
            {benefits.map((b, i) => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-100 border-2 border-slate-900 flex items-center justify-center shrink-0">
                  <b.icon size={16} className="text-slate-900" />
                </div>
                <p className="text-sm font-bold flex-1">{b.text}</p>
                <Check size={18} className="text-emerald-500 shrink-0" />
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t-2 border-slate-200 flex items-baseline justify-between">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Tek seferlik</p>
            <p className="font-heading text-3xl font-black">
              {info.price.toFixed(0)}<span className="text-base ml-1">{info.currency}</span>
            </p>
          </div>
          <p className="text-[10px] text-slate-500 mt-1 font-medium">
            {info.rewards.duration_days > 0 ? `${info.rewards.duration_days} gün geçerli` : "Süresiz"}
          </p>
        </div>

        {/* Payment instructions + form (only if not premium) */}
        {!isPremium && (
          <>
            {info.iban ? (
              <div className="nb-card p-4" data-testid="payment-info">
                <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-2">Ödeme Bilgisi</p>
                {info.account_name && (
                  <div className="mb-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Hesap Sahibi</p>
                    <p className="font-bold text-sm">{info.account_name}</p>
                  </div>
                )}
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-2">IBAN</p>
                <div className="flex items-center gap-2">
                  <code className="font-mono text-sm font-bold flex-1 break-all">{info.iban}</code>
                  <button onClick={copyIban} className="nb-tile p-2" aria-label="IBAN kopyala" data-testid="copy-iban-btn">
                    <Copy size={14} />
                  </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-3 font-medium">
                  💡 Açıklamaya kullanıcı adını yaz, sonra aşağıdaki formu doldur. Admin onayından sonra
                  premium aktif olur.
                </p>
              </div>
            ) : (
              <div className="nb-card p-4 bg-slate-100" data-testid="no-iban-warning">
                <p className="text-sm font-bold text-slate-700">⚠️ Ödeme bilgisi henüz eklenmedi.</p>
                <p className="text-xs text-slate-500 mt-1">Lütfen yöneticiyle iletişime geç.</p>
              </div>
            )}

            {hasPending ? (
              <div className="nb-card p-4 bg-amber-50" data-testid="pending-request-banner">
                <p className="font-heading font-black text-base">⏳ Bekleyen talebin var</p>
                <p className="text-xs text-slate-600 mt-1 font-medium">
                  Admin onayından sonra premium otomatik aktif olur.
                </p>
              </div>
            ) : info.iban && (
              <div className="nb-card p-4" data-testid="premium-form">
                <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-2">Ödeme Sonrası Talep Oluştur</p>
                <input
                  className="nb-input mb-2"
                  placeholder="Banka açıklaması / referans (örn: 'Ahmet Y. - klar')"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  data-testid="payment-ref-input"
                  maxLength={200}
                />
                <textarea
                  className="nb-input mb-3 min-h-[60px]"
                  placeholder="İsteğe bağlı not"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  data-testid="premium-note-input"
                />
                <NbButton
                  variant="primary"
                  className="w-full"
                  onClick={submit}
                  disabled={busy}
                  data-testid="submit-premium-request"
                >
                  {busy ? "Gönderiliyor..." : "Talebi Gönder"}
                </NbButton>
              </div>
            )}
          </>
        )}

        {/* Past requests */}
        {requests.length > 0 && (
          <div className="nb-card p-4" data-testid="my-requests">
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500 mb-2">Talep Geçmişin</p>
            <div className="space-y-2">
              {requests.map((r) => {
                const meta = STATUS_LABEL[r.status] || STATUS_LABEL.pending;
                return (
                  <div key={r.id} className="border-2 border-slate-900 rounded-xl p-3" data-testid={`req-${r.id}`}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold">{r.amount} {r.currency}</p>
                      <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${meta.color}`}>
                        {meta.tr}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 font-medium mt-1">
                      {new Date(r.created_at).toLocaleDateString("tr-TR")}
                    </p>
                    {r.payment_ref && <p className="text-xs mt-1">Ref: {r.payment_ref}</p>}
                    {r.admin_note && <p className="text-xs mt-1 text-slate-700">Admin: {r.admin_note}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
