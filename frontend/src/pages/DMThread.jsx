import { useEffect, useRef, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Shell, NbButton } from "../components/AppShell";
import api, { formatApiError } from "../lib/api";
import { ArrowLeft, Send } from "lucide-react";
import { toast } from "sonner";
import PremiumFrame, { AvatarContent } from "../components/PremiumFrame";
import { useAuth } from "../context/AuthContext";

export default function DMThread() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user: me } = useAuth();
  const [other, setOther] = useState(null);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  const load = async () => {
    try {
      const [profileRes, msgRes] = await Promise.all([
        api.get(`/users/${id}/profile`),
        api.get(`/dm/${id}`),
      ]);
      setOther(profileRes.data);
      setMsgs(msgRes.data || []);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
      nav(-1);
    }
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setSending(true);
    try {
      const { data } = await api.post(`/dm/${id}`, { text: t });
      setMsgs((m) => [...m, data]);
      setText("");
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally { setSending(false); }
  };

  if (!other) return <Shell><div className="text-center py-10 text-slate-500">Yükleniyor...</div></Shell>;

  return (
    <Shell withNav={false}>
      <div className="min-h-screen flex flex-col -mt-4 -mx-4" data-testid="dm-thread-page">
        <header className="sticky top-0 z-30 bg-white border-b-2 border-slate-900 px-4 py-3 flex items-center gap-3">
          <button onClick={() => nav(-1)} aria-label="back" className="text-slate-700"><ArrowLeft size={20} /></button>
          <Link to={`/u/${other.id}`} className="flex items-center gap-2 flex-1 min-w-0">
            <PremiumFrame isPremium={other.is_premium} sizeCls="w-9 h-9" crownSize={9}>
              <AvatarContent user={other} emojiSize="text-base" />
            </PremiumFrame>
            <p className="font-heading font-black text-base truncate">{other.name}</p>
          </Link>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 bg-[#FDFBF7]">
          {msgs.length === 0 && (
            <p className="text-center text-sm text-slate-500 py-10">Henüz mesaj yok. İlk mesajı sen at!</p>
          )}
          {msgs.map((m) => {
            const mine = m.from_user_id === me?.id;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`} data-testid={`msg-${m.id}`}>
                <div className={`max-w-[75%] px-3 py-2 rounded-2xl border-2 border-slate-900 text-sm ${mine ? "bg-[#F4CE14]" : "bg-white"}`}>
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <p className="text-[9px] opacity-50 mt-0.5 text-right">{new Date(m.ts).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}</p>
                </div>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>

        <div className="sticky bottom-0 bg-white border-t-2 border-slate-900 px-3 py-2 flex gap-2">
          <input
            className="nb-input flex-1"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder="Mesaj yaz..."
            maxLength={1000}
            data-testid="dm-input"
          />
          <NbButton variant="primary" onClick={send} disabled={sending || !text.trim()} className="px-4" data-testid="dm-send-btn">
            <Send size={18} />
          </NbButton>
        </div>
      </div>
    </Shell>
  );
}
