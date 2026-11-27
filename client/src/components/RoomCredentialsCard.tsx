import React, { useState } from 'react';
import { Lock, Unlock, Copy, Check, ShieldAlert } from 'lucide-react';
import { CountdownTimer } from './CountdownTimer';

interface RoomCredentialsProps {
  roomId?: string;
  roomPassword?: string;
  releaseAt: string | Date;
  isApprovedMember: boolean;
  onRefresh?: () => void;
}

export function RoomCredentialsCard({
  roomId,
  roomPassword,
  releaseAt,
  isApprovedMember,
  onRefresh,
}: RoomCredentialsProps) {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedPass, setCopiedPass] = useState(false);

  const isReleased = new Date(releaseAt).getTime() <= Date.now();

  const handleCopy = (text: string, type: 'id' | 'pass') => {
    navigator.clipboard.writeText(text);
    if (type === 'id') {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } else {
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 2000);
    }
  };

  if (!isApprovedMember) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 flex items-start gap-3.5">
        <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-semibold text-zinc-200">Room Credentials Protected</h4>
          <p className="text-xs text-zinc-400">
            Room ID and password are only accessible to team members whose registrations have been
            approved by the organizer.
          </p>
        </div>
      </div>
    );
  }

  if (!isReleased || !roomId) {
    return (
      <div className="rounded-xl border border-amber-900/60 bg-amber-950/20 p-5 space-y-3">
        <div className="flex items-center gap-2.5 text-amber-400 font-semibold text-sm">
          <Lock className="w-4 h-4" />
          <span>Room Credentials Locked</span>
        </div>
        <p className="text-xs text-zinc-300">
          The credentials will be revealed automatically once the organizer unlocks the room:
        </p>
        <div className="text-lg">
          <CountdownTimer targetDate={releaseAt} onExpire={onRefresh} />
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-emerald-800/80 bg-emerald-950/20 p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
          <Unlock className="w-4 h-4" />
          <span>Room Credentials Unlocked</span>
        </div>
        <span className="text-[10px] text-zinc-500 uppercase tracking-wider">Approved Squad</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 bg-zinc-900/90 rounded-lg border border-zinc-800 flex items-center justify-between">
          <div>
            <span className="block text-[11px] text-zinc-400 font-medium uppercase">Room ID</span>
            <span className="font-mono text-base font-bold text-zinc-100">{roomId}</span>
          </div>
          <button
            onClick={() => handleCopy(roomId, 'id')}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
            title="Copy Room ID"
          >
            {copiedId ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>

        <div className="p-3 bg-zinc-900/90 rounded-lg border border-zinc-800 flex items-center justify-between">
          <div>
            <span className="block text-[11px] text-zinc-400 font-medium uppercase">Password</span>
            <span className="font-mono text-base font-bold text-zinc-100">{roomPassword}</span>
          </div>
          <button
            onClick={() => handleCopy(roomPassword ?? '', 'pass')}
            className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition"
            title="Copy Password"
          >
            {copiedPass ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
