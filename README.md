# FinalCircle

FinalCircle is a BGMI (Battlegrounds Mobile India) tournament platform where verified organizations and everyday players can host tournaments, stream matches live, and publish automatically calculated results and leaderboards.

> **Current Status:** Step 1 (Project Setup) complete.

## Problem & Solution

- **Problem:** Small and mid-size BGMI tournaments often run on WhatsApp and Discord. Results are typed into spreadsheets by hand, there is no trusted public scoreboard, viewers have no single place to watch, and college or local groups lack an easy way to host events.
- **Solution:** One platform where an organizer creates a tournament, teams register, matches go live with an embedded YouTube or Twitch stream, and results become a verified, always up-to-date leaderboard.

## Tech Stack

- **Frontend:** React 18, Vite, TypeScript (strict), Tailwind CSS + shadcn/ui (Step 4), React Router, TanStack Query, React Hook Form + Zod, `socket.io-client`.
- **Backend:** Node.js, Express, TypeScript (strict), Prisma ORM, Zod, JWT + bcrypt, Socket.io, Multer, helmet, cors, express-rate-limit, pino.
- **Database:** PostgreSQL (local or Neon).
- **Quality & CI:** ESLint, Prettier, Vitest, Supertest, GitHub Actions.

## Quick Start (Step 1)

1. Install dependencies from the repository root:
   ```bash
   npm install
   ```
2. Copy environment templates if not already present:
   - `server/.env.example` -> `server/.env`
   - `client/.env.example` -> `client/.env`
3. Start both apps in development mode:
   ```bash
   npm run dev
   ```
   - Backend health check: `http://localhost:4000/health`
   - Frontend app: `http://localhost:5173`

## Available Scripts

- `npm run dev` — Run both `server` and `client` concurrently.
- `npm run dev:server` — Run only the Express server (`tsx watch`).
- `npm run dev:client` — Run only the Vite React client.
- `npm run build` — Build both `server` and `client`.
- `npm run typecheck` — Run `tsc --noEmit` on both workspaces.
- `npm run lint` — Run ESLint across the repository.
- `npm run format` / `npm run format:check` — Format or check formatting with Prettier.

## Documentation

- [PROJECT.md](./PROJECT.md) — Project brief and engineering rules
- [docs/SETUP.md](./docs/SETUP.md) — Installation, environment variables, and running instructions
