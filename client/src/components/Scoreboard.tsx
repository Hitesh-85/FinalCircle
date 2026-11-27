import { Trophy, Flame } from 'lucide-react';
import type { ScoreboardTeamEntry } from './types';

export function Scoreboard({ scoreboard }: { scoreboard: ScoreboardTeamEntry[] }) {
  if (!scoreboard || scoreboard.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <Trophy className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
        <p className="text-zinc-400 font-medium">No match results published yet</p>
        <p className="text-xs text-zinc-500 mt-1">
          Scores will appear in real-time as matches finish.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 shadow-lg backdrop-blur">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/90 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              <th className="py-3 px-3 w-12 text-center">#</th>
              <th className="py-3 px-4">Squad</th>
              <th className="py-3 px-3 text-center">Matches</th>
              <th className="py-3 px-3 text-center text-amber-400" title="Chicken Dinners">
                <div className="flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>WWCD</span>
                </div>
              </th>
              <th className="py-3 px-3 text-center" title="Placement Points">
                Place Pts
              </th>
              <th className="py-3 px-3 text-center text-red-400" title="Kill Points">
                <div className="flex items-center justify-center gap-1">
                  <Flame className="w-3.5 h-3.5" />
                  <span>Kills</span>
                </div>
              </th>
              <th className="py-3 px-4 text-right font-bold text-zinc-100">Total Pts</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {scoreboard.map((team, idx) => {
              const rank = team.rank ?? idx + 1;
              const isFirst = rank === 1;
              const isSecond = rank === 2;
              const isThird = rank === 3;

              return (
                <tr
                  key={team.teamId}
                  className={`transition hover:bg-zinc-800/40 ${
                    isFirst ? 'bg-amber-950/20 font-semibold' : ''
                  }`}
                >
                  <td className="py-3.5 px-3 text-center">
                    {isFirst ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold border border-amber-500/30">
                        1
                      </span>
                    ) : isSecond ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-zinc-300/20 text-zinc-200 text-xs font-bold border border-zinc-400/30">
                        2
                      </span>
                    ) : isThird ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-700/20 text-amber-600 text-xs font-bold border border-amber-700/30">
                        3
                      </span>
                    ) : (
                      <span className="text-zinc-500 font-mono text-xs">{rank}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 font-medium text-zinc-200">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-amber-500/90 text-xs px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700">
                        {team.teamTag}
                      </span>
                      <span className="truncate max-w-[140px] sm:max-w-xs">{team.teamName}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center text-zinc-400">{team.matchesPlayed}</td>
                  <td className="py-3.5 px-3 text-center font-semibold text-amber-400">
                    {team.firstPlaceWins}
                  </td>
                  <td className="py-3.5 px-3 text-center text-zinc-400">
                    {team.totalPlacementPoints}
                  </td>
                  <td className="py-3.5 px-3 text-center font-medium text-red-400">
                    {team.totalKills}
                  </td>
                  <td className="py-3.5 px-4 text-right font-black text-base text-zinc-100">
                    {team.totalPoints}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
