# FinalCircle — Local Setup & Configuration Guide

This guide walks through configuring and running FinalCircle in a local development environment.

---

## 1. Prerequisites

Before starting, ensure your local development environment has the following software installed:

- **Node.js**: Version 20+ LTS (tested on Node 22). Verify with `node -v`.
- **npm**: Version 10+. Verify with `npm -v`.
- **PostgreSQL**: Version 15+ (tested on PostgreSQL 16 & 19) running locally on port `5432` or via a hosted service (such as Neon, Supabase, or AWS RDS). Verify with `psql --version`.
- **Git**: Version 2.30+.

---

## 2. Installation & Monorepo Setup

FinalCircle is configured as an npm monorepo with two primary workspaces:

- `client`: Vite + React 18 frontend application.
- `server`: Express 5 + Prisma ORM backend application.

```bash
# Clone the repository
git clone https://github.com/your-username/finalcircle.git
cd finalcircle

# Install all monorepo dependencies from the project root
npm install
```

---

## 3. Environment Configuration

Copy the provided `.env.example` templates to `.env` in both the server and client workspaces.

### Server Environment (`server/.env`)

```ini
# Server listening port
PORT=4000

# Environment mode (development, test, production)
NODE_ENV=development

# PostgreSQL connection string
# Standard format: postgresql://<user>:<password>@127.0.0.1:5432/<database>?schema=public
DATABASE_URL="postgresql://postgres:1234@127.0.0.1:5432/finalcircle?schema=public"

# JWT Token Secrets (use secure, random strings with 32+ characters)
JWT_SECRET="finalcircle_super_secure_jwt_access_secret_2026_dev_key"
JWT_REFRESH_SECRET="finalcircle_super_secure_jwt_refresh_secret_2026_dev_key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Allowed CORS origins for the frontend application
CLIENT_URL="http://localhost:5173"

# Directory for local Multer file uploads (relative or absolute path)
UPLOAD_DIR="uploads"

# Optional Pino Logger Level (fatal, error, warn, info, debug, trace)
LOG_LEVEL="info"
```

### Client Environment (`client/.env`)

```ini
# Backend API Base URL
VITE_API_URL="http://localhost:4000"

# Real-Time Socket.io Server URL
VITE_SOCKET_URL="http://localhost:4000"

# Twitch Player Embed Parent Domain
# Must match your browser domain (localhost in local development)
VITE_TWITCH_PARENT="localhost"
```

---

## 4. Database Setup (PostgreSQL & Prisma)

### 4.1 Create Database in PostgreSQL

Using `psql` or pgAdmin, create a database named `finalcircle`:

```sql
CREATE DATABASE finalcircle;
```

### 4.2 Run Prisma Migrations

Deploy the database schema, foreign keys, compound indexes, and database check constraints:

```bash
# Generate the Prisma Client types
npm --workspace=server run db:generate

# Apply migrations
npm --workspace=server run db:migrate
```

### 4.3 Seed Realistic Test Data

Populate the database with realistic BGMI esports data:

- 1 Platform Administrator (`admin@finalcircle.gg` / `password123`)
- 10 Player and Organizer Accounts
- 1 Verified Organization (Velocity Gaming) with Owner and Scorekeeper
- 6 Official Teams (GodLike, Soul, Blind, Entity, Orangutan, Revenant) with full 4-player rosters
- 1 Completed Tournament (BGMI Pro Showdown Season 1) with 3 completed matches, 18 match results, and a live tie-broken leaderboard
- 1 Open Self-Hosted Tournament (Campus Battlegrounds Cup) with registrations ready for testing

```bash
npm --workspace=server run db:seed
```

---

## 5. Running the Application

### 5.1 Run Both Server and Client Concurrently

```bash
npm run dev
```

This runs `concurrently`:

- Server API: `http://localhost:4000`
- Client Web App: `http://localhost:5173`

### 5.2 Run Workspaces Individually

```bash
# Run Express server with auto-reloading (tsx watch)
npm run dev:server

# Run Vite frontend development server
npm run dev:client
```

---

## 6. Running Tests & Quality Verification

```bash
# Run Vitest test suite across all 10 unit and integration suites (61 tests)
npm test

# Run strict TypeScript compiler verification (client and server)
npm run typecheck

# Run ESLint across entire repository
npm run lint

# Verify Prettier code style
npm run format:check

# Test production compilation (Server tsc + Client Vite build)
npm run build
```

---

## 7. Common Issues & Troubleshooting

### Issue 1: `Can't reach database server at 127.0.0.1:5432`

- **Cause**: PostgreSQL service is not started, or Windows is resolving `localhost` to IPv6 `::1` while PostgreSQL is listening on IPv4 `127.0.0.1`.
- **Fix**:
  1. Ensure the PostgreSQL service is running in Windows Services (`services.msc` -> `postgresql-x64-XX`).
  2. In `server/.env`, explicitly set `DATABASE_URL` using `127.0.0.1` instead of `localhost`.

### Issue 2: `password authentication failed for user "postgres"`

- **Cause**: Incorrect database password in `server/.env`.
- **Fix**: Update the password in `DATABASE_URL=postgresql://postgres:<your_password>@127.0.0.1:5432/finalcircle?schema=public` to match the credentials set during PostgreSQL installation.

### Issue 3: Twitch Embed Shows Blank / Blocked Screen

- **Cause**: Twitch embeds enforce strict parent domain validation via the `parent` query parameter.
- **Fix**: Ensure `VITE_TWITCH_PARENT=localhost` in `client/.env`. When deploying to production (e.g., `finalcircle.gg`), set `VITE_TWITCH_PARENT=finalcircle.gg`.

### Issue 4: Multer Uploads Fail with `ENOENT`

- **Cause**: The upload directory specified in `UPLOAD_DIR` does not exist or lacks write permissions.
- **Fix**: The backend automatically initializes `uploads/proofs` and `uploads/banners` on startup in `server/src/lib/storage.ts`. Ensure your system account has write permissions in the server working directory.
