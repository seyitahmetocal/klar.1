import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api from "../lib/api";
import { NbButton } from "../components/AppShell";
import { ArrowLeft, Check, X } from "lucide-react";

// Lightweight admin-only preview that uses /api/admin/lessons/:id
function MultipleChoice({ ex, onAnswer }) {
  const [sel, setSel] = useState(null);
  return (
    <div className="space-y-5">
      <h2 className="font-heading text-2xl font-black tracking-tight">{ex.prompt_tr}</h2>
      <div className="grid gap-3">
        {ex.options.map((o) => (
          <button key={o} className={`nb-tile px-4 py-4 text-left text-lg ${sel === o ? "selected" : ""}`} onClick={() => setSel(o)}>{o}</button>
        ))}
      </div>
      <NbButton variant="primary" disabled={sel == null} onClick={() => onAnswer(sel === ex.correct, ex.correct)} className="w-full text-lg">Kontrol Et</NbButton>
    </div>
  );
}

function Match({ ex, onAnswer }) {
  const left = useMemo(() => ex.pairs.map((p) => p[0]).sort(() => Math.random() - 0.5), [ex]);
  const right = useMemo(() => ex.pairs.map((p) => p[1]).sort(() => Math.random() - 0.5), [ex]);
  const [selL, setSelL] = useState(null);
  const [selR, setSelR] = useState(null);
  const [matched, setMatched] = useState({});

  useEffect(() => {
    if (selL && selR) {
      const ok = ex.pairs.some(([a, b]) => a === selL && b === selR);
      if (ok) { setMatched((m) => ({ ...m, [selL]: selR })); setSelL(null); setSelR(null); }
      else { setTimeout(() => { setSelL(null); setSelR(null); }, 300); }
    }
  }, [selL, selR, ex]);

  useEffect(() => {
    if (Object.keys(matched).length === ex.pairs.length) setTimeout(() => onAnswer(true), 250);
  }, [matched, ex, onAnswer]);

  return (
    <div className="space-y-5">
      <h2 className="font-heading text-2xl font-black">Eşleştir</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {left.map((w) => (
            <button key={w} disabled={!!matched[w]} onClick={() => setSelL(w)} className={`nb-tile w-full px-3 py-3 ${selL === w ? "selected" : ""} ${matched[w] ? "disabled-tile" : ""}`}>{w}</button>
          ))}
        </div>
        <div className="space-y-2">
          {right.map((w) => {
            const used = Object.values(matched).includes(w);
            return <button key={w} disabled={used} onClick={() => setSelR(w)} className={`nb-tile w-full px-3 py-3 ${selR === w ? "selected" : ""} ${used ? "disabled-tile" : ""}`}>{w}</button>;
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
  return (
    <div className="space-y-5">
      <h2 className="font-heading text-2xl font-black">{ex.prompt_tr}</h2>
      <div className="min-h-[80px] nb-card p-3 flex flex-wrap gap-2">
        {picked.map((p, idx) => (
          <button key={idx} onClick={() => setPicked(picked.filter((_, i) => i !== idx))} className="nb-tile selected px-3 py-2">{p.w}</button>
        ))}
        {picked.length === 0 && <span className="text-slate-400 text-sm">Kelimeleri buraya seç</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        {remaining.map((s) => <button key={s.i} className="nb-tile px-3 py-2" onClick={() => setPicked([...picked, s])}>{s.w}</button>)}
      </div>
      <NbButton variant="primary" disabled={picked.length === 0} onClick={() => {
        const got = picked.map((p) => p.w).join(" ");
        const exp = ex.correct.join(" ");
        onAnswer(got === exp, exp);
      }} className="w-full text-lg">Kontrol Et</NbButton>
    </div>
  );
}

export default function AdminPreview() {
  const { id } = useParams();
  const nav = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [idx, setIdx] = useState(0);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    api.get(`/admin/lessons/${id}`).then(({ data }) => setLesson(data)).catch(() => nav("/admin"));
  }, [id, nav]);

  if (!lesson) return <div className="p-8 text-center text-slate-500">Yükleniyor...</div>;
  if (!lesson.exercises.length) {
    return (
      <div className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-8">
        <div className="nb-card p-6 max-w-sm text-center">
          <p className="font-heading text-lg font-black mb-2">Önizleme yok</p>
          <p className="text-sm text-slate-500 mb-3">Bu derste henüz egzersiz yok.</p>
          <Link to={`/admin/lesson/${id}`}><NbButton variant="primary">Düzenle</NbButton></Link>
        </div>
      </div>
    );
  }

  const ex = lesson.exercises[idx];
  const total = lesson.exercises.length;
  const renderEx = () => {
    if (feedback) return null;
    switch (ex.type) {
      case "multiple_choice":
      case "translate": return <MultipleChoice ex={ex} onAnswer={(ok, corr) => setFeedback({ correct: ok, expected: ok ? null : corr })} />;
      case "match": return <Match ex={ex} onAnswer={(ok) => setFeedback({ correct: ok })} />;
      case "sentence_builder": return <SentenceBuilder ex={ex} onAnswer={(ok, corr) => setFeedback({ correct: ok, expected: ok ? null : corr })} />;
      default: return <p>Bilinmeyen tip: {ex.type}</p>;
    }
  };

  const next = () => {
    setFeedback(null);
    if (idx + 1 >= total) { nav("/admin"); return; }
    setIdx(idx + 1);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="admin-preview-page">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b-2 border-slate-900">
        <div className="max-w-md mx-auto flex items-center justify-between px-4 py-3">
          <Link to="/admin" className="flex items-center gap-1 text-sm font-bold"><ArrowLeft size={18} /> Çık</Link>
          <span className="font-heading text-sm font-black">Önizleme · {idx + 1}/{total}</span>
          <span className="text-xs">{lesson.title}</span>
        </div>
      </header>
      <main className="max-w-md mx-auto px-5 pt-8 pb-40 animate-fade-up" key={idx}>
        {renderEx()}
      </main>
      {feedback && (
        <div className={`fixed bottom-0 left-0 right-0 border-t-2 border-slate-900 ${feedback.correct ? "bg-emerald-100" : "bg-rose-100"}`}>
          <div className="max-w-md mx-auto p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className={`w-9 h-9 rounded-full border-2 border-slate-900 flex items-center justify-center ${feedback.correct ? "bg-emerald-500" : "bg-rose-500"} text-white`}>
                {feedback.correct ? <Check size={20} /> : <X size={20} />}
              </div>
              <div>
                <p className="font-heading font-black text-lg">{feedback.correct ? "Doğru!" : "Yanlış"}</p>
                {!feedback.correct && feedback.expected && <p className="text-xs font-bold text-slate-600">Beklenen: {feedback.expected}</p>}
              </div>
            </div>
            <NbButton variant={feedback.correct ? "success" : "primary"} className="w-full text-lg" onClick={next}>Devam</NbButton>
          </div>
        </div>
      )}
    </div>
  );
}
