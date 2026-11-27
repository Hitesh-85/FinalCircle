import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { StreamPlayer } from '../components/StreamPlayer';
import { RoomCredentialsCard } from '../components/RoomCredentialsCard';
import { Scoreboard } from '../components/Scoreboard';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import type { Tournament, ScoreboardData } from '../components/types';
import { Radio, Users, Trophy, Bell } from 'lucide-react';

export function ParticipantHubPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'live' | 'teams' | 'scoreboard'>('live');

  const { data: tournament, refetch: refetchTournament } = useQuery({
    queryKey: ['tournament', slug],
    queryFn: () => apiRequest<Tournament>(`/tournaments/${slug}`),
  });

  const { data: scoreboardData } = useQuery({
    queryKey: ['scoreboard', tournament?.id],
    queryFn: () => apiRequest<ScoreboardData>(`/tournaments/${tournament!.id}/scoreboard`),
    enabled: !!tournament?.id,
  });

  if (!tournament) {
    return <div className="h-64 rounded-xl bg-zinc-900 animate-pulse" />;
  }

  const liveMatch = tournament.matches?.find((m) => m.status === 'LIVE') ?? tournament.matches?.[0];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <span className="text-xs text-amber-500 font-semibold uppercase tracking-wider">
            Participant Hub
          </span>
          <h1 className="text-xl sm:text-2xl font-black text-white">{tournament.title}</h1>
        </div>
        <Link
          to={`/tournaments/${tournament.slug}`}
          className="text-xs text-zinc-400 hover:text-zinc-200 transition"
        >
          ← Back to Tournament Details
        </Link>
      </div>

      {/* Pinned Announcement Banner if active */}
      {tournament.pinnedAnnouncement && (
        <div className="p-3.5 rounded-xl border border-amber-600/60 bg-amber-950/20 flex items-start gap-3 text-xs text-amber-300">
          <Bell className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <p>{tournament.pinnedAnnouncement}</p>
        </div>
      )}

      {/* 3 Tabs */}
      <div className="flex items-center gap-2 border-b border-zinc-800">
        <button
          onClick={() => setActiveTab('live')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            activeTab === 'live'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>Live & Room Details</span>
        </button>

        <button
          onClick={() => setActiveTab('teams')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            activeTab === 'teams'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Registered Squads</span>
        </button>

        <button
          onClick={() => setActiveTab('scoreboard')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            activeTab === 'scoreboard'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-zinc-400 hover:text-zinc-200'
          }`}
        >
          <Trophy className="w-3.5 h-3.5" />
          <span>Scoreboard</span>
        </button>
      </div>

      {/* Tab 1: Live & Room Details */}
      {activeTab === 'live' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <StreamPlayer
              platform={tournament.streamPlatform}
              streamId={tournament.streamId}
              title={tournament.title}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
              Match Room Details
            </h3>
            {liveMatch?.roomCredential ? (
              <RoomCredentialsCard
                roomId={liveMatch.roomCredential.roomId}
                roomPassword={liveMatch.roomCredential.roomPassword}
                releaseAt={liveMatch.roomCredential.releaseAt}
                isApprovedMember={!!user}
                onRefresh={refetchTournament}
              />
            ) : (
              <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/60 text-xs text-zinc-400">
                Credentials have not been configured for this match round yet.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Registered Squads */}
      {activeTab === 'teams' && (
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-zinc-300">Approved Tournament Squads</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {tournament.matches?.[0] ? (
              <div className="col-span-full p-4 rounded-xl border border-zinc-800 bg-zinc-900/40 text-xs text-zinc-400">
                View all approved squads participating in this tournament.
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* Tab 3: Scoreboard */}
      {activeTab === 'scoreboard' && (
        <div className="space-y-4">
          <Scoreboard scoreboard={scoreboardData?.scoreboard ?? []} />
        </div>
      )}
    </div>
  );
}
