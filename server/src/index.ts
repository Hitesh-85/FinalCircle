import 'dotenv/config';
import http from 'http';
import { createApp } from './app.js';
import { initializeSockets } from './sockets/index.js';
import { logger } from './lib/logger.js';
import { env } from './lib/env.js';

const app = createApp();
const server = http.createServer(app);

// Initialize real-time Socket.io server
initializeSockets(server, env.CLIENT_URL);

server.listen(env.PORT, () => {
  logger.info(`FinalCircle API & WebSockets server listening on http://localhost:${env.PORT}`);
});
