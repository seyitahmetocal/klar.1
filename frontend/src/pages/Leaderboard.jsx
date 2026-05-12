import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "../components/AppShell";
import api from "../lib/api";
import { Trophy, Flame, Crown } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import PremiumFrame, { AvatarContent } from "../components/PremiumFrame";

export default function Leaderboard() {
  const { user } = useAuth();
  const [list, setList] = useState([]);

  useEffect(() => {
    api.get("/leaderboard").then(({ data }) => setList(data));
  }, []);

  return (
    <Shell>
      <div data-testid="leaderboard-page">
        <h2 className="font-heading text-3xl font-black tracking-tighter mb-1">Liderlik Tablosu</h2>
        <p className="text-sm text-slate-600 font-medium mb-6">XP'sine göre dünyaya meydan oku.</p>

        <div className="nb-card p-1 overflow-hidden">
          {list.length === 0 && (
            <div className="p-6 text-center text-slate-500 text-sm">Henüz kimse yok.</div>
          )}
          {list.map((u, i) => {
            const isMe = u.id === user?.id;
            const medal = i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : null;
            const Wrap = isMe ? "div" : Link;
            const wrapProps = isMe ? {} : { to: `/u/${u.id}` };
            return (
              <Wrap
                key={u.id}
                data-testid={`leaderboard-row-${u.id}`}
                className={`flex items-center gap-3 px-3 py-3 ${i < list.length - 1 ? "border-b-2 border-slate-200" : ""} ${isMe ? "bg-[#F4CE14]/30" : "hover:bg-amber-50 cursor-pointer"}`}
                {...wrapProps}
              >
                <div className={`w-9 h-9 rounded-full border-2 border-slate-900 flex items-center justify-center font-heading font-black shrink-0 ${i < 3 ? "bg-[#DD5746] text-white" : "bg-white text-slate-900"}`}>
                  {medal || i + 1}
                </div>
                <PremiumFrame isPremium={u.is_premium} sizeCls="w-10 h-10" crownSize={10}>
                  <AvatarContent user={u} emojiSize="text-lg" />
                </PremiumFrame>
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate flex items-center gap-1">
                    {u.name}
                    {u.is_premium && <Crown size={12} className="text-amber-500 shrink-0" />}
                    {isMe && <span className="text-xs text-[#DD5746]">(sen)</span>}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Flame size={12} className="text-orange-500" /> {u.streak || 0} gün
                  </p>
                </div>
                <div className="font-heading font-black text-lg flex items-center gap-1 text-amber-600 shrink-0">
                  <Trophy size={16} /> {u.xp}
                </div>
              </Wrap>
            );
          })}
        </div>
      </div>
    </Shell>
  );
}
