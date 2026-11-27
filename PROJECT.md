# FinalCircle – Project Brief & Engineering Rules

By Hitesh Kumar Nag.

## 0. Rules for AI & Contributors

1. Work strictly in order:
   - Step 1: Setup
   - Step 2: Database (Prisma & PostgreSQL)
   - Step 3: Backend
   - Step 4: Frontend
   - Step 5: Integration & Tests
   - Step 6: Documentation
   - Step 7: Deploy Preparation
2. Finish and verify one step before starting the next.
3. Explain as you build. Add short comments in complex code, and provide plain-English explanations (what, why, how).
4. Use TypeScript in `strict` mode everywhere.
5. Do not add features that are not listed (no payments, no entry-fee collection, no extra games, no blockchain).
6. Never hardcode secrets. Use `.env` and a committed `.env.example`. Never commit `.env` or `uploads/`.
7. Keep business logic in service files, not in route handlers. Validate every request with Zod. Authorize on the server for every protected route.
8. Check that a package and its version exist before installing it.
9. Create and keep updated the documentation files listed in Step 6 while building, not only at the end.
10. Ask before making a big design decision not covered in this brief.

## 1. Product Definition

FinalCircle is a web platform where verified organizations and everyday players can host BGMI tournaments, stream them live, and publish automatically calculated results and leaderboards.

- **Two Organizer Modes (same engine, different limits)**:
  - **Self-hosted**: Instant self-serve setup. No entry fee or prize pool fields allowed. Optional stream link only. Capped active tournaments and teams per event.
  - **Verified organization**: Admin-verified with an official badge. Display-only entry fee and prize pool. Full stream, commentary feed, staff roles, pinned announcements. Higher limits.
- **Game Scope**: BGMI only (Battle Royale: placement + kills per team per match, summed across matches).

## 2. Tech Stack

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, React Router, TanStack Query, React Hook Form + Zod, `socket.io-client`.
- **Backend**: Node.js 20+, Express, TypeScript, Prisma ORM, Zod, JWT + bcrypt, Socket.io, Multer, helmet, cors, express-rate-limit, pino.
- **Database**: PostgreSQL (local or Neon).
- **Testing & Quality**: Vitest, Supertest, ESLint, Prettier, GitHub Actions.
- **File Storage**: Local disk via Multer behind a single `storage.ts` abstraction.

## 3. Roles & Permissions

- **Visitor**: browse public tournaments, Watch Live, view public scoreboard.
- **User**: create a team, register for tournaments, host a self-hosted tournament.
- **Team Captain**: manage roster, register the team.
- **Self-host Organizer**: manage only their own tournaments.
- **Organization Owner / Scorekeeper / Commentator**: act only inside their organization's tournaments.
- **Admin**: verify organizations, handle reports, remove tournaments, ban users.

## 4. Core Business Rules

- **Points**: Default placement points (1st: 15, 2nd: 12, 3rd: 10, 4th: 8, 5th: 6, 6th: 4, 7th: 2, 8th: 1, 9th–16th: 0) + 1 point per kill. Stored as JSON on the tournament.
- **Tie-breakers**: Total points -> 1st places -> placement points -> total kills -> best placement in last match.
- **Statuses**:
  - Tournament: `DRAFT`, `REGISTRATION_OPEN`, `ONGOING`, `COMPLETED`, `CANCELLED`
  - Match: `UPCOMING`, `LIVE`, `COMPLETED` (server-controlled)
- **Room Credentials**: Returned only to approved team members after `releaseAt`. Never in public responses or frontend code.
- **Results**: Screenshot proof required. Saved with points and audit log in a single DB transaction. Unique placement and team per match.
- **Self-Hosted Money Rule**: Reject any request with `entryFee` or `prizePool` (Zod + DB check constraint).
