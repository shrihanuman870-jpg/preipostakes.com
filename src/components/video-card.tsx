"use client";

import { useState } from "react";

/** YouTube thumbnail that turns into the player on click (privacy-enhanced embed). */
export function VideoCard({ id, title, channel }: { id: string; title: string; channel?: string }) {
  const [play, setPlay] = useState(false);
  return (
    <figure className="lift overflow-hidden rounded-3xl border border-line bg-white">
      <div className="relative aspect-video bg-navy-3">
        {play ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setPlay(true)} className="zoom group absolute inset-0" aria-label={`Play video: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-gold shadow-xl transition group-hover:scale-110">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#0B1B2B" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </button>
        )}
      </div>
      <figcaption className="p-5">
        <div className="font-display text-[16px] font-semibold leading-snug">{title}</div>
        {channel && <div className="mt-1 text-[13px] text-muted">{channel}</div>}
      </figcaption>
    </figure>
  );
}
