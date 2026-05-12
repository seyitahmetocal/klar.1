import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { NbButton } from "../components/AppShell";
import { Trophy, Flame, Zap, Snowflake, Sparkles } from "lucide-react";
import { toast } from "sonner";

export default function LessonDone() {
  const { state } = useLocation();
  const nav = useNavigate();
  const earned = state?.earned ?? 10;
  const streak = state?.streak ?? 1;
  const newBadges = state?.new_badges ?? [];
  const freezeUsed = !!state?.freeze_used;
  const freezeRewarded = !!state?.freeze_rewarded;
  const perfect = !!state?.perfect;

  useEffect(() => {
    if (freezeUsed) {
      toast.success("❄️ Streak donduruldu — bir gün atlanmış olsa da serin korundu!", { duration: 4000 });
    }
    if (freezeRewarded) {
      toast.success("❄️ +1 Streak Freeze kazandın!", { duration: 4000 });
    }
    if (perfect) {
      toast.success("🎖️ Mükemmel ders — hatasız bitirdin!", { duration: 3500 });
    }
    newBadges.forEach((b, idx) => {
      setTimeout(() => {
        toast(`${b.icon} Yeni rozet: ${b.name}`, {
          description: b.desc,
          duration: 5000,
        });
      }, 600 + idx * 700);
    });
  }, [freezeUsed, freezeRewarded, perfect, newBadges]);

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col" data-testid="lesson-done">
      <div className="flex-1 flex flex-col items-center justify-center px-5 text-center animate-pop">
        <div className="w-28 h-28 bg-[#F4CE14] border-2 border-slate-900 rounded-3xl shadow-[0_8px_0_0_#0F172A] flex items-center justify-center mb-6 rotate-[-4deg]">
          <Trophy size={48} className="text-slate-900" strokeWidth={2.5} />
        </div>
        <h1 className="font-heading text-4xl font-black tracking-tighter mb-2">Sehr gut!</h1>
        <p className="text-base font-medium text-slate-600 mb-8">Bir adım daha attın. Devam!</p>

        <div className="grid grid-cols-2 gap-3 w-full max-w-sm">
          <div className="nb-card p-4 flex flex-col items-center">
            <Zap size={24} className="text-amber-500 fill-amber-400" />
            <p className="font-heading text-3xl font-black mt-1" data-testid="earned-xp">+{earned}</p>
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">XP</p>
          </div>
          <div className="nb-card p-4 flex flex-col items-center">
            <Flame size={24} className="text-orange-500 fill-orange-500" />
            <p className="font-heading text-3xl font-black mt-1" data-testid="current-streak">{streak}</p>
            <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Seri</p>
          </div>
        </div>

        {(newBadges.length > 0 || freezeRewarded || freezeUsed) && (
          <div className="mt-6 w-full max-w-sm space-y-3" data-testid="rewards-section">
            {newBadges.map((b) => (
              <div
                key={b.id}
                className="nb-card p-4 flex items-center gap-3 bg-amber-50 animate-pop"
                data-testid={`new-badge-${b.id}`}
              >
                <div className="w-12 h-12 rounded-2xl bg-[#F4CE14] border-2 border-slate-900 flex items-center justify-center text-2xl">
                  {b.icon}
                </div>
                <div className="text-left flex-1">
                  <div className="flex items-center gap-1">
                    <Sparkles size={14} className="text-amber-500" />
                    <p className="text-[10px] uppercase tracking-widest font-black text-amber-600">Yeni Rozet</p>
                  </div>
                  <p className="font-heading font-black text-lg leading-tight">{b.name}</p>
                  <p className="text-xs font-medium text-slate-500">{b.desc}</p>
                </div>
              </div>
            ))}
            {freezeRewarded && (
              <div className="nb-card p-4 flex items-center gap-3 bg-sky-50">
                <div className="w-12 h-12 rounded-2xl bg-sky-100 border-2 border-slate-900 flex items-center justify-center">
                  <Snowflake size={22} className="text-sky-600" />
                </div>
                <div className="text-left flex-1">
                  <p className="text-[10px] uppercase tracking-widest font-black text-sky-600">Ödül</p>
                  <p className="font-heading font-black text-lg leading-tight">+1 Streak Freeze</p>
                  <p className="text-xs font-medium text-slate-500">Bir gün atlasan da serini korur</p>
                </div>
              </div>
            )}
            {freezeUsed && (
              <div className="nb-card p-4 flex items-center gap-3 bg-sky-50">
                <div className="w-12 h-12 rounded-2xl bg-sky-100 border-2 border-slate-900 flex items-center justify-center">
                  <Snowflake size={22} className="text-sky-600" />
                </div>
                <div className="text-left flex-1">
                  <p className="text-[10px] uppercase tracking-widest font-black text-sky-600">Korundu</p>
                  <p className="font-heading font-black text-lg leading-tight">Streak Freeze kullanıldı</p>
                  <p className="text-xs font-medium text-slate-500">Serin kırılmadan devam ediyor</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="max-w-md mx-auto w-full px-5 pb-8">
        <NbButton variant="primary" className="w-full text-lg" onClick={() => nav("/learn")} data-testid="back-to-learn">
          Yola devam
        </NbButton>
      </div>
    </div>
  );
}
