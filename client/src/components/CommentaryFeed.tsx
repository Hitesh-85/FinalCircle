import React, { useEffect, useState } from 'react';
import { MessageSquare } from 'lucide-react';
import { getSocket } from '../lib/socket';
import { apiRequest } from '../lib/api';

interface CommentaryItem {
  id: string;
  matchId: string;
  text: string;
  author: string | { displayName: string };
  createdAt: string;
}

export function CommentaryFeed({
  tournamentId,
  matchId,
}: {
  tournamentId: string;
  matchId?: string;
}) {
  const [posts, setPosts] = useState<CommentaryItem[]>([]);

  useEffect(() => {
    if (!matchId) return;

    // Fetch initial commentary history
    apiRequest<{ data: CommentaryItem[] }>(`/matches/${matchId}/commentary`)
      .then((res) => {
        setPosts(res.data);
      })
      .catch(() => {});

    // Listen to real-time commentary updates
    const socket = getSocket();
    socket.emit('join:tournament', tournamentId);

    const handleNewCommentary = (item: CommentaryItem) => {
      if (item.matchId === matchId) {
        setPosts((prev) => [item, ...prev]);
      }
    };

    socket.on('commentary:new', handleNewCommentary);

    return () => {
      socket.off('commentary:new', handleNewCommentary);
    };
  }, [tournamentId, matchId]);

  if (!matchId) {
    return (
      <div className="p-6 text-center text-zinc-500 text-xs">
        Select an ongoing match to view live commentary.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 space-y-3">
      <div className="flex items-center gap-2 text-zinc-200 text-sm font-semibold border-b border-zinc-800 pb-2">
        <MessageSquare className="w-4 h-4 text-amber-500" />
        <span>Live Commentary Feed</span>
      </div>

      <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
        {posts.length === 0 ? (
          <p className="text-zinc-500 text-xs py-4 text-center">
            No commentary posted yet for this match.
          </p>
        ) : (
          posts.map((post) => {
            const authorName =
              typeof post.author === 'string' ? post.author : post.author.displayName;
            const time = new Date(post.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <div
                key={post.id}
                className="p-2.5 rounded-lg bg-zinc-950/60 border border-zinc-800/80 text-xs space-y-1"
              >
                <div className="flex items-center justify-between text-zinc-400">
                  <span className="font-semibold text-amber-400">{authorName}</span>
                  <span className="text-[10px] text-zinc-500">{time}</span>
                </div>
                <p className="text-zinc-200 leading-relaxed">{post.text}</p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
