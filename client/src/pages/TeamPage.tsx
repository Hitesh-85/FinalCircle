import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Trash2, Users, UserPlus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface TeamMember {
  id: string;
  inGameName: string;
  inGameId: string;
  role: 'CAPTAIN' | 'PLAYER' | 'SUBSTITUTE';
  user: { id: string; displayName: string; email: string };
}

interface Team {
  id: string;
  name: string;
  tag: string;
  captainId: string;
  captain: { id: string; displayName: string; email: string };
  members: TeamMember[];
}

export function TeamPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [createTeamName, setCreateTeamName] = useState('');
  const [createTeamTag, setCreateTeamTag] = useState('');
  const [captainIgn, setCaptainIgn] = useState('');
  const [captainBgmiId, setCaptainBgmiId] = useState('');

  const [addMemberEmail, setAddMemberEmail] = useState('');
  const [addMemberIgn, setAddMemberIgn] = useState('');
  const [addMemberBgmiId, setAddMemberBgmiId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: teams, isLoading } = useQuery({
    queryKey: ['my-teams'],
    queryFn: () => apiRequest<Team[]>('/teams/my'),
  });

  const createTeamMutation = useMutation({
    mutationFn: () =>
      apiRequest('/teams', {
        method: 'POST',
        data: {
          name: createTeamName,
          tag: createTeamTag,
          captainInGameName: captainIgn,
          captainInGameId: captainBgmiId,
        },
      }),
    onSuccess: () => {
      setCreateTeamName('');
      setCreateTeamTag('');
      setCaptainIgn('');
      setCaptainBgmiId('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['my-teams'] });
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? 'Failed to create team');
    },
  });

  const addMemberMutation = useMutation({
    mutationFn: (teamId: string) =>
      apiRequest(`/teams/${teamId}/members`, {
        method: 'POST',
        data: {
          userEmail: addMemberEmail,
          inGameName: addMemberIgn,
          inGameId: addMemberBgmiId,
          role: 'PLAYER',
        },
      }),
    onSuccess: () => {
      setAddMemberEmail('');
      setAddMemberIgn('');
      setAddMemberBgmiId('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['my-teams'] });
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? 'Failed to add player');
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (variables: { teamId: string; memberId: string }) =>
      apiRequest(`/teams/${variables.teamId}/members/${variables.memberId}`, {
        method: 'DELETE',
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-teams'] });
    },
  });

  return (
    <div className="space-y-8 pb-16">
      <div>
        <h1 className="text-2xl font-black text-white">Squad Management</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Create and manage your BGMI team rosters and player IDs for tournament entries.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-800 text-red-400 text-xs">
          {error}
        </div>
      )}

      {/* Existing Teams */}
      {isLoading ? (
        <div className="h-48 rounded-xl bg-zinc-900 animate-pulse border border-zinc-800" />
      ) : teams && teams.length > 0 ? (
        <div className="space-y-6">
          {teams.map((team) => {
            const isCaptain = team.captainId === user?.id;

            return (
              <div
                key={team.id}
                className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-400 text-xs font-black border border-amber-500/30">
                      {team.tag}
                    </span>
                    <h2 className="text-lg font-bold text-zinc-100">{team.name}</h2>
                  </div>
                  <span className="text-xs text-zinc-400">
                    Captain: <strong>{team.captain.displayName}</strong>
                  </span>
                </div>

                {/* Member Roster List */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>Roster ({team.members.length}/6 Players)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {team.members.map((member) => (
                      <div
                        key={member.id}
                        className="p-3 rounded-lg bg-zinc-950/70 border border-zinc-800 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-zinc-200">{member.inGameName}</span>
                            <span className="text-[10px] text-amber-500 font-mono">
                              ({member.role})
                            </span>
                          </div>
                          <span className="text-zinc-500 font-mono text-[11px]">
                            ID: {member.inGameId}
                          </span>
                        </div>

                        {isCaptain && member.role !== 'CAPTAIN' && (
                          <button
                            onClick={() =>
                              removeMemberMutation.mutate({ teamId: team.id, memberId: member.id })
                            }
                            className="p-1 text-zinc-500 hover:text-red-400 transition"
                            title="Remove player"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Add Member Form (Captain only) */}
                {isCaptain && team.members.length < 6 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addMemberMutation.mutate(team.id);
                    }}
                    className="p-4 rounded-xl bg-zinc-950/40 border border-zinc-800 space-y-3"
                  >
                    <h4 className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                      <UserPlus className="w-3.5 h-3.5 text-amber-400" />
                      <span>Add Teammate to Squad</span>
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="email"
                        placeholder="Player registered email"
                        required
                        value={addMemberEmail}
                        onChange={(e) => setAddMemberEmail(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
                      />
                      <input
                        type="text"
                        placeholder="In-Game Name (IGN)"
                        required
                        value={addMemberIgn}
                        onChange={(e) => setAddMemberIgn(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
                      />
                      <input
                        type="text"
                        placeholder="Numeric BGMI ID"
                        required
                        value={addMemberBgmiId}
                        onChange={(e) => setAddMemberBgmiId(e.target.value)}
                        className="bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-100"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={addMemberMutation.isPending}
                      className="px-4 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold transition"
                    >
                      {addMemberMutation.isPending ? 'Adding...' : 'Add Player'}
                    </button>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Create Team Section */}
      <div className="max-w-xl rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 space-y-4">
        <h3 className="text-base font-bold text-zinc-100 flex items-center gap-2">
          <Shield className="w-4 h-4 text-amber-500" />
          <span>Create New BGMI Squad</span>
        </h3>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTeamMutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] text-zinc-400 font-medium mb-1">Squad Name</label>
              <input
                type="text"
                placeholder="e.g. Apex Predators"
                required
                value={createTeamName}
                onChange={(e) => setCreateTeamName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                Squad Tag (2-6 chars)
              </label>
              <input
                type="text"
                placeholder="e.g. APX"
                required
                maxLength={6}
                value={createTeamTag}
                onChange={(e) => setCreateTeamTag(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 uppercase"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                Captain In-Game Name
              </label>
              <input
                type="text"
                placeholder="e.g. ApxLeader"
                required
                value={captainIgn}
                onChange={(e) => setCaptainIgn(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 font-medium mb-1">
                Captain Numeric BGMI ID
              </label>
              <input
                type="text"
                placeholder="e.g. 5192837461"
                required
                value={captainBgmiId}
                onChange={(e) => setCaptainBgmiId(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={createTeamMutation.isPending}
            className="w-full py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 transition"
          >
            {createTeamMutation.isPending ? 'Creating...' : 'Register Squad'}
          </button>
        </form>
      </div>
    </div>
  );
}
