import { ExternalLink, Tv } from 'lucide-react';

interface StreamPlayerProps {
  platform?: 'YOUTUBE' | 'TWITCH' | null;
  streamId?: string | null;
  title?: string;
}

export function StreamPlayer({ platform, streamId, title = 'Match Stream' }: StreamPlayerProps) {
  const twitchParent = import.meta.env.VITE_TWITCH_PARENT ?? 'localhost';

  if (!platform || !streamId) {
    return (
      <div className="aspect-video w-full rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col items-center justify-center p-6 text-center">
        <Tv className="w-12 h-12 text-zinc-600 mb-2" />
        <p className="text-zinc-400 font-medium">No live stream linked for this match yet</p>
        <p className="text-xs text-zinc-500 mt-1">
          The host will attach the official stream link before match start.
        </p>
      </div>
    );
  }

  let embedUrl = '';
  let externalUrl = '';

  if (platform === 'YOUTUBE') {
    embedUrl = `https://www.youtube-nocookie.com/embed/${streamId}?autoplay=1`;
    externalUrl = `https://www.youtube.com/watch?v=${streamId}`;
  } else if (platform === 'TWITCH') {
    embedUrl = `https://player.twitch.tv/?channel=${streamId}&parent=${twitchParent}&autoplay=true`;
    externalUrl = `https://twitch.tv/${streamId}`;
  }

  return (
    <div className="w-full space-y-2">
      <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-black border border-zinc-800 shadow-2xl">
        <iframe
          src={embedUrl}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 w-full h-full border-0"
        />
      </div>
      <div className="flex justify-end">
        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-amber-400 transition"
        >
          <span>Open in {platform === 'YOUTUBE' ? 'YouTube' : 'Twitch'}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
