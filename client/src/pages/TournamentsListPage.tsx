import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, MapPin, Trophy } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { Tournament } from '../components/types';
import { TournamentCard } from '../components/TournamentCard';

export function TournamentsListPage() {
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');
  const [status, setStatus] = useState<string>('');
  const [hostType, setHostType] = useState<string>('');

  const queryParams = new URLSearchParams();
  if (search) queryParams.set('search', search);
  if (city) queryParams.set('city', city);
  if (status) queryParams.set('status', status);
  if (hostType) queryParams.set('hostType', hostType);

  const { data, isLoading } = useQuery({
    queryKey: ['tournaments', search, city, status, hostType],
    queryFn: () => apiRequest<{ data: Tournament[] }>(`/tournaments?${queryParams.toString()}`),
  });

  const tournaments = data?.data ?? [];

  return (
    <div className="space-y-8 pb-16">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-white">BGMI Tournaments</h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Discover verified clan battles, collegiate cups, and live community showdowns.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-xl border border-zinc-800 bg-zinc-900/60 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search tournament..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* City */}
          <div className="relative">
            <MapPin className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Filter by city (e.g. Mumbai)"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Status */}
          <div>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-amber-500"
            >
              <option value="">All Statuses</option>
              <option value="REGISTRATION_OPEN">Registration Open</option>
              <option value="ONGOING">Ongoing</option>
              <option value="COMPLETED">Completed</option>
            </select>
          </div>

          {/* Tier */}
          <div>
            <select
              value={hostType}
              onChange={(e) => setHostType(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-amber-500"
            >
              <option value="">All Organizer Tiers</option>
              <option value="ORGANIZATION">Verified Organizations</option>
              <option value="SELF_HOSTED">Community / Self-Hosted</option>
            </select>
          </div>
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 rounded-xl bg-zinc-900 animate-pulse border border-zinc-800"
            />
          ))}
        </div>
      ) : tournaments.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-zinc-800 bg-zinc-900/30">
          <Trophy className="w-10 h-10 text-zinc-600 mx-auto mb-2" />
          <h3 className="text-sm font-semibold text-zinc-300">No tournaments found</h3>
          <p className="text-xs text-zinc-500 mt-1">
            Try relaxing your search filters or check back later.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tournaments.map((t) => (
            <TournamentCard key={t.id} tournament={t} />
          ))}
        </div>
      )}
    </div>
  );
}
