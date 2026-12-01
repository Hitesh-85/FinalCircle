import { Server as SocketIOServer } from 'socket.io';
import type { Server as HttpServer } from 'http';
import { setSocketServer } from './events.js';
import { logger } from '../lib/logger.js';
import { parseAllowedOrigins } from '../app.js';

export function initializeSockets(httpServer: HttpServer, clientUrl: string): SocketIOServer {
  const allowedOrigins = parseAllowedOrigins(clientUrl);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins.includes('*') ? '*' : allowedOrigins,
      credentials: true,
    },
  });

  setSocketServer(io);

  io.on('connection', (socket) => {
    logger.debug({ socketId: socket.id }, 'Socket client connected');

    // Client joins a tournament room to receive live scoreboard, match status, and commentary
    socket.on('join:tournament', (tournamentId: string) => {
      if (typeof tournamentId === 'string' && tournamentId.trim()) {
        const room = `tournament:${tournamentId.trim()}`;
        socket.join(room);
        logger.debug({ socketId: socket.id, room }, 'Socket joined tournament room');
      }
    });

    socket.on('leave:tournament', (tournamentId: string) => {
      if (typeof tournamentId === 'string' && tournamentId.trim()) {
        const room = `tournament:${tournamentId.trim()}`;
        socket.leave(room);
        logger.debug({ socketId: socket.id, room }, 'Socket left tournament room');
      }
    });

    socket.on('disconnect', () => {
      logger.debug({ socketId: socket.id }, 'Socket disconnected');
    });
  });

  return io;
}
