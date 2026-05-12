import { Crown } from "lucide-react";

/** Premium-styled circular avatar frame.
 *  Wraps any avatar content (image or emoji) with a gold gradient border + crown badge.
 *  Use sizeCls to control diameter (e.g. 'w-16 h-16').
 */
export default function PremiumFrame({ children, isPremium = false, sizeCls = "w-16 h-16", crownSize = 14 }) {
  if (!isPremium) {
    return (
      <div className={`relative ${sizeCls} rounded-full overflow-hidden border-2 border-slate-900 bg-amber-100 flex items-center justify-center`}>
        {children}
      </div>
    );
  }
  return (
    <div className={`relative ${sizeCls}`}>
      <div className="absolute inset-0 rounded-full p-[3px] bg-gradient-to-br from-yellow-300 via-amber-400 to-orange-500 shadow-[0_0_0_2px_#0F172A]">
        <div className="w-full h-full rounded-full overflow-hidden bg-amber-50 border-2 border-white flex items-center justify-center">
          {children}
        </div>
      </div>
      <span className="absolute -top-1 -right-1 z-10 w-6 h-6 rounded-full bg-[#F4CE14] border-2 border-slate-900 flex items-center justify-center shadow-[0_2px_0_0_#0F172A]">
        <Crown size={crownSize} className="text-slate-900" strokeWidth={2.5} />
      </span>
    </div>
  );
}

/** Renders the actual avatar content — image (if avatar_url) or emoji fallback. */
export function AvatarContent({ user, emojiSize = "text-2xl" }) {
  const url = user?.avatar_url;
  if (url) {
    return (
      <img
        src={url}
        alt={user?.name || "avatar"}
        className="w-full h-full object-cover"
        onError={(e) => { e.currentTarget.style.display = "none"; }}
      />
    );
  }
  return <span className={emojiSize}>{user?.avatar || "🌟"}</span>;
}
