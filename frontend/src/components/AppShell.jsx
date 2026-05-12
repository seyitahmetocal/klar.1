import { NavLink, useNavigate } from "react-router-dom";
import { Home, Trophy, MessageCircle, User, Flame, Heart, Zap, Megaphone, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../lib/api";

export function TopBar() {
  const { user } = useAuth();
  const [eta, setEta] = useState("");

  useEffect(() => {
    const tick = () => {
      if (!user || (user.hearts ?? 5) >= 5 || !user.hearts_updated_at) {
        setEta("");
        return;
      }
      try {
        const last = new Date(user.hearts_updated_at);
        const next = new Date(last.getTime() + 30 * 60000);
        const diffMs = next - new Date();
        if (diffMs <= 0) { setEta("yakında"); return; }
        const m = Math.floor(diffMs / 60000);
        const s = Math.floor((diffMs % 60000) / 1000);
        setEta(m > 0 ? `${m} dk` : `${s} sn`);
      } catch { setEta(""); }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [user]);

  if (!user) return null;
  const isPremium = !!user.is_premium;
  return (
    <header
      className="sticky top-0 z-40 bg-[#FDFBF7]/90 backdrop-blur-md border-b-2 border-slate-900"
      data-testid="top-bar"
    >
      <div className="max-w-md mx-auto flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 font-heading text-2xl font-black tracking-tighter">
          <span className="inline-block w-7 h-7 bg-[#DD5746] border-2 border-slate-900 rounded-md rotate-3" />
          Klar
        </div>
        <div className="flex items-center gap-3 text-sm font-bold">
          <span className="flex items-center gap-1 text-orange-600" data-testid="streak-counter">
            <Flame size={18} className="fill-orange-500" /> {user.streak || 0}
          </span>
          <span className="flex items-center gap-1 text-rose-500" data-testid="hearts-counter" title={isPremium ? "Premium — sınırsız can" : (eta ? `Sonraki can: ${eta}` : "Tüm canların dolu")}>
            <Heart size={18} className="fill-rose-500" /> {isPremium ? "∞" : (user.hearts ?? 5)}
            {!isPremium && eta && <span className="text-[10px] font-mono text-slate-500 ml-0.5">{eta}</span>}
          </span>
          <span className="flex items-center gap-1 text-amber-600" data-testid="xp-counter">
            <Zap size={18} className="fill-amber-400" /> {user.xp || 0}
          </span>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const items = [
    { to: "/learn", icon: Home, label: "Öğren", id: "nav-home" },
    { to: "/leaderboard", icon: Trophy, label: "Sıralama", id: "nav-leaderboard" },
    { to: "/friends", icon: Users, label: "Arkadaş", id: "nav-friends" },
    { to: "/tutor", icon: MessageCircle, label: "Eğitmen", id: "nav-tutor" },
    { to: "/profile", icon: User, label: "Profil", id: "nav-profile" },
  ];
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-slate-900 z-40"
      data-testid="bottom-nav"
    >
      <div className="max-w-md mx-auto flex justify-around py-2">
        {items.map(({ to, icon: Icon, label, id }) => (
          <NavLink
            key={to}
            to={to}
            data-testid={id}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-xs font-bold transition-colors ${
                isActive ? "text-[#DD5746]" : "text-slate-500"
              }`
            }
          >
            <Icon size={22} strokeWidth={2.5} />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

export function Shell({ children, withNav = true }) {
  const [ann, setAnn] = useState(null);
  useEffect(() => {
    if (!withNav) return;
    api.get("/announcement").then(({ data }) => {
      if (data?.active && data?.text) setAnn(data.text);
    }).catch(() => {});
  }, [withNav]);

  return (
    <div className="min-h-screen bg-[#FDFBF7]">
      {withNav && <TopBar />}
      {ann && (
        <div className="bg-[#F4CE14] border-b-2 border-slate-900" data-testid="announcement-banner">
          <div className="max-w-md mx-auto px-4 py-2 flex items-start gap-2">
            <Megaphone size={16} className="shrink-0 mt-0.5" />
            <p className="text-sm font-bold leading-snug">{ann}</p>
          </div>
        </div>
      )}
      <main className="max-w-md mx-auto px-4 pt-4 pb-28">{children}</main>
      {withNav && <BottomNav />}
    </div>
  );
}

export function NbButton({ children, variant = "primary", className = "", ...props }) {
  const variants = {
    primary: "bg-[#DD5746] text-white",
    secondary: "bg-[#F4CE14] text-slate-900",
    white: "bg-white text-slate-900",
    success: "bg-emerald-500 text-white",
    ghost: "bg-transparent text-slate-900 border-slate-900",
  };
  return (
    <button
      {...props}
      className={`nb-btn px-6 py-3 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function useGoBack() {
  const nav = useNavigate();
  return () => nav(-1);
}
