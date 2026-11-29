/** Embeds a YouTube video (privacy-enhanced mode). Other URLs are shown as a link. */
export function VideoEmbed({ url, title }: { url: string; title: string }) {
  const id = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)?.[1];
  if (!id) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-gold-deep underline">
        Watch the video
      </a>
    );
  }
  return (
    <div className="overflow-hidden rounded-2xl bg-navy-3" style={{ aspectRatio: "16 / 9" }}>
      <iframe
        className="h-full w-full"
        src={`https://www.youtube-nocookie.com/embed/${id}?rel=0`}
        title={title}
        loading="lazy"
        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
