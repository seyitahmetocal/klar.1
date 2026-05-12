import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { formatApiError, setAdminToken, setUserToken } from "../lib/api";
import { NbButton } from "../components/AppShell";
import { ArrowLeft, Shield, Mail, IdCard } from "lucide-react";
import { toast } from "sonner";

export default function AdminLogin() {
  const [mode, setMode] = useState("tc"); // 'tc' | 'email'
  const [tc, setTc] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "tc") {
        const { data } = await api.post("/auth/admin-login", { tc, password });
        setAdminToken(data.token);
        toast.success("Hoş geldin admin");
        nav("/admin", { state: { fromLogin: true } });
      } else {
        // Email mode: regular login → reject if user is not admin
        const { data } = await api.post("/auth/login", { email: email.toLowerCase().trim(), password });
        if (!data.user?.is_admin) {
          toast.error("Bu hesap admin değil");
          return;
        }
        // Use the token as both auth and admin (role=admin works for both)
        setUserToken(data.token);
        setAdminToken(data.token);
        toast.success(`Hoş geldin ${data.user.name}`);
        nav("/admin", { state: { fromLogin: true } });
      }
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Giriş başarısız");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="admin-login-page">
      <div className="max-w-md mx-auto px-5 pt-6 pb-12">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600 mb-8">
          <ArrowLeft size={18} /> Geri
        </Link>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-14 h-14 bg-slate-900 text-white border-2 border-slate-900 rounded-2xl shadow-[0_4px_0_0_#0F172A] flex items-center justify-center">
            <Shield size={26} />
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Yönetici</p>
            <h1 className="font-heading text-3xl font-black tracking-tighter">Admin Girişi</h1>
          </div>
        </div>

        {/* Mode tabs */}
        <div className="grid grid-cols-2 gap-2 mb-4" data-testid="admin-login-tabs">
          <button
            type="button"
            onClick={() => setMode("tc")}
            data-testid="mode-tc"
            className={`nb-tile px-3 py-2 flex items-center justify-center gap-2 text-sm ${mode === "tc" ? "selected" : ""}`}
          >
            <IdCard size={16} /> TC Kimlik
          </button>
          <button
            type="button"
            onClick={() => setMode("email")}
            data-testid="mode-email"
            className={`nb-tile px-3 py-2 flex items-center justify-center gap-2 text-sm ${mode === "email" ? "selected" : ""}`}
          >
            <Mail size={16} /> E-posta
          </button>
        </div>
        <p className="text-sm font-medium text-slate-600 mb-6">
          {mode === "tc"
            ? "TC kimlik ve şifre ile giriş yap (kurucu admin)."
            : "Admin yetkisi verilmiş bir kullanıcı hesabıyla giriş yap."}
        </p>

        <form onSubmit={submit} className="space-y-4">
          {mode === "tc" ? (
            <div>
              <label className="text-xs font-bold tracking-widest uppercase text-slate-500">TC Kimlik No</label>
              <input
                data-testid="admin-tc"
                className="nb-input mt-1.5"
                inputMode="numeric"
                maxLength={11}
                value={tc}
                onChange={(e) => setTc(e.target.value.replace(/\D/g, ""))}
                required
              />
            </div>
          ) : (
            <div>
              <label className="text-xs font-bold tracking-widest uppercase text-slate-500">E-posta</label>
              <input
                data-testid="admin-email"
                className="nb-input mt-1.5"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          )}
          <div>
            <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Şifre</label>
            <input
              data-testid="admin-password"
              className="nb-input mt-1.5"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <NbButton type="submit" variant="primary" disabled={busy} className="w-full text-lg mt-2" data-testid="admin-submit">
            {busy ? "Giriş yapılıyor..." : "Panele Gir"}
          </NbButton>
        </form>
      </div>
    </div>
  );
}
