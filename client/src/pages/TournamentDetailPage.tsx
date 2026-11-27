import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, Radio, ArrowRight, Lock } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../lib/utils';
import type { Tournament } from '../components/types';

export function TournamentDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [inviteCode, setInviteCode] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState('');
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [registerSuccess, setRegisterSuccess] = useState(false);

  const {
    data: tournament,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['tournament', slug, inviteCode],
    queryFn: () =>
      apiRequest<Tournament>(
        `/tournaments/${slug}${inviteCode ? `?inviteCode=${inviteCode}` : ''}`,
      ),
  });

  const { data: myTeams } = useQuery({
    queryKey: ['my-teams'],
    queryFn: () =>
      apiRequest<Array<{ id: string; name: string; tag: string; members: Array<{ id: string }> }>>(
        '/teams/my',
      ),
    enabled: !!user,
  });

  const registerMutation = useMutation({
    mutationFn: (variables: { tournamentId: string; teamId: string; playerIds: string[] }) =>
      apiRequest(`/tournaments/${variables.tournamentId}/registrations`, {
        method: 'POST',
        data: {
          teamId: variables.teamId,
          inviteCode: inviteCode || undefined,
          selectedMemberIds: variables.playerIds,
        },
      }),
    onSuccess: () => {
      setRegisterSuccess(true);
      setRegisterError(null);
      queryClient.invalidateQueries({ queryKey: ['tournament', slug] });
    },
    onError: (err: { message?: string }) => {
      setRegisterError(err.message ?? 'Registration failed');
    },
  });

  if (isLoading) {
    return <div className="h-96 rounded-2xl bg-zinc-900 animate-pulse border border-zinc-800" />;
  }

  if (error || !tournament) {
    return (
      <div className="p-8 text-center bg-zinc-900 border border-zinc-800 rounded-xl">
        <h2 className="text-base font-bold text-red-400">Tournament Not Found</h2>
        <p className="text-xs text-zinc-500 mt-1">
          This tournament may have been removed or does not exist.
        </p>
      </div>
    );
  }

  // Check if locked invite-only
  if ('isLocked' in tournament && tournament.isLocked) {
    return (
      <div className="max-w-md mx-auto p-8 rounded-2xl border border-zinc-800 bg-zinc-900/60 text-center space-y-4">
        <Lock className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-bold text-zinc-100">{tournament.title}</h2>
        <p className="text-xs text-zinc-400">
          This tournament is invite-only. Enter the invite code provided by the organizer.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Invite code"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
          />
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['tournament', slug] })}
            className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold"
          >
            Unlock
          </button>
        </div>
      </div>
    );
  }

  const isOrg = tournament.hostType === 'ORGANIZATION';
  const hasLiveMatch = tournament.matches?.some((m) => m.status === 'LIVE');

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId) return;

    const team = myTeams?.find((t) => t.id === selectedTeamId);
    if (!team) return;

    const playerIds = team.members.slice(0, 4).map((m) => m.id);
    if (playerIds.length < 4) {
      setRegisterError('Your squad must have at least 4 registered players in its roster.');
      return;
    }

    registerMutation.mutate({
      tournamentId: tournament.id,
      teamId: selectedTeamId,
      playerIds,
    });
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Banner & Header */}
      <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-950">
        <div className="aspect-[21/9] w-full overflow-hidden bg-zinc-900">
          {tournament.bannerUrl ? (
            <img
              src={tournament.bannerUrl}
              alt={tournament.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-zinc-950 via-zinc-900 to-amber-950/20">
              <span className="text-4xl font-black text-zinc-800">BGMI</span>
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs mb-1.5">
                {isOrg ? (
                  <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                    <BadgeCheck className="w-4 h-4 text-amber-400" />
                    {tournament.organization?.name}
                  </span>
                ) : (
                  <span className="text-zinc-400">Host: {tournament.hostUser?.displayName}</span>
                )}
                <span className="text-zinc-600">•</span>
                <span className="text-zinc-400 uppercase tracking-wider text-[11px] font-medium">
                  {tournament.hostType.replace('_', ' ')}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white">{tournament.title}</h1>
            </div>

            {/* Watch Live or Participant Hub CTA */}
            <div className="flex items-center gap-3">
              {hasLiveMatch && (
                <Link
                  to={`/tournaments/${tournament.slug}/live`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-xs bg-red-600 text-white hover:bg-red-500 shadow-lg shadow-red-600/30 transition animate-pulse"
                >
                  <Radio className="w-4 h-4" />
                  <span>Watch Live Stream</span>
                </Link>
              )}

              <Link
                to={`/tournaments/${tournament.slug}/hub`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs bg-zinc-900 border border-zinc-700 text-zinc-100 hover:bg-zinc-800 transition"
              >
                <span>Participant Hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Quick Info Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-zinc-800 text-xs">
            <div>
              <span className="block text-zinc-500 uppercase tracking-wider text-[10px]">
                Start Time
              </span>
              <span className="font-semibold text-zinc-200">{formatDate(tournament.startsAt)}</span>
            </div>

            <div>
              <span className="block text-zinc-500 uppercase tracking-wider text-[10px]">
                Capacity
              </span>
              <span className="font-semibold text-zinc-200">
                {tournament._count?.registrations ?? 0} / {tournament.maxTeams} Teams
              </span>
            </div>

            <div>
              <span className="block text-zinc-500 uppercase tracking-wider text-[10px]">
                Entry Fee
              </span>
              <span className="font-semibold text-zinc-200">
                {isOrg && tournament.entryFee && tournament.entryFee > 0
                  ? `₹${tournament.entryFee}`
                  : 'Free'}
              </span>
            </div>

            <div>
              <span className="block text-zinc-500 uppercase tracking-wider text-[10px]">
                Prize Pool
              </span>
              <span className="font-semibold text-amber-400">
                {isOrg && tournament.prizePool && tournament.prizePool > 0
                  ? `₹${tournament.prizePool.toLocaleString('en-IN')}`
                  : 'Honor & Trophies'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid: Details & Registration */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Rules & Description */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
              Rules & Format
            </h2>
            <p className="text-xs text-zinc-300 whitespace-pre-line leading-relaxed">
              {tournament.rules ??
                'Standard BGMI esports competitive rules. Mobile devices only. Screenshots required.'}
            </p>
          </div>

          {/* Match Schedule */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-300">
              Match Schedule
            </h2>
            <div className="space-y-2">
              {tournament.matches && tournament.matches.length > 0 ? (
                tournament.matches.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-zinc-950/60 border border-zinc-800 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-amber-500">Match #{m.matchNumber}</span>
                      <span className="text-zinc-300 font-medium">{m.mapName}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-zinc-500">{formatDate(m.scheduledAt)}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.status === 'LIVE'
                            ? 'bg-red-950 text-red-400 border border-red-800'
                            : m.status === 'COMPLETED'
                              ? 'bg-zinc-800 text-zinc-400'
                              : 'bg-zinc-900 text-amber-400'
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-zinc-500">Matches schedule will be announced soon.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Rail: Registration Box */}
        <div className="space-y-6">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-6 space-y-4">
            <h3 className="text-sm font-bold text-zinc-100 uppercase tracking-wider">
              Register Squad
            </h3>

            {tournament.status !== 'REGISTRATION_OPEN' ? (
              <p className="text-xs text-zinc-400">
                Registration is currently {tournament.status.toLowerCase().replace('_', ' ')}.
              </p>
            ) : !user ? (
              <div className="space-y-3">
                <p className="text-xs text-zinc-400">
                  You must be logged in as a team captain to register a squad.
                </p>
                <Link
                  to="/login"
                  className="block w-full py-2.5 text-center rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition"
                >
                  Log In to Register
                </Link>
              </div>
            ) : registerSuccess ? (
              <div className="p-4 rounded-lg bg-emerald-950/40 border border-emerald-800 text-emerald-400 text-xs">
                Registration submitted successfully! The organizer will review your squad.
              </div>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-3">
                {registerError && (
                  <p className="text-xs text-red-400 p-2 rounded bg-red-950/40 border border-red-800">
                    {registerError}
                  </p>
                )}

                <div>
                  <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                    Select Your Squad
                  </label>
                  <select
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    required
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200 focus:outline-none focus:border-amber-500"
                  >
                    <option value="">Choose a team...</option>
                    {myTeams?.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.tag}] {t.name} ({t.members.length} players)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={registerMutation.isPending || !selectedTeamId}
                  className="w-full py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 transition"
                >
                  {registerMutation.isPending ? 'Submitting...' : 'Register Team'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
