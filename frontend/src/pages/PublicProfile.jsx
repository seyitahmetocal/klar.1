import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Shell, NbButton } from "../components/AppShell";
import api, { formatApiError } from "../lib/api";
import { ArrowLeft, Trophy, Flame, Crown, UserPlus, UserCheck, MessageCircle, Award, BookOpen } from "lucide-react";
import { toast } from "sonner";
import PremiumFrame, { AvatarContent } from "../components/PremiumFrame";
import { useAuth } from "../context/AuthContext";

export default function PublicProfile() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user: me } = useAuth();
  const [p, setP] = useState(null);
  const [allBadges, setAllBadges] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get(`/users/${id}/profile`);
      setP(data);
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
      nav(-1);
    }
  };

  useEffect(() => {
    load();
    api.get("/badges").then(({ data }) => setAllBadges(data || [])).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Redirect to own profile if me
  useEffect(() => {
    if (me && p && p.is_self) nav("/profile", { replace: true });
  }, [me, p, nav]);

  if (!p) return <Shell><div className="text-center py-10 text-slate-500">Yükleniyor...</div></Shell>;

  const earnedSet = new Set(p.achievements || []);
  const earnedBadges = allBadges.filter((b) => earnedSet.has(b.id));

  const toggleFollow = async () => {
    setBusy(true);
    try {
      if (p.is_following) {
        await api.delete(`/users/${id}/follow`);
        setP({ ...p, is_following: false, followers_count: Math.max(0, p.followers_count - 1) });
      } else {
        await api.post(`/users/${id}/follow`);
        setP({ ...p, is_following: true, followers_count: p.followers_count + 1 });
      }
    } catch (e) {
      toast.error(formatApiError(e.response?.data?.detail));
    } finally { setBusy(false); }
  };

  return (
    <Shell>
      <div data-testid="public-profile-page">
        <button onClick={() => nav(-1)} className="flex items-center gap-1 text-sm font-bold mb-3 text-slate-600">
          <ArrowLeft size={16} /> Geri
        </button>

        <div className="flex items-center gap-4 mb-3">
          <PremiumFrame isPremium={p.is_premium} sizeCls="w-20 h-20" crownSize={16}>
            <AvatarContent user={p} emojiSize="text-3xl" />
          </PremiumFrame>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-heading text-2xl font-black tracking-tight" data-testid="public-profile-name">{p.name}</h2>
              {p.is_premium && (
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase px-2 py-0.5 rounded-md border-2 border-slate-900 bg-amber-100">
                  <Crown size={11} /> PREMIUM
                </span>
              )}
            </div>
            <div className="flex gap-3 text-xs font-bold text-slate-600 mt-1">
              <span data-testid="followers-count"><b>{p.followers_count}</b> takipçi</span>
              <span data-testid="following-count"><b>{p.following_count}</b> takip</span>
            </div>
          </div>
        </div>

        {p.bio && (
          <p className="text-sm text-slate-600 mb-3 italic font-medium" data-testid="public-bio">"{p.bio}"</p>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 mb-4">
          <NbButton
            variant={p.is_following ? "white" : "primary"}
            onClick={toggleFollow}
            disabled={busy}
            className="flex-1"
            data-testid="follow-toggle-btn"
          >
            {p.is_following ? (
              <span className="inline-flex items-center gap-1"><UserCheck size={16} /> Takipte</span>
            ) : (
              <span className="inline-flex items-center gap-1"><UserPlus size={16} /> Takip Et</span>
            )}
          </NbButton>
          <Link to={`/dm/${p.id}`} className="flex-1" data-testid="open-dm-btn">
            <NbButton variant="secondary" className="w-full">
              <span className="inline-flex items-center gap-1"><MessageCircle size={16} /> Mesaj</span>
            </NbButton>
          </Link>
        </div>

        {/* Showcase badges */}
        {p.showcase?.length > 0 && (
          <div className="nb-card p-3 mb-4" data-testid="showcase-card">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">Vitrin Rozetleri</p>
            <div className="flex gap-2 justify-center">
              {p.showcase.map((b) => (
                <div key={b.id} className="aspect-square w-20 rounded-2xl border-2 border-slate-900 bg-amber-100 shadow-[0_3px_0_0_#0F172A] flex flex-col items-center justify-center p-1">
                  <span className="text-3xl">{b.icon}</span>
                  <span className="text-[9px] font-black mt-1 line-clamp-2 text-center">{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="nb-card p-3 text-center">
            <Trophy size={18} className="mx-auto text-amber-500" />
            <p className="font-heading text-xl font-black mt-0.5">{p.xp}</p>
            <p className="text-[10px] font-bold uppercase text-slate-500">XP</p>
          </div>
          <div className="nb-card p-3 text-center">
            <Flame size={18} className="mx-auto text-orange-500" />
            <p className="font-heading text-xl font-black mt-0.5">{p.streak}</p>
            <p className="text-[10px] font-bold uppercase text-slate-500">Seri</p>
          </div>
          <div className="nb-card p-3 text-center">
            <BookOpen size={18} className="mx-auto text-emerald-500" />
            <p className="font-heading text-xl font-black mt-0.5">{p.completed_count}</p>
            <p className="text-[10px] font-bold uppercase text-slate-500">Ders</p>
          </div>
        </div>

        {/* Earned badges */}
        {earnedBadges.length > 0 && (
          <div className="nb-card p-4" data-testid="earned-badges-card">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-bold tracking-widest uppercase text-slate-500"><Award size={12} className="inline mr-1" /> Kazanılan Rozetler</p>
              <p className="font-heading font-black text-sm">{earnedBadges.length}</p>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {earnedBadges.map((b) => (
                <div
                  key={b.id}
                  title={`${b.name}\n${b.desc}`}
                  className="aspect-square rounded-2xl border-2 border-slate-900 bg-amber-100 shadow-[0_3px_0_0_#0F172A] flex flex-col items-center justify-center p-1"
                >
                  <span className="text-2xl">{b.icon}</span>
                  <span className="text-[9px] font-black mt-0.5 line-clamp-2 text-center">{b.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </Shell>
  );
}
