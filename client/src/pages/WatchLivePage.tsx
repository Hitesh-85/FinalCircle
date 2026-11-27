import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { getSocket } from '../lib/socket';
import { StreamPlayer } from '../components/StreamPlayer';
import { Scoreboard } from '../components/Scoreboard';
import { CommentaryFeed } from '../components/CommentaryFeed';
import type { Tournament, ScoreboardData } from '../components/types';

export function WatchLivePage() {
  const { slug } = useParams<{ slug: string }>();

  const { data: tournament } = useQuery({
    queryKey: ['tournament', slug],
    queryFn: () => apiRequest<Tournament>(`/tournaments/${slug}`),
  });

  const { data: initialScoreboard, refetch: refetchScoreboard } = useQuery({
    queryKey: ['scoreboard', tournament?.id],
    queryFn: () => apiRequest<ScoreboardData>(`/tournaments/${tournament!.id}/scoreboard`),
    enabled: !!tournament?.id,
  });

  const [liveScoreboard, setLiveScoreboard] = useState<ScoreboardData | null>(null);

  useEffect(() => {
    if (initialScoreboard) {
      setLiveScoreboard(initialScoreboard);
    }
  }, [initialScoreboard]);

  // Real-time socket listener for scoreboard updates
  useEffect(() => {
    if (!tournament?.id) return;

    const socket = getSocket();
    socket.emit('join:tournament', tournament.id);

    const handleScoreboardUpdate = (updatedScoreboard: ScoreboardData) => {
      setLiveScoreboard(updatedScoreboard);
    };

    socket.on('scoreboard:update', handleScoreboardUpdate);

    return () => {
      socket.off('scoreboard:update', handleScoreboardUpdate);
    };
  }, [tournament?.id]);

  if (!tournament) {
    return <div className="h-96 rounded-2xl bg-zinc-900 animate-pulse border border-zinc-800" />;
  }

  const liveMatch = tournament.matches?.find((m) => m.status === 'LIVE') ?? tournament.matches?.[0];

  return (
    <div className="space-y-6 pb-16">
      {/* Stream Top Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link
            to={`/tournaments/${tournament.slug}`}
            className="p-2 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-100 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              <span className="text-xs font-bold text-red-500 uppercase tracking-wider">
                Live Broadcast
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">{tournament.title}</h1>
          </div>
        </div>

        <button
          onClick={() => refetchScoreboard()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-900 border border-zinc-800 text-zinc-300 hover:bg-zinc-800 transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Scores</span>
        </button>
      </div>

      {/* Stream Player & Commentary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <StreamPlayer
            platform={tournament.streamPlatform}
            streamId={tournament.streamId}
            title={tournament.title}
          />
        </div>

        <div>
          <CommentaryFeed tournamentId={tournament.id} matchId={liveMatch?.id} />
        </div>
      </div>

      {/* Real-Time Scoreboard (Public View - Never shows room details) */}
      <div className="space-y-4 pt-4 border-t border-zinc-800">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-zinc-100">Official Live Standings</h2>
          <span className="text-xs text-zinc-500">
            Auto-calculated with 5-tier BGMI tie-breakers
          </span>
        </div>

        <Scoreboard scoreboard={liveScoreboard?.scoreboard ?? []} />
      </div>
    </div>
  );
}
