import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Sparkles, ArrowRight, Swords } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Tournament } from '../components/types';
import { TournamentCard } from '../components/TournamentCard';

export function HomePage() {
  const { data: tournamentsData, isLoading } = useQuery({
    queryKey: ['tournaments', 'home'],
    queryFn: () => apiRequest<{ data: Tournament[] }>('/tournaments?limit=8'),
  });

  const tournaments = tournamentsData?.data ?? [];
  const liveTournaments = tournaments.filter(
    (t) => t.status === 'ONGOING' || t.matches?.some((m) => m.status === 'LIVE'),
  );

  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-b from-zinc-900/90 via-zinc-950 to-zinc-950 p-6 sm:p-12 shadow-2xl">
        <div className="relative z-10 max-w-2xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>The Competitive BGMI Battle Royale Arena</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-white leading-tight">
            Host, Compete, and Watch <span className="text-amber-500">Live BGMI</span> Tournaments.
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
            Eliminate WhatsApp spreadsheets and Discord chaos. Automated points calculation,
            official 5-tier tie-breakers, verified leaderboards, and instant YouTube & Twitch
            streaming.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/tournaments"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-amber-500 text-zinc-950 hover:bg-amber-400 shadow-lg shadow-amber-500/20 transition"
            >
              <span>Explore Tournaments</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/host"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-zinc-900 border border-zinc-700 text-zinc-100 hover:bg-zinc-800 transition"
            >
              <Swords className="w-4 h-4 text-amber-500" />
              <span>Host Tournament</span>
            </Link>
          </div>
        </div>

        {/* Hero Background Glow */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* Live Now Strip (If active live tournaments exist) */}
      {liveTournaments.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
              <h2 className="text-lg font-black text-white tracking-wide uppercase">Live Now</h2>
            </div>
            <span className="text-xs text-red-400 font-semibold">Streaming Match In Progress</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {liveTournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Tournaments */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-zinc-100">Upcoming Tournaments</h2>
          <Link
            to="/tournaments"
            className="text-xs font-semibold text-amber-500 hover:text-amber-400 transition"
          >
            View All →
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 rounded-xl bg-zinc-900 animate-pulse border border-zinc-800"
              />
            ))}
          </div>
        ) : tournaments.length === 0 ? (
          <div className="p-8 text-center bg-zinc-900/40 rounded-xl border border-zinc-800">
            <p className="text-zinc-400 text-sm">No tournaments scheduled right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {tournaments.map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        )}
      </section>

      {/* Host CTA Banner */}
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-zinc-100">
            Are you a college club or esports clan?
          </h3>
          <p className="text-xs text-zinc-400 max-w-xl">
            Host your custom BGMI tournament in minutes with our self-serve host tier. Real-time
            standings, zero entry fees, zero hassle.
          </p>
        </div>
        <Link
          to="/host"
          className="shrink-0 px-6 py-3 rounded-xl text-sm font-bold bg-amber-500 text-zinc-950 hover:bg-amber-400 transition"
        >
          Create Free Tournament
        </Link>
      </section>
    </div>
  );
}
