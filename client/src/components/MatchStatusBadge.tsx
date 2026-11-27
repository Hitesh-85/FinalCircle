import { MatchStatus } from './types';

export function MatchStatusBadge({ status }: { status: MatchStatus | string }) {
  switch (status) {
    case 'LIVE':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-950/80 text-red-400 border border-red-800 animate-pulse">
          <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
          LIVE
        </span>
      );
    case 'COMPLETED':
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700">
          FINISHED
        </span>
      );
    case 'UPCOMING':
    default:
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-950/70 text-amber-400 border border-amber-800/80">
          UPCOMING
        </span>
      );
  }
}
