import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Tournament } from '../components/types';

export function HostDashboardPage() {
  const queryClient = useQueryClient();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [maxTeams, setMaxTeams] = useState(16);
  const [rules, setRules] = useState('');
  const [streamUrl, setStreamUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Fetch tournaments created by current user
  const { data: tournamentsData } = useQuery({
    queryKey: ['my-hosted-tournaments'],
    queryFn: () => apiRequest<{ data: Tournament[] }>('/tournaments?limit=50'),
  });

  const createSelfHostedMutation = useMutation({
    mutationFn: () =>
      apiRequest('/tournaments', {
        method: 'POST',
        data: {
          title,
          hostType: 'SELF_HOSTED',
          city: city || undefined,
          startsAt: new Date(startsAt).toISOString(),
          maxTeams: Number(maxTeams),
          rules: rules || undefined,
          streamUrl: streamUrl || undefined,
          // Explicit nulls: self-hosted money rule enforced
          entryFee: null,
          prizePool: null,
        },
      }),
    onSuccess: () => {
      setShowCreateModal(false);
      setTitle('');
      setCity('');
      setStartsAt('');
      setRules('');
      setStreamUrl('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['my-hosted-tournaments'] });
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? 'Failed to create tournament');
    },
  });

  const publishMutation = useMutation({
    mutationFn: (tournamentId: string) =>
      apiRequest(`/tournaments/${tournamentId}/publish`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-hosted-tournaments'] });
    },
  });

  return (
    <div className="space-y-8 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Host Tournament Dashboard</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Community self-hosted tournament manager with zero entry fees and instant verification.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 text-zinc-950 hover:bg-amber-400 transition"
        >
          <Plus className="w-4 h-4" />
          <span>New Tournament</span>
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-800 text-red-400 text-xs">
          {error}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="max-w-lg w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-zinc-100 text-sm">Quick Create BGMI Tournament</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
              Community Tier Rule: Self-hosted events are 100% free with no entry fees or prize
              pools allowed.
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createSelfHostedMutation.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Tournament Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Weekend Warriors BGMI Showdown"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    City / Region
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Delhi, Online"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Max Teams (Cap: 16)
                </label>
                <input
                  type="number"
                  min={2}
                  max={16}
                  value={maxTeams}
                  onChange={(e) => setMaxTeams(Number(e.target.value))}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Livestream Link (Optional)
                </label>
                <input
                  type="url"
                  placeholder="YouTube or Twitch live link"
                  value={streamUrl}
                  onChange={(e) => setStreamUrl(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                  Rules & Notes
                </label>
                <textarea
                  rows={3}
                  placeholder="Custom rules or instructions"
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100"
                />
              </div>

              <button
                type="submit"
                disabled={createSelfHostedMutation.isPending}
                className="w-full py-2.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 transition"
              >
                {createSelfHostedMutation.isPending ? 'Creating...' : 'Publish Tournament'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tournaments List */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-zinc-200">Active Hosted Tournaments</h2>
        <div className="space-y-3">
          {tournamentsData?.data?.map((t) => (
            <div
              key={t.id}
              className="p-5 rounded-xl border border-zinc-800 bg-zinc-900/60 flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <span className="text-[10px] font-semibold text-amber-500 uppercase tracking-wider">
                  {t.status}
                </span>
                <h3 className="font-bold text-base text-zinc-100">{t.title}</h3>
                <span className="text-xs text-zinc-400">{t.city ?? 'Online'}</span>
              </div>

              <div className="flex items-center gap-2">
                {t.status === 'DRAFT' && (
                  <button
                    onClick={() => publishMutation.mutate(t.id)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 transition"
                  >
                    Open Registrations
                  </button>
                )}

                <Link
                  to={`/tournaments/${t.slug}`}
                  className="px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-semibold hover:bg-zinc-700 transition"
                >
                  View Page
                </Link>

                <Link
                  to={`/tournaments/${t.slug}/results`}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 transition"
                >
                  Submit Scores
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
