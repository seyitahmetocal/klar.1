import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shell } from "../components/AppShell";
import api from "../lib/api";
import { Search, Users, MessageCircle, Trophy, Zap, Crown } from "lucide-react";
import PremiumFrame, { AvatarContent } from "../components/PremiumFrame";

function Tab({ active, onClick, icon: Icon, label, testid }) {
  return (
    <button
      onClick={onClick}
      data-testid={testid}
      className={`flex-1 flex flex-col items-center gap-1 py-2.5 border-b-4 text-[10px] font-bold uppercase tracking-widest transition-colors ${
        active ? "border-[#DD5746] text-[#DD5746]" : "border-transparent text-slate-500"
      }`}
    >
      <Icon size={18} />
      {label}
    </button>
  );
}

function UserRow({ u, sub, right, testid }) {
  return (
    <Link
      to={`/u/${u.id}`}
      data-testid={testid}
      className="flex items-center gap-3 px-3 py-2.5 hover:bg-amber-50 border-b border-slate-200"
    >
      <PremiumFrame isPremium={u.is_premium} sizeCls="w-10 h-10" crownSize={10}>
        <AvatarContent user={u} emojiSize="text-lg" />
      </PremiumFrame>
      <div className="flex-1 min-w-0">
        <p className="font-bold truncate flex items-center gap-1">
          {u.name}
          {u.is_premium && <Crown size={11} className="text-amber-500 shrink-0" />}
        </p>
        {sub && <p className="text-xs text-slate-500 truncate">{sub}</p>}
      </div>
      {right}
    </Link>
  );
}

export default function Friends() {
  const [tab, setTab] = useState("friends"); // friends | search | dms
  const [q, setQ] = useState("");
  const [searchRes, setSearchRes] = useState([]);
  const [friends, setFriends] = useState([]);
  const [dms, setDms] = useState([]);

  useEffect(() => {
    if (tab === "friends") api.get("/leaderboard/friends").then(({ data }) => setFriends(data || []));
    if (tab === "dms") api.get("/dm").then(({ data }) => setDms(data || []));
  }, [tab]);

  useEffect(() => {
    if (tab !== "search") return;
    const tid = setTimeout(async () => {
      if (q.trim().length < 2) { setSearchRes([]); return; }
      try {
        const { data } = await api.get(`/users/search?q=${encodeURIComponent(q.trim())}`);
        setSearchRes(data || []);
      } catch { setSearchRes([]); }
    }, 250);
    return () => clearTimeout(tid);
  }, [q, tab]);

  return (
    <Shell>
      <div data-testid="friends-page">
        <h2 className="font-heading text-3xl font-black tracking-tighter mb-1">Arkadaşlar</h2>
        <p className="text-sm text-slate-600 font-medium mb-4">Diğer öğrencilerle yarış, mesajlaş.</p>

        <div className="flex bg-white border-2 border-slate-900 rounded-xl mb-4 overflow-hidden">
          <Tab active={tab === "friends"} onClick={() => setTab("friends")} icon={Trophy} label="Haftalık" testid="friends-tab-weekly" />
          <Tab active={tab === "search"} onClick={() => setTab("search")} icon={Search} label="Ara" testid="friends-tab-search" />
          <Tab active={tab === "dms"} onClick={() => setTab("dms")} icon={MessageCircle} label="Mesajlar" testid="friends-tab-dms" />
        </div>

        {tab === "friends" && (
          <div className="nb-card p-1 overflow-hidden" data-testid="friends-leaderboard">
            {friends.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                <Users size={24} className="mx-auto mb-2 text-slate-400" />
                Henüz takip ettiğin biri yok. <br />
                <span className="text-[#DD5746] font-bold">Ara</span> sekmesinden öğrenci ekle.
              </div>
            ) : (
              friends.map((u, i) => (
                <UserRow
                  key={u.id}
                  u={u}
                  sub={`${u.weekly_xp || 0} XP bu hafta · ${u.xp} toplam`}
                  testid={`friend-row-${u.id}`}
                  right={
                    <div className="flex flex-col items-end shrink-0">
                      <span className={`font-heading font-black ${i < 3 ? "text-[#DD5746]" : "text-slate-700"}`}>#{i + 1}</span>
                      <span className="text-xs text-amber-600 flex items-center gap-0.5"><Zap size={11} className="fill-amber-400" /> {u.weekly_xp || 0}</span>
                    </div>
                  }
                />
              ))
            )}
          </div>
        )}

        {tab === "search" && (
          <div data-testid="search-tab">
            <div className="nb-card p-2 mb-3 flex items-center gap-2">
              <Search size={16} className="text-slate-500 ml-1" />
              <input
                className="flex-1 outline-none bg-transparent text-sm font-medium"
                placeholder="İsim ara (en az 2 karakter)..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                data-testid="user-search-input"
                autoFocus
              />
            </div>
            <div className="nb-card p-1 overflow-hidden">
              {q.trim().length < 2 && (
                <div className="p-6 text-center text-sm text-slate-500">İsim yazmaya başla...</div>
              )}
              {q.trim().length >= 2 && searchRes.length === 0 && (
                <div className="p-6 text-center text-sm text-slate-500">Sonuç yok.</div>
              )}
              {searchRes.map((u) => (
                <UserRow
                  key={u.id}
                  u={u}
                  sub={`${u.xp} XP`}
                  testid={`search-row-${u.id}`}
                />
              ))}
            </div>
          </div>
        )}

        {tab === "dms" && (
          <div className="nb-card p-1 overflow-hidden" data-testid="dms-list">
            {dms.length === 0 ? (
              <div className="p-6 text-center text-sm text-slate-500">
                <MessageCircle size={24} className="mx-auto mb-2 text-slate-400" />
                Henüz mesajlaşmadın.
              </div>
            ) : (
              dms.map((c) => (
                <UserRow
                  key={c.user.id}
                  u={c.user}
                  sub={c.last_text.length > 50 ? c.last_text.slice(0, 50) + "..." : c.last_text}
                  testid={`dm-row-${c.user.id}`}
                  right={
                    c.unread > 0 ? (
                      <span className="bg-[#DD5746] text-white text-[10px] font-black px-2 py-0.5 rounded-full" data-testid={`dm-unread-${c.user.id}`}>
                        {c.unread}
                      </span>
                    ) : null
                  }
                />
              ))
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}
