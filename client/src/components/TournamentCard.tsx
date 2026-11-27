import { Link } from 'react-router-dom';
import { Calendar, Users, MapPin, BadgeCheck, Radio, Play } from 'lucide-react';
import type { Tournament } from './types';
import { formatDate } from '../lib/utils';
import { MatchStatusBadge } from './MatchStatusBadge';

export function TournamentCard({ tournament }: { tournament: Tournament }) {
  const isOrg = tournament.hostType === 'ORGANIZATION';
  const isVerified = tournament.organization?.status === 'VERIFIED';
  const hasLiveMatch = tournament.matches?.some((m) => m.status === 'LIVE');
  const isCompleted = tournament.status === 'COMPLETED';

  return (
    <div className="group relative flex flex-col rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900/60 hover:border-zinc-700 transition duration-300 hover:shadow-xl hover:shadow-black/50">
      {/* Banner / Poster */}
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-zinc-950">
        {tournament.bannerUrl ? (
          <img
            src={tournament.bannerUrl}
            alt={tournament.title}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950/30">
            <span className="text-3xl font-black text-zinc-800 tracking-wider">BGMI</span>
          </div>
        )}

        {/* Status Badge */}
        <div className="absolute top-2.5 left-2.5">
          {hasLiveMatch ? (
            <MatchStatusBadge status="LIVE" />
          ) : (
            <MatchStatusBadge
              status={tournament.status === 'REGISTRATION_OPEN' ? 'UPCOMING' : tournament.status}
            />
          )}
        </div>

        {/* Watch Live or Replay Pill */}
        {hasLiveMatch ? (
          <Link
            to={`/tournaments/${tournament.slug}/live`}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-600 text-white shadow-lg hover:bg-red-500 transition"
          >
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Watch Live</span>
          </Link>
        ) : isCompleted && tournament.replayUrl ? (
          <a
            href={tournament.replayUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-zinc-800/90 text-zinc-200 hover:bg-zinc-700 transition"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Replay</span>
          </a>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
        <div>
          {/* Host Tag */}
          <div className="flex items-center gap-1.5 text-xs text-zinc-400 mb-1.5">
            {isOrg ? (
              <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                {isVerified && <BadgeCheck className="w-3.5 h-3.5 text-amber-400" />}
                {tournament.organization?.name ?? 'Organization'}
              </span>
            ) : (
              <span className="text-zinc-400">
                Host: {tournament.hostUser?.displayName ?? 'Community'}
              </span>
            )}
          </div>

          {/* Title */}
          <Link to={`/tournaments/${tournament.slug}`}>
            <h3 className="font-bold text-base text-zinc-100 hover:text-amber-400 transition line-clamp-1">
              {tournament.title}
            </h3>
          </Link>
        </div>

        {/* Metadata stats */}
        <div className="grid grid-cols-2 gap-2 text-xs text-zinc-400 pt-2 border-t border-zinc-800/80">
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            <span className="truncate">{formatDate(tournament.startsAt)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-zinc-500" />
            <span>
              {tournament._count?.registrations ?? 0} / {tournament.maxTeams} Teams
            </span>
          </div>

          {tournament.city && (
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-zinc-500" />
              <span className="truncate">{tournament.city}</span>
            </div>
          )}

          {isOrg && tournament.prizePool && tournament.prizePool > 0 ? (
            <div className="text-amber-400 font-semibold">
              ₹{tournament.prizePool.toLocaleString('en-IN')} Prize
            </div>
          ) : (
            <div className="text-zinc-500 font-medium">Free Entry</div>
          )}
        </div>
      </div>
    </div>
  );
}
