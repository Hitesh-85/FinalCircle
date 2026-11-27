import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { io as ClientSocket, type Socket as ClientSocketType } from 'socket.io-client';
import type { AddressInfo } from 'net';
import { createApp } from '../src/app.js';
import { initializeSockets } from '../src/sockets/index.js';
import { emitSocketEvent } from '../src/sockets/events.js';

describe('Real-Time WebSockets Integration Tests', () => {
  let httpServer: http.Server;
  let serverUrl: string;
  let client1: ClientSocketType;
  let client2: ClientSocketType;

  const tournamentRoomId = 'test-tournament-socket-room-101';
  const otherTournamentId = 'other-tournament-socket-room-202';

  beforeAll(async () => {
    // 1. Create App and attach Socket.io server
    const app = createApp();
    httpServer = http.createServer(app);
    initializeSockets(httpServer, '*');

    // 2. Start server on dynamic port
    await new Promise<void>((resolve) => {
      httpServer.listen(0, () => {
        const addr = httpServer.address() as AddressInfo;
        serverUrl = `http://localhost:${addr.port}`;
        resolve();
      });
    });

    // 3. Connect two independent client sockets
    client1 = ClientSocket(serverUrl, { transports: ['websocket'] });
    client2 = ClientSocket(serverUrl, { transports: ['websocket'] });

    await Promise.all([
      new Promise<void>((resolve) => client1.on('connect', resolve)),
      new Promise<void>((resolve) => client2.on('connect', resolve)),
    ]);

    // Client 1 joins the tournament room
    client1.emit('join:tournament', tournamentRoomId);

    // Client 2 joins a different tournament room
    client2.emit('join:tournament', otherTournamentId);

    // Allow a small grace period for room join registration
    await new Promise((resolve) => setTimeout(resolve, 50));
  });

  afterAll(async () => {
    if (client1?.connected) client1.disconnect();
    if (client2?.connected) client2.disconnect();
    await new Promise<void>((resolve) => {
      httpServer.close(() => resolve());
    });
  });

  it('broadcasts "match:status" exclusively to clients subscribed to the tournament room', async () => {
    let client2Received = false;
    client2.once('match:status', () => {
      client2Received = true;
    });

    const receivedPayload = await new Promise<{
      matchId: string;
      matchNumber: number;
      status: string;
    }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timeout waiting for match:status')), 2000);

      client1.once('match:status', (data) => {
        clearTimeout(timer);
        resolve(data as { matchId: string; matchNumber: number; status: string });
      });

      emitSocketEvent(tournamentRoomId, 'match:status', {
        matchId: 'match-xyz',
        matchNumber: 2,
        status: 'LIVE',
      });
    });

    expect(receivedPayload).toEqual({
      matchId: 'match-xyz',
      matchNumber: 2,
      status: 'LIVE',
    });
    expect(client2Received).toBe(false);
  });

  it('broadcasts "scoreboard:update" when match results are saved', async () => {
    const mockScoreboard = [
      { rank: 1, teamTag: 'SOUL', totalPoints: 27 },
      { rank: 2, teamTag: 'GODL', totalPoints: 21 },
    ];

    const receivedPayload = await new Promise<{
      scoreboard: Array<{ rank: number; teamTag: string; totalPoints: number }>;
    }>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Timeout waiting for scoreboard:update')),
        2000,
      );

      client1.once('scoreboard:update', (data) => {
        clearTimeout(timer);
        resolve(
          data as {
            scoreboard: Array<{ rank: number; teamTag: string; totalPoints: number }>;
          },
        );
      });

      emitSocketEvent(tournamentRoomId, 'scoreboard:update', {
        tournamentId: tournamentRoomId,
        scoreboard: mockScoreboard,
      });
    });

    expect(receivedPayload.scoreboard).toHaveLength(2);
    expect(receivedPayload.scoreboard[0]?.teamTag).toBe('SOUL');
  });

  it('broadcasts "commentary:new" live updates to room spectators', async () => {
    const receivedPayload = await new Promise<{
      id: string;
      authorName: string;
      text: string;
      createdAt: string;
    }>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Timeout waiting for commentary:new')), 2000);

      client1.once('commentary:new', (data) => {
        clearTimeout(timer);
        resolve(data as { id: string; authorName: string; text: string; createdAt: string });
      });

      emitSocketEvent(tournamentRoomId, 'commentary:new', {
        id: 'comm-1',
        authorName: 'Official Caster',
        text: 'Clutch 1v3 grenade by Goblin to secure the Chicken Dinner!',
        createdAt: new Date().toISOString(),
      });
    });

    expect(receivedPayload.text).toContain('Clutch 1v3');
  });

  it('broadcasts "announcement:update" to all room participants', async () => {
    const receivedPayload = await new Promise<{ pinnedAnnouncement: string }>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('Timeout waiting for announcement:update')),
        2000,
      );

      client1.once('announcement:update', (data) => {
        clearTimeout(timer);
        resolve(data as { pinnedAnnouncement: string });
      });

      emitSocketEvent(tournamentRoomId, 'announcement:update', {
        pinnedAnnouncement: 'Match 3 map is Miramar. Room ID releases in 10 minutes.',
      });
    });

    expect(receivedPayload.pinnedAnnouncement).toContain('Miramar');
  });
});
