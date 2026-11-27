# Setup Guide

This guide covers setting up and running FinalCircle locally.

## Prerequisites

- **Node.js** 20+ (tested on Node 22)
- **npm** 10+
- **PostgreSQL** (required starting in Step 2)

## 1. Install Dependencies

FinalCircle uses npm workspaces (`client` and `server`) managed from the root `package.json`:

```bash
npm install
```

## 2. Environment Variables

Create `.env` files from the provided `.env.example` templates. Never commit `.env` files to Git.

### Server (`server/.env`)

- `PORT` — Port for Express API (default: `4000`)
- `NODE_ENV` — `development` or `production`
- `DATABASE_URL` — PostgreSQL connection string (used in Step 2+)
- `JWT_SECRET` / `JWT_REFRESH_SECRET` — Signing secrets for auth tokens (used in Step 3+)
- `CLIENT_URL` — Allowed CORS origin for the frontend (default: `http://localhost:5173`)
- `UPLOAD_DIR` — Local directory for uploaded files (default: `uploads`, gitignored)

### Client (`client/.env`)

- `VITE_API_URL` — Backend base URL (default: `http://localhost:4000`)
- `VITE_SOCKET_URL` — Socket.io server URL (default: `http://localhost:4000`)
- `VITE_TWITCH_PARENT` — Domain passed to Twitch embed `parent` parameter (`localhost` in development)

## 3. Run Locally

Start both server and client together:

```bash
npm run dev
```

Or run them separately:

```bash
npm run dev:server
npm run dev:client
```

## 4. Verify Setup

- Backend health endpoint: `GET http://localhost:4000/health`
- Frontend page: `http://localhost:5173`
- Typecheck, lint, and formatting:
  ```bash
  npm run typecheck
  npm run lint
  npm run format:check
  ```
