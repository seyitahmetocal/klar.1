import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NbButton } from "../components/AppShell";
import { ArrowLeft } from "lucide-react";
import { toast } from "sonner";

function AuthLayout({ title, subtitle, children, testid }) {
  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid={testid}>
      <div className="max-w-md mx-auto px-5 pt-6 pb-12">
        <Link to="/" className="inline-flex items-center gap-1 text-sm font-bold text-slate-600 mb-8" data-testid="back-home">
          <ArrowLeft size={18} /> Geri
        </Link>
        <h1 className="font-heading text-4xl font-black tracking-tighter mb-2">{title}</h1>
        <p className="text-sm font-medium text-slate-600 mb-8">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { user, login, formatApiError } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/learn" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await login(email, password);
      nav("/learn");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Giriş başarısız");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Tekrar hoş geldin." subtitle="Almanca yolculuğuna devam et." testid="login-page">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">E-posta</label>
          <input
            data-testid="login-email"
            className="nb-input mt-1.5"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Şifre</label>
          <input
            data-testid="login-password"
            className="nb-input mt-1.5"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <NbButton type="submit" variant="primary" disabled={busy} className="w-full text-lg mt-2" data-testid="login-submit">
          {busy ? "Giriş yapılıyor..." : "Giriş Yap"}
        </NbButton>
        <p className="text-center text-sm font-medium text-slate-600">
          Hesabın yok mu?{" "}
          <Link to="/register" className="text-[#DD5746] font-bold underline" data-testid="link-register">
            Kayıt ol
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, register, formatApiError } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/learn" replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error("Şifre en az 6 karakter olmalı");
      return;
    }
    setBusy(true);
    try {
      await register(email, password, name);
      toast.success("Hoş geldin! 🌟");
      nav("/learn");
    } catch (err) {
      toast.error(formatApiError(err.response?.data?.detail) || "Kayıt başarısız");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Klar'a katıl." subtitle="İlk dersin seni bekliyor." testid="register-page">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">İsim</label>
          <input
            data-testid="register-name"
            className="nb-input mt-1.5"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">E-posta</label>
          <input
            data-testid="register-email"
            className="nb-input mt-1.5"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Şifre (min 6)</label>
          <input
            data-testid="register-password"
            className="nb-input mt-1.5"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
          />
        </div>
        <NbButton type="submit" variant="primary" disabled={busy} className="w-full text-lg mt-2" data-testid="register-submit">
          {busy ? "Hesap açılıyor..." : "Hesap Aç"}
        </NbButton>
        <p className="text-center text-sm font-medium text-slate-600">
          Zaten üye misin?{" "}
          <Link to="/login" className="text-[#DD5746] font-bold underline" data-testid="link-login">
            Giriş yap
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
