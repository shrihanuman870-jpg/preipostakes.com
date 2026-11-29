import type { PostCard } from "@/lib/types";

const PALETTES = [
  ["#0B1B2B", "#1E4E8C", "#E9C46A"],
  ["#10243A", "#0E7A55", "#9EE6C4"],
  ["#1B1035", "#5B2A86", "#E9C46A"],
  ["#2A0F12", "#B23A1E", "#FFD29A"],
  ["#0A2230", "#0F7A6C", "#E9C46A"],
  ["#141414", "#3E3E3E", "#E9C46A"],
  ["#0B1B2B", "#7A5A00", "#FFE7A3"],
];

const LABEL: Record<PostCard["type"], string> = {
  news: "Daily news",
  insight: "Insight",
  story: "Investor story",
  case_study: "Case study",
};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Cover art for news, insights and stories: the article's own image when it has one, else generated artwork. */
export function Cover({
  post,
  className = "",
  big = false,
}: {
  post: Pick<PostCard, "slug" | "type" | "title" | "cover_url" | "highlight" | "source_name">;
  className?: string;
  big?: boolean;
}) {
  const h = hash(post.slug);
  const [bg, mid, accent] = PALETTES[h % PALETTES.length];
  const variant = h % 3;

  return (
    <div className={`zoom relative overflow-hidden ${className}`} style={{ background: bg }}>
      {post.cover_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.cover_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" referrerPolicy="no-referrer" />
      ) : (
        <div className="zoom-bg absolute inset-0" aria-hidden="true">
          <div className="absolute inset-0" style={{ background: `radial-gradient(120% 90% at 85% 10%, ${mid} 0%, transparent 60%), radial-gradient(80% 70% at 0% 100%, ${mid}aa 0%, transparent 70%)` }} />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice">
            {variant === 0 && (
              <>
                {Array.from({ length: 9 }).map((_, i) => (
                  <line key={i} x1={i * 50} y1="0" x2={i * 50} y2="240" stroke="#fff" strokeOpacity=".06" />
                ))}
                <path d={`M0 ${190 - (h % 30)} C 80 ${170 - (h % 40)}, 120 200, 180 140 S 290 ${60 + (h % 30)}, 400 40`} fill="none" stroke={accent} strokeWidth="3" strokeOpacity=".9" />
                <path d={`M0 ${190 - (h % 30)} C 80 ${170 - (h % 40)}, 120 200, 180 140 S 290 ${60 + (h % 30)}, 400 40 L400 240 L0 240Z`} fill={accent} fillOpacity=".08" />
              </>
            )}
            {variant === 1 &&
              [60, 100, 140, 180, 220].map((r) => <circle key={r} cx="330" cy="40" r={r} fill="none" stroke={accent} strokeOpacity={0.5 - r / 600} />)}
            {variant === 2 &&
              Array.from({ length: 7 }).map((_, i) => {
                const hgt = 40 + ((h >> i) % 120);
                return <rect key={i} x={40 + i * 48} y={220 - hgt} width="26" height={hgt} rx="4" fill={i === 6 ? accent : "#fff"} fillOpacity={i === 6 ? 0.9 : 0.1} />;
              })}
          </svg>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
      <div className="relative flex h-full flex-col justify-between p-5">
        <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[11.5px] font-semibold uppercase tracking-wider text-white backdrop-blur">
          {LABEL[post.type]}
        </span>
        <div>
          {post.highlight && !post.cover_url && (
            <div className={`font-display font-bold leading-none ${big ? "text-6xl md:text-7xl" : "text-4xl"}`} style={{ color: accent }}>
              {post.highlight}
            </div>
          )}
          {post.source_name && <div className="mt-2 text-[12px] font-medium text-white/75">{post.source_name}</div>}
        </div>
      </div>
    </div>
  );
}
