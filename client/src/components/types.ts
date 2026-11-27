export interface Tournament {
  id: string;
  title: string;
  slug: string;
  description?: string;
  rules?: string;
  bannerUrl?: string;
  hostType: 'SELF_HOSTED' | 'ORGANIZATION';
  organizationId?: string;
  organization?: { id: string; name: string; status: 'PENDING' | 'VERIFIED' | 'REJECTED' };
  hostUser?: { id: string; displayName: string };
  visibility: 'PUBLIC' | 'INVITE_ONLY';
  inviteCode?: string;
  city?: string;
  startsAt: string;
  maxTeams: number;
  status: 'DRAFT' | 'REGISTRATION_OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  entryFee?: number | null;
  prizePool?: number | null;
  prizeDetails?: string | null;
  streamPlatform?: 'YOUTUBE' | 'TWITCH' | null;
  streamId?: string | null;
  replayUrl?: string | null;
  pinnedAnnouncement?: string | null;
  _count?: { registrations: number; matches: number };
  matches?: Match[];
}

export type MatchStatus = 'UPCOMING' | 'LIVE' | 'COMPLETED';

export interface Match {
  id: string;
  tournamentId: string;
  matchNumber: number;
  mapName: string;
  scheduledAt: string;
  status: MatchStatus;
  streamOverride?: string | null;
  roomCredential?: {
    roomId: string;
    roomPassword: string;
    releaseAt: string;
  };
}

export interface ScoreboardTeamEntry {
  rank?: number;
  teamId: string;
  teamName: string;
  teamTag: string;
  matchesPlayed: number;
  totalPoints: number;
  firstPlaceWins: number;
  totalPlacementPoints: number;
  totalKills: number;
  lastMatchPlacement: number;
  matchRecords?: Array<{
    matchNumber: number;
    placement: number;
    kills: number;
    placementPoints: number;
    killPoints: number;
    totalPoints: number;
  }>;
}

export interface ScoreboardData {
  tournamentId: string;
  tournamentTitle: string;
  totalMatchesCompleted: number;
  scoreboard: ScoreboardTeamEntry[];
}
