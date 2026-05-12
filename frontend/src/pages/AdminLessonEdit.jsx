import { useEffect, useState, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api, { formatApiError } from "../lib/api";
import { NbButton } from "../components/AppShell";
import { ArrowLeft, Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

const EX_TYPES = ["multiple_choice", "translate", "match", "sentence_builder"];
const EX_LABELS = {
  multiple_choice: "Çoktan Seçmeli",
  translate: "Çeviri",
  match: "Eşleştirme",
  sentence_builder: "Cümle Kurma",
};

// Editor uses RAW text local state for fields that involve split/filter on every keystroke.
// This was eating spaces / newlines while typing.
function ExerciseEditor({ ex, onChange, onDelete, idx }) {
  const set = (patch) => onChange({ ...ex, ...patch });
  const initIdx = useRef(idx);

  // Raw text state mirrors arrays — re-sync only when the underlying exercise
  // is replaced (e.g. type change), not on every parent re-render.
  const [optionsRaw, setOptionsRaw] = useState(() => (ex.options || []).join("\n"));
  const [pairsRaw, setPairsRaw] = useState(() =>
    (ex.pairs || []).map((p) => p.join(" | ")).join("\n")
  );
  const [wordsRaw, setWordsRaw] = useState(() => (ex.words || []).join(" "));
  const [correctRaw, setCorrectRaw] = useState(() =>
    Array.isArray(ex.correct) ? ex.correct.join(" ") : (ex.correct || "")
  );
  const [exType, setExType] = useState(ex.type);

  // When type changes, reset raw fields appropriately
  useEffect(() => {
    if (ex.type !== exType) {
      setExType(ex.type);
      setOptionsRaw((ex.options || []).join("\n"));
      setPairsRaw((ex.pairs || []).map((p) => p.join(" | ")).join("\n"));
      setWordsRaw((ex.words || []).join(" "));
      setCorrectRaw(Array.isArray(ex.correct) ? ex.correct.join(" ") : (ex.correct || ""));
    }
  }, [ex.type, ex.options, ex.pairs, ex.words, ex.correct, exType]);

  const onTypeChange = (newType) => {
    // Reset payload when type changes
    const base = { type: newType, prompt_tr: ex.prompt_tr || "" };
    if (newType === "multiple_choice" || newType === "translate") {
      onChange({ ...base, options: [], correct: "" });
      setOptionsRaw("");
      setCorrectRaw("");
    } else if (newType === "match") {
      onChange({ ...base, pairs: [] });
      setPairsRaw("");
    } else if (newType === "sentence_builder") {
      onChange({ ...base, words: [], correct: [] });
      setWordsRaw("");
      setCorrectRaw("");
    }
  };

  const onOptionsChange = (raw) => {
    setOptionsRaw(raw);
    const arr = raw.split("\n").map((s) => s.trim()).filter(Boolean);
    set({ options: arr });
  };

  const onPairsChange = (raw) => {
    setPairsRaw(raw);
    const pairs = raw
      .split("\n")
      .map((line) => line.split("|").map((s) => s.trim()))
      .filter((p) => p.length === 2 && p[0] && p[1]);
    set({ pairs });
  };

  const onWordsChange = (raw) => {
    setWordsRaw(raw);
    const arr = raw.split(/\s+/).filter(Boolean);
    set({ words: arr });
  };

  const onSentenceCorrectChange = (raw) => {
    setCorrectRaw(raw);
    const arr = raw.split(/\s+/).filter(Boolean);
    set({ correct: arr });
  };

  return (
    <div className="nb-card p-3 space-y-2 bg-slate-50" data-testid={`ex-editor-${idx}`}>
      <div className="flex justify-between items-center">
        <span className="text-xs font-bold tracking-widest uppercase text-slate-500">Egzersiz {initIdx.current + 1}</span>
        <button onClick={onDelete} className="text-rose-500" aria-label="del-ex"><Trash2 size={16} /></button>
      </div>
      <select
        className="nb-input"
        value={ex.type}
        onChange={(e) => onTypeChange(e.target.value)}
        data-testid={`ex-type-${idx}`}
      >
        {EX_TYPES.map((t) => <option key={t} value={t}>{EX_LABELS[t]}</option>)}
      </select>

      {(ex.type === "multiple_choice" || ex.type === "translate") && (
        <>
          <input
            className="nb-input"
            placeholder="Türkçe soru"
            value={ex.prompt_tr || ""}
            onChange={(e) => set({ prompt_tr: e.target.value })}
            data-testid={`ex-prompt-${idx}`}
          />
          <textarea
            className="nb-input min-h-[60px]"
            placeholder="Seçenekler (her satıra bir tane, 4 adet)"
            value={optionsRaw}
            onChange={(e) => onOptionsChange(e.target.value)}
            data-testid={`ex-options-${idx}`}
          />
          <input
            className="nb-input"
            placeholder="Doğru cevap"
            value={ex.correct || ""}
            onChange={(e) => set({ correct: e.target.value })}
            data-testid={`ex-correct-${idx}`}
          />
        </>
      )}

      {ex.type === "match" && (
        <textarea
          className="nb-input min-h-[100px] font-mono text-xs"
          placeholder="Çiftler: 'Almanca | Türkçe' her satırda bir"
          value={pairsRaw}
          onChange={(e) => onPairsChange(e.target.value)}
          data-testid={`ex-pairs-${idx}`}
        />
      )}

      {ex.type === "sentence_builder" && (
        <>
          <input
            className="nb-input"
            placeholder="Türkçe soru"
            value={ex.prompt_tr || ""}
            onChange={(e) => set({ prompt_tr: e.target.value })}
            data-testid={`ex-prompt-${idx}`}
          />
          <input
            className="nb-input"
            placeholder="Tüm kelimeler (boşlukla ayır, çeldiriciler dahil)"
            value={wordsRaw}
            onChange={(e) => onWordsChange(e.target.value)}
            data-testid={`ex-words-${idx}`}
          />
          <input
            className="nb-input"
            placeholder="Doğru sıra (boşlukla ayır)"
            value={correctRaw}
            onChange={(e) => onSentenceCorrectChange(e.target.value)}
            data-testid={`ex-sentence-correct-${idx}`}
          />
        </>
      )}
    </div>
  );
}

export default function AdminLessonEdit() {
  const { id } = useParams();
  const nav = useNavigate();
  const [lesson, setLesson] = useState(null);

  useEffect(() => {
    api.get(`/admin/lessons/${id}`).then(({ data }) => setLesson(data)).catch((e) => {
      toast.error(formatApiError(e.response?.data?.detail) || "Yüklenemedi");
      nav("/admin");
    });
  }, [id, nav]);

  const updateEx = (idx, newEx) => {
    setLesson({ ...lesson, exercises: lesson.exercises.map((e, i) => (i === idx ? newEx : e)) });
  };
  const addEx = () => setLesson({ ...lesson, exercises: [...lesson.exercises, { type: "multiple_choice", prompt_tr: "", options: [], correct: "" }] });
  const delEx = (idx) => setLesson({ ...lesson, exercises: lesson.exercises.filter((_, i) => i !== idx) });

  const save = async () => {
    try {
      await api.put(`/admin/lessons/${id}`, { title: lesson.title, xp: lesson.xp, exercises: lesson.exercises });
      toast.success("Kaydedildi");
    } catch (e) { toast.error(formatApiError(e.response?.data?.detail)); }
  };

  if (!lesson) return <div className="p-8 text-center text-slate-500">Yükleniyor...</div>;

  return (
    <div className="min-h-screen bg-[#FDFBF7]" data-testid="admin-lesson-edit">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b-2 border-slate-900">
        <div className="max-w-md mx-auto flex items-center justify-between px-4 py-3">
          <Link to="/admin" className="flex items-center gap-1 text-sm font-bold"><ArrowLeft size={18} /> Geri</Link>
          <span className="font-heading text-lg font-black">Ders Düzenle</span>
          <button onClick={save} className="text-sm font-bold flex items-center gap-1" data-testid="save-lesson-edit"><Save size={16} /> Kaydet</button>
        </div>
      </header>
      <main className="max-w-md mx-auto px-4 py-6 space-y-4">
        <div className="nb-card p-4 space-y-2">
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">Ders Adı</label>
          <input className="nb-input" value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} data-testid="lesson-title-edit" />
          <label className="text-xs font-bold tracking-widest uppercase text-slate-500">XP</label>
          <input className="nb-input" type="number" value={lesson.xp} onChange={(e) => setLesson({ ...lesson, xp: parseInt(e.target.value) || 0 })} />
        </div>

        {lesson.exercises.map((ex, i) => (
          <ExerciseEditor key={i} ex={ex} idx={i} onChange={(ne) => updateEx(i, ne)} onDelete={() => delEx(i)} />
        ))}

        <NbButton variant="secondary" onClick={addEx} className="w-full" data-testid="add-exercise-btn">
          <Plus size={16} className="inline mr-1" /> Yeni Egzersiz
        </NbButton>
        <NbButton variant="primary" onClick={save} className="w-full text-lg" data-testid="save-bottom">
          <Save size={16} className="inline mr-1" /> Kaydet
        </NbButton>
      </main>
    </div>
  );
}
