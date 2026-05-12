import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";
import { Shell } from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { Hand, Palette, Users, Utensils, Sun, Star, Lock, Check, Cloud, Clock, Heart, Car, ShoppingBag, Music, BookOpen } from "lucide-react";

const ICONS = {
  hand: Hand, palette: Palette, users: Users, utensils: Utensils, sun: Sun,
  cloud: Cloud, clock: Clock, heart: Heart, car: Car, shopping: ShoppingBag,
  music: Music, book: BookOpen, star: Star,
};

function SkillNode({ lesson, status, idx }) {
  const off = [0, 36, 56, 36, 0, -36, -56, -36][idx % 8];
  const Icon = status === "completed" ? Check : status === "locked" ? Lock : Star;
  return (
    <div className="flex flex-col items-center" style={{ marginLeft: off }}>
      <Link
        to={status === "locked" ? "#" : `/lesson/${lesson.id}`}
        className={`skill-node ${status}`}
        data-testid={`skill-node-${lesson.id}`}
        onClick={(e) => { if (status === "locked") e.preventDefault(); }}
        aria-disabled={status === "locked"}
      >
        <Icon size={28} strokeWidth={3} />
      </Link>
      <span className="mt-2 text-xs font-bold text-slate-600 max-w-[140px] text-center">{lesson.title}</span>
    </div>
  );
}

function Unit({ unit, completed, currentLessonId, isLocked, prevTitle }) {
  const Ico = ICONS[unit.icon] || Star;
  const isPrimary = unit.color === "primary";
  const style = isLocked
    ? { backgroundColor: "#94A3B8", color: "#FFFFFF" }
    : isPrimary
    ? { backgroundColor: "#DD5746", color: "#FFFFFF" }
    : { backgroundColor: "#F4CE14", color: "#0F172A" };
  const lessonsCount = unit.lessons.length;
  const doneCount = unit.lessons.filter((l) => completed.includes(l.id)).length;
  return (
    <section className={`mt-8 ${isLocked ? "opacity-90" : ""}`} data-testid={`unit-${unit.id}`}>
      <div className="nb-card p-4 flex items-center gap-3 mb-6 relative" style={style}>
        <div className="w-12 h-12 bg-white text-slate-900 border-2 border-slate-900 rounded-xl flex items-center justify-center shrink-0">
          {isLocked ? <Lock size={22} strokeWidth={2.5} /> : <Ico size={24} strokeWidth={2.5} />}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <p className="text-xs font-bold tracking-widest uppercase opacity-80">Ünite</p>
            {unit.level && (
              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-md bg-white/30 border border-white/50" data-testid={`unit-level-${unit.id}`}>
                {unit.level}
              </span>
            )}
          </div>
          <h3 className="font-heading text-xl font-black tracking-tight">{unit.title}</h3>
          <p className="text-[11px] font-bold opacity-80 mt-0.5">{doneCount}/{lessonsCount} ders</p>
        </div>
      </div>
      {isLocked ? (
        <div className="nb-card p-5 mt-2 flex items-center gap-3 bg-slate-50" data-testid={`unit-locked-${unit.id}`}>
          <div className="w-10 h-10 rounded-xl bg-slate-200 border-2 border-slate-900 flex items-center justify-center shrink-0">
            <Lock size={18} className="text-slate-700" />
          </div>
          <div>
            <p className="font-heading font-black text-base leading-tight">Bu ünite kilitli</p>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Önce <span className="font-black text-slate-700">{prevTitle}</span> ünitesini bitir.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-7">
          {unit.lessons.map((l, idx) => {
            const status = completed.includes(l.id)
              ? "completed"
              : l.id === currentLessonId
              ? "current"
              : "next";
            return <SkillNode key={l.id} lesson={l} status={status} idx={idx} total={unit.lessons.length} />;
          })}
        </div>
      )}
    </section>
  );
}

export default function Learn() {
  const { user } = useAuth();
  const [course, setCourse] = useState(null);

  useEffect(() => {
    api.get("/course").then(({ data }) => setCourse(data));
  }, []);

  if (!course) return <Shell><div className="text-center py-20 text-slate-500">Yükleniyor...</div></Shell>;

  const completed = user?.completed_lessons || [];
  const isPremium = !!user?.is_premium;

  // Determine unit lock status: a unit is locked if the previous unit is not 100% complete.
  // Premium users have everything unlocked.
  const unitsWithLock = course.units.map((u, i) => {
    if (i === 0 || isPremium) return { ...u, _locked: false, _prevTitle: null };
    const prev = course.units[i - 1];
    const allPrevDone = prev.lessons.length > 0 && prev.lessons.every((l) => completed.includes(l.id));
    return { ...u, _locked: !allPrevDone, _prevTitle: prev.title };
  });

  // current lesson = first not-completed lesson within an UNLOCKED unit
  let currentLessonId = null;
  outer: for (const u of unitsWithLock) {
    if (u._locked) continue;
    for (const l of u.lessons) {
      if (!completed.includes(l.id)) { currentLessonId = l.id; break outer; }
    }
  }

  return (
    <Shell>
      <div className="mb-2" data-testid="learn-page">
        <p className="text-xs font-bold tracking-widest uppercase text-slate-500">Selam, {user?.name}</p>
        <h2 className="font-heading text-3xl font-black tracking-tighter">{course.title}</h2>
        <p className="text-sm text-slate-600 font-medium">{course.description}</p>
      </div>
      {unitsWithLock.map((u) => (
        <Unit
          key={u.id}
          unit={u}
          completed={completed}
          currentLessonId={currentLessonId}
          isLocked={u._locked}
          prevTitle={u._prevTitle}
        />
      ))}
    </Shell>
  );
}
