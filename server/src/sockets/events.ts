import type { Server as SocketIOServer } from 'socket.io';

let ioInstance: SocketIOServer | null = null;

export function setSocketServer(io: SocketIOServer): void {
  ioInstance = io;
}

export type SocketEventName =
  'match:status' | 'scoreboard:update' | 'commentary:new' | 'announcement:update';

/**
 * Server-controlled socket emitter.
 * Broadcasts verified events to clients subscribed to a tournament room.
 */
export function emitSocketEvent(tournamentId: string, event: SocketEventName, data: unknown): void {
  if (!ioInstance) {
    return;
  }
  ioInstance.to(`tournament:${tournamentId}`).emit(event, data);
}
