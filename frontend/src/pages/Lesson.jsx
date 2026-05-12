import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../lib/api";
import { useAuth } from "../context/AuthContext";
import { NbButton } from "../components/AppShell";
import { X, Heart, Check, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { speakDe, ttsSupported } from "../lib/tts";

// 🔊 inline speak control. Renders as a non-button element (span) to avoid
// nesting <button> inside <button>, which is invalid HTML and breaks event flow
// (notably caused Match feedback bar to never appear). Click is consumed via
// stopPropagation so it does not trigger parent tile selection.
function SpeakBtn({ text, size = 16, className = "" }) {
  if (!ttsSupported() || !text) return null;
  const handle = (e) => {
    e.stopPropagation();
    e.preventDefault();
    speakDe(text);
  };
  return (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Sesli oku: ${text}`}
      data-testid={`speak-${text}`}
      onClick={handle}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handle(e);
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={`inline-flex items-center justify-center p-1.5 rounded-lg border-2 border-slate-900 bg-white text-slate-700 hover:bg-amber-100 active:translate-y-[1px] shrink-0 cursor-pointer select-none ${className}`}
    >
      <Volume2 size={size} />
    </span>
  );
}

function ProgressBar({ value }) {
  return (
    <div className="h-3 flex-1 bg-slate-200 rounded-full overflow-hidden border-2 border-slate-900">
      <div
        className="h-full bg-emerald-500 transition-all"
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

// --- Exercises ---
function MultipleChoice({ ex, onAnswer }) {
  const [sel, setSel] = useState(null);
  const submit = () => { if (sel != null) onAnswer(sel === ex.correct, sel); };
  return (
    <div className="space-y-5" data-testid="exercise-mc">
      <h2 className="font-heading text-2xl font-black tracking-tight">{ex.prompt_tr}</h2>
      <div className="grid grid-cols-1 gap-3">
        {ex.options.map((o) => (
          <button
            key={o}
            data-testid={`mc-option-${o}`}
            className={`nb-tile px-4 py-4 text-left text-lg flex items-center justify-between gap-3 ${sel === o ? "selected" : ""}`}
            onClick={() => setSel(o)}
          >
            <span className="flex-1">{o}</span>
            <SpeakBtn text={o} />
          </button>
        ))}
      </div>
      <NbButton variant="primary" disabled={sel == null} onClick={submit} className="w-full text-lg" data-testid="check-btn">
        Kontrol Et
      </NbButton>
    </div>
  );
}

function Translate({ ex, onAnswer }) {
  return <MultipleChoice ex={ex} onAnswer={onAnswer} />;
}

function Match({ ex, onAnswer }) {
  const left = useMemo(() => ex.pairs.map((p) => p[0]).sort(() => Math.random() - 0.5), [ex]);
  const right = useMemo(() => ex.pairs.map((p) => p[1]).sort(() => Math.random() - 0.5), [ex]);
  const [selL, setSelL] = useState(null);
  const [selR, setSelR] = useState(null);
  const [matched, setMatched] = useState({});
  const [wrongFlash, setWrongFlash] = useState(false);

  useEffect(() => {
    if (selL && selR) {
      const isPair = ex.pairs.some(([a, b]) => a === selL && b === selR);
      if (isPair) {
        setMatched((m) => ({ ...m, [selL]: selR }));
        setSelL(null); setSelR(null);
      } else {
        setWrongFlash(true);
        setTimeout(() => { setWrongFlash(false); setSelL(null); setSelR(null); }, 400);
      }
    }
  }, [selL, selR, ex]);

  useEffect(() => {
    if (Object.keys(matched).length === ex.pairs.length) {
      setTimeout(() => onAnswer(true), 300);
    }
  }, [matched, ex, onAnswer]);

  return (
    <div className="space-y-5" data-testid="exercise-match">
      <h2 className="font-heading text-2xl font-black tracking-tight">Eşleştir</h2>
      <div className={`grid grid-cols-2 gap-3 ${wrongFlash ? "animate-shake" : ""}`}>
        <div className="space-y-2">
          {left.map((w) => (
            <button
              key={w}
              data-testid={`match-l-${w}`}
              disabled={!!matched[w]}
              onClick={() => setSelL(w)}
              className={`nb-tile w-full px-3 py-3 flex items-center justify-between gap-2 ${selL === w ? "selected" : ""} ${matched[w] ? "disabled-tile" : ""}`}
            >
              <span className="flex-1 text-left">{w}</span>
              {!matched[w] && <SpeakBtn text={w} size={14} />}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {right.map((w) => {
            const used = Object.values(matched).includes(w);
            return (
              <button
                key={w}
                data-testid={`match-r-${w}`}
                disabled={used}
                onClick={() => setSelR(w)}
                className={`nb-tile w-full px-3 py-3 ${selR === w ? "selected" : ""} ${used ? "disabled-tile" : ""}`}
              >
                {w}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SentenceBuilder({ ex, onAnswer }) {
  const shuffled = useMemo(() => ex.words.map((w, i) => ({ w, i })).sort(() => Math.random() - 0.5), [ex]);
  const [picked, setPicked] = useState([]);
  const remaining = shuffled.filter((s) => !picked.find((p) => p.i === s.i));

  const submit = () => {
    const got = picked.map((p) => p.w);
    const ok = JSON.stringify(got) === JSON.stringify(ex.correct);
    onAnswer(ok, got.join(" "));
  };

  return (
    <div className="space-y-5" data-testid="exercise-builder">
      <h2 className="font-heading text-2xl font-black tracking-tight">{ex.prompt_tr}</h2>
      <div className="min-h-[80px] nb-card p-3 flex flex-wrap gap-2 items-center" data-testid="builder-area">
        {picked.map((p, idx) => (
          <button
            key={idx}
            onClick={() => setPicked(picked.filter((_, i) => i !== idx))}
            className="nb-tile selected px-3 py-2"
          >
            {p.w}
          </button>
        ))}
        {picked.length === 0 && <span className="text-slate-400 text-sm">Kelimeleri buraya seç</span>}
        {picked.length > 0 && (
          <SpeakBtn text={picked.map((p) => p.w).join(" ")} size={16} className="ml-auto" />
        )}
      </div>
      <div className="flex flex-wrap gap-2 min-h-[60px]">
        {remaining.map((s) => (
          <div key={s.i} className="inline-flex items-center gap-1">
            <button
              data-testid={`builder-word-${s.w}`}
              className="nb-tile px-3 py-2"
              onClick={() => setPicked([...picked, s])}
            >
              {s.w}
            </button>
            <SpeakBtn text={s.w} size={12} />
          </div>
        ))}
      </div>
      <NbButton variant="primary" disabled={picked.length === 0} onClick={submit} className="w-full text-lg" data-testid="check-btn">
        Kontrol Et
      </NbButton>
    </div>
  );
}

function FeedbackBar({ correct, onContinue, expected }) {
  return (
    <div className={`fixed bottom-0 left-0 right-0 border-t-2 border-slate-900 ${correct ? "bg-emerald-100" : "bg-rose-100"} animate-fade-up`} data-testid="feedback-bar">
      <div className="max-w-md mx-auto p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className={`w-9 h-9 rounded-full border-2 border-slate-900 flex items-center justify-center ${correct ? "bg-emerald-500 text-white" : "bg-rose-500 text-white"}`}>
            {correct ? <Check size={20} /> : <X size={20} />}
          </div>
          <div className="flex-1">
            <p className="font-heading font-black text-lg">{correct ? "Harika!" : "Tekrar dene!"}</p>
            {!correct && expected && <p className="text-xs font-bold text-slate-600">Doğru cevap: {expected}</p>}
          </div>
          {expected && <SpeakBtn text={expected} size={18} />}
        </div>
        <NbButton variant={correct ? "success" : "primary"} className="w-full text-lg" onClick={onContinue} data-testid="continue-btn">
          Devam
        </NbButton>
      </div>
    </div>
  );
}

export default function Lesson() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, setUser } = useAuth();
  const [lesson, setLesson] = useState(null);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState(null); // {correct, expected}
  const [hearts, setHearts] = useState(5);
  const isPremium = !!user?.is_premium;

  useEffect(() => {
    api.get(`/lesson/${id}`).then(({ data }) => setLesson(data)).catch(() => nav("/learn"));
  }, [id, nav]);

  if (!lesson) return <div className="p-8 text-center text-slate-500">Yükleniyor...</div>;

  const ex = lesson.exercises[idx];
  const total = lesson.exercises.length;
  const progress = (idx / total) * 100;

  const expectedOf = (e) => {
    if (e.type === "match") return null;
    if (e.type === "sentence_builder") return e.correct.join(" ");
    return e.correct;
  };

  const handleAnswer = (ok) => {
    setFeedback({ correct: ok, expected: ok ? null : expectedOf(ex) });
    if (ok) setCorrect((c) => c + 1);
    else if (!isPremium) setHearts((h) => Math.max(0, h - 1));
  };

  const next = async () => {
    const isLast = idx + 1 >= total;
    setFeedback(null);
    if (isLast) {
      // 'correct' already reflects the latest answer (state updated in handleAnswer)
      try {
        const { data } = await api.post("/lesson/complete", {
          lesson_id: id,
          correct_count: correct,
          total,
        });
        try {
          const me = await api.get("/auth/me");
          setUser(me.data);
        } catch {}
        nav(`/lesson/${id}/done`, {
          state: {
            earned: data.earned_xp,
            streak: data.streak,
            new_badges: data.new_badges || [],
            freeze_used: !!data.freeze_used,
            freeze_rewarded: !!data.freeze_rewarded,
            perfect: !!data.perfect,
          },
        });
      } catch (e) {
        console.error("complete error", e?.response?.data || e?.message);
        const detail = e?.response?.data?.detail;
        toast.error(typeof detail === "string" ? detail : "Kayıt başarısız, tekrar dene");
      }
      return;
    }
    setIdx((i) => i + 1);
  };

  const renderEx = () => {
    if (feedback) return null;
    switch (ex.type) {
      case "multiple_choice": return <MultipleChoice ex={ex} onAnswer={handleAnswer} />;
      case "translate": return <Translate ex={ex} onAnswer={handleAnswer} />;
      case "match": return <Match ex={ex} onAnswer={handleAnswer} />;
      case "sentence_builder": return <SentenceBuilder ex={ex} onAnswer={handleAnswer} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="lesson-page">
      <header className="sticky top-0 z-30 bg-[#FDFBF7]/95 backdrop-blur-md border-b-2 border-slate-900">
        <div className="max-w-md mx-auto flex items-center gap-3 px-4 py-3">
          <button onClick={() => nav("/learn")} className="text-slate-600" data-testid="lesson-close">
            <X size={26} />
          </button>
          <ProgressBar value={progress} />
          <span className="flex items-center gap-1 text-rose-500 font-bold" data-testid="lesson-hearts">
            <Heart size={18} className="fill-rose-500" /> {isPremium ? "∞" : hearts}
          </span>
        </div>
      </header>
      <main className="max-w-md mx-auto px-5 pt-8 pb-40 animate-fade-up" key={idx}>
        {renderEx()}
      </main>
      {feedback && <FeedbackBar correct={feedback.correct} expected={feedback.expected} onContinue={next} />}
    </div>
  );
}
