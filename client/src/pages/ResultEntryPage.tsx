import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Tournament } from '../components/types';

interface TeamScoreInput {
  teamId: string;
  teamName: string;
  placement: number;
  kills: number;
}

export function ResultEntryPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedMatchId, setSelectedMatchId] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [scores, setScores] = useState<TeamScoreInput[]>([]);
  const [error, setError] = useState<string | null>(null);

  const { data: tournament } = useQuery({
    queryKey: ['tournament', slug],
    queryFn: async () => {
      const t = await apiRequest<Tournament>(`/tournaments/${slug}`);
      if (t.matches && t.matches.length > 0) {
        setSelectedMatchId(t.matches[0]?.id ?? '');
      }

      // Initialize scores for approved registered teams
      if (
        'registrations' in t &&
        Array.isArray(
          (t as unknown as { registrations: Array<{ team: { id: string; name: string } }> })
            .registrations,
        )
      ) {
        const regs = (
          t as unknown as { registrations: Array<{ team: { id: string; name: string } }> }
        ).registrations;
        const initial = regs.map((r, idx) => ({
          teamId: r.team.id,
          teamName: r.team.name,
          placement: idx + 1,
          kills: 0,
        }));
        setScores(initial);
      }
      return t;
    },
  });

  const submitResultsMutation = useMutation({
    mutationFn: async () => {
      if (!proofFile) {
        throw new Error('Screenshot proof is required to submit match results');
      }

      // Check duplicate placements
      const placements = new Set(scores.map((s) => s.placement));
      if (placements.size !== scores.length) {
        throw new Error(
          'Duplicate placements detected! Every squad must have a unique rank (1-16).',
        );
      }

      const formData = new FormData();
      formData.append('proof', proofFile);
      formData.append(
        'results',
        JSON.stringify(
          scores.map((s) => ({
            teamId: s.teamId,
            placement: Number(s.placement),
            kills: Number(s.kills),
          })),
        ),
      );

      return apiRequest(`/matches/${selectedMatchId}/results`, {
        method: 'POST',
        data: formData,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tournament', slug] });
      queryClient.invalidateQueries({ queryKey: ['scoreboard'] });
      navigate(`/tournaments/${slug}`);
    },
    onError: (err: { message?: string }) => {
      setError(err.message ?? 'Submission failed');
    },
  });

  const handleScoreChange = (teamId: string, field: 'placement' | 'kills', value: number) => {
    setScores((prev) => prev.map((s) => (s.teamId === teamId ? { ...s, [field]: value } : s)));
  };

  const calculatePreviewPoints = (placement: number, kills: number) => {
    const matrix: Record<number, number> = { 1: 15, 2: 12, 3: 10, 4: 8, 5: 6, 6: 4, 7: 2, 8: 1 };
    const placePts = matrix[placement] ?? 0;
    return placePts + kills;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="text-2xl font-black text-white">Enter Official Match Results</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Upload in-game standings screenshot proof and record squad placements and kills.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-950/50 border border-red-800 text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Match Selector & Proof Upload */}
      <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-900/60 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Select Match Round
            </label>
            <select
              value={selectedMatchId}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-200"
            >
              {tournament?.matches?.map((m) => (
                <option key={m.id} value={m.id}>
                  Match #{m.matchNumber} — {m.mapName} ({m.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              In-Game Screenshot Proof
            </label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              required
              onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-300 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-zinc-800 file:text-zinc-300 file:text-xs"
            />
          </div>
        </div>
      </div>

      {/* Squad Scoring Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden shadow-xl">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/90 text-zinc-400 font-semibold uppercase">
              <th className="py-3 px-4">Squad Name</th>
              <th className="py-3 px-3 w-28">Placement (1-16)</th>
              <th className="py-3 px-3 w-28">Kills</th>
              <th className="py-3 px-4 text-right">Points Preview</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {scores.map((s) => {
              const pts = calculatePreviewPoints(s.placement, s.kills);

              return (
                <tr key={s.teamId} className="hover:bg-zinc-800/30">
                  <td className="py-3 px-4 font-semibold text-zinc-200">{s.teamName}</td>
                  <td className="py-3 px-3">
                    <input
                      type="number"
                      min={1}
                      max={16}
                      value={s.placement}
                      onChange={(e) =>
                        handleScoreChange(s.teamId, 'placement', Number(e.target.value))
                      }
                      className="w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-center font-bold text-amber-400"
                    />
                  </td>
                  <td className="py-3 px-3">
                    <input
                      type="number"
                      min={0}
                      value={s.kills}
                      onChange={(e) => handleScoreChange(s.teamId, 'kills', Number(e.target.value))}
                      className="w-20 bg-zinc-950 border border-zinc-800 rounded px-2 py-1 text-center font-medium text-red-400"
                    />
                  </td>
                  <td className="py-3 px-4 text-right font-black text-sm text-zinc-100">
                    {pts} pts
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="p-4 bg-zinc-950/80 border-t border-zinc-800 flex items-center justify-between">
          <span className="text-[11px] text-zinc-400">
            Results, proof, and point tallies will be saved in 1 atomic database transaction.
          </span>
          <button
            onClick={() => submitResultsMutation.mutate()}
            disabled={submitResultsMutation.isPending || !proofFile}
            className="px-6 py-2.5 rounded-xl bg-amber-500 text-zinc-950 text-xs font-bold hover:bg-amber-400 disabled:opacity-50 transition"
          >
            {submitResultsMutation.isPending
              ? 'Verifying & Saving...'
              : 'Confirm & Publish Standings'}
          </button>
        </div>
      </div>
    </div>
  );
}
