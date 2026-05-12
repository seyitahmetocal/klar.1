import { useEffect, useRef, useState } from "react";
import { Shell, NbButton } from "../components/AppShell";
import api from "../lib/api";
import { Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

const WELCOME = { role: "assistant", text: "Hallo! 👋 Ben senin Almanca eğitmeninim. Bana ne sormak istersen sor — kelimeler, cümleler, gramer... Hadi başlayalım. Wie geht's? (Nasılsın?)" };

export default function Tutor() {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scroller = useRef(null);

  useEffect(() => {
    api.get("/tutor/history").then(({ data }) => {
      if (data.length === 0) {
        setMessages([WELCOME]);
      } else {
        setMessages(data);
      }
    });
  }, []);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 99999, behavior: "smooth" });
  }, [messages, busy]);

  const send = async () => {
    if (!text.trim() || busy) return;
    const userMsg = text.trim();
    setMessages((m) => [...m, { role: "user", text: userMsg }]);
    setText("");
    setBusy(true);
    try {
      const { data } = await api.post("/tutor/chat", { message: userMsg });
      setMessages((m) => [...m, { role: "assistant", text: data.reply }]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", text: "Hata oluştu, tekrar dener misin?" }]);
    } finally {
      setBusy(false);
    }
  };

  const clearChat = async () => {
    try {
      await api.delete("/tutor/history");
      setMessages([WELCOME]);
      setConfirmClear(false);
      toast.success("Sohbet temizlendi");
    } catch {
      toast.error("Temizlenemedi, tekrar dene");
    }
  };

  const quick = ["Bana 5 yeni kelime öğret", "Wie geht es dir? Ne demek?", "Bir cümle düzelt"];

  return (
    <Shell>
      <div data-testid="tutor-page" className="flex flex-col h-[calc(100vh-180px)]">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-heading text-3xl font-black tracking-tighter flex items-center gap-2">
              AI Eğitmen <Sparkles size={22} className="text-[#DD5746]" />
            </h2>
            <p className="text-sm text-slate-600 font-medium">Claude ile Almanca pratik yap.</p>
          </div>
          {messages.length > 1 && (
            <button
              onClick={() => setConfirmClear(true)}
              data-testid="tutor-clear-btn"
              aria-label="Sohbeti temizle"
              className="nb-tile px-3 py-2 text-xs flex items-center gap-1 text-rose-600 shrink-0"
            >
              <Trash2 size={14} /> Temizle
            </button>
          )}
        </div>

        <div ref={scroller} className="flex-1 overflow-y-auto space-y-3 pr-1" data-testid="chat-scroll">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`max-w-[85%] p-3 border-2 border-slate-900 ${
                m.role === "user"
                  ? "bg-[#DD5746] text-white rounded-3xl rounded-br-md ml-auto"
                  : "bg-white text-slate-900 rounded-3xl rounded-bl-md"
              }`}
              data-testid={`chat-msg-${m.role}-${i}`}
            >
              <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{m.text}</p>
            </div>
          ))}
          {busy && (
            <div className="bg-white text-slate-900 rounded-3xl rounded-bl-md border-2 border-slate-900 p-3 max-w-[60%]">
              <span className="inline-flex gap-1">
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "120ms" }} />
                <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "240ms" }} />
              </span>
            </div>
          )}
        </div>

        {messages.length <= 1 && (
          <div className="flex gap-2 overflow-x-auto py-2 -mx-1 px-1">
            {quick.map((q) => (
              <button
                key={q}
                onClick={() => setText(q)}
                data-testid={`quick-${q}`}
                className="nb-tile shrink-0 px-3 py-2 text-xs"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2 mt-3">
          <input
            data-testid="tutor-input"
            className="nb-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="Eğitmene yaz..."
          />
          <NbButton variant="primary" onClick={send} disabled={busy || !text.trim()} data-testid="tutor-send">
            <Send size={18} />
          </NbButton>
        </div>

        {confirmClear && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-900/50" data-testid="confirm-clear-modal">
            <div className="nb-card p-5 w-full max-w-sm animate-fade-up">
              <p className="font-heading font-black text-lg mb-4">Tüm sohbet geçmişi silinecek. Emin misin?</p>
              <div className="flex gap-2">
                <NbButton variant="white" onClick={() => setConfirmClear(false)} className="flex-1" data-testid="cancel-clear">İptal</NbButton>
                <NbButton variant="primary" onClick={clearChat} className="flex-1" data-testid="confirm-clear">Sil</NbButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
