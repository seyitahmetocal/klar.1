import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { NbButton } from "../components/AppShell";
import { Sparkles, Trophy, Brain, Flame } from "lucide-react";

export default function Landing() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/learn" replace />;

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      <div className="max-w-md mx-auto px-5 pt-10 pb-12 flex flex-col min-h-screen">
        <div className="flex items-center gap-2 font-heading text-3xl font-black tracking-tighter mb-2">
          <span className="inline-block w-9 h-9 bg-[#DD5746] border-2 border-slate-900 rounded-md rotate-3" />
          Klar
        </div>
        <p className="text-xs font-bold tracking-widest uppercase text-slate-500" data-testid="landing-tagline">
          Türkler için Almanca
        </p>

        <div className="mt-10 flex-1 flex flex-col items-center justify-center text-center">
          <div className="relative mb-8">
            <div className="absolute -top-4 -left-6 w-16 h-16 bg-[#F4CE14] border-2 border-slate-900 rounded-2xl rotate-[-12deg] flex items-center justify-center text-2xl font-black">
              Hi!
            </div>
            <div className="absolute -bottom-2 -right-6 w-20 h-20 bg-[#3ABEF9] border-2 border-slate-900 rounded-full flex items-center justify-center text-2xl font-black rotate-6">
              Ja!
            </div>
            <div className="w-44 h-44 bg-white border-2 border-slate-900 rounded-3xl shadow-[0_8px_0_0_#0F172A] flex items-center justify-center">
              <span className="text-7xl font-heading font-black text-[#DD5746]">DE</span>
            </div>
          </div>

          <h1 className="font-heading text-4xl sm:text-5xl font-black tracking-tighter leading-[0.95] mb-4">
            Almanca'yı<br />
            <span className="bg-[#F4CE14] px-2 inline-block border-2 border-slate-900 rotate-[-1deg]">eğlenerek</span><br />
            öğren.
          </h1>
          <p className="text-base font-medium text-slate-600 max-w-xs mb-10">
            Günlük 5 dakika ile A1 seviyesini aç. Streakini büyüt, XP topla, AI eğitmenin ile pratik yap.
          </p>
        </div>

        <div className="space-y-3">
          <Link to="/register" className="block">
            <NbButton variant="primary" className="w-full text-lg" data-testid="cta-register">
              Ücretsiz Başla
            </NbButton>
          </Link>
          <Link to="/login" className="block">
            <NbButton variant="white" className="w-full text-lg" data-testid="cta-login">
              Hesabım Var
            </NbButton>
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-2 mt-8 text-center">
          {[
            { icon: Brain, label: "AI Tutor" },
            { icon: Flame, label: "Streak" },
            { icon: Trophy, label: "Sıralama" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="nb-card p-3 flex flex-col items-center gap-1">
              <Icon size={20} className="text-[#DD5746]" />
              <span className="text-xs font-bold">{label}</span>
            </div>
          ))}
        </div>

        <div className="text-center mt-6">
          <Link
            to="/admin/login"
            className="text-xs font-bold tracking-widest uppercase text-slate-500 hover:text-slate-900 underline"
            data-testid="admin-login-link"
          >
            Admin Girişi
          </Link>
        </div>
      </div>
    </div>
  );
}
