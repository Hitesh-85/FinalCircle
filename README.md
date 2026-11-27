# FinalCircle — BGMI Tournament Platform

FinalCircle is an end-to-end web platform where verified esports organizations and everyday gamers can host BGMI (Battlegrounds Mobile India) tournaments, stream matches live, securely distribute custom room credentials, and publish automatically calculated, tie-broken leaderboards in real time.

---

## 1. Problem & Solution

- **The Problem**: Small and mid-size BGMI tournaments currently run chaotically across WhatsApp groups and Discord servers. Tournament organizers manually calculate scores in Excel spreadsheets, leading to calculation disputes and delays. Viewers have no single trusted destination to watch live streams and scoreboards, and college clubs lack a structured way to host sanctioned gaming events.
- **The Solution**: A unified esports engine where organizers schedule tournaments, team captains register 4-player rosters, approved squads receive secure custom room credentials, and matches stream with embedded YouTube/Twitch broadcasts. Scorekeepers upload standings screenshots and record placements and kills; the platform computes official points, applies 5-tier tie-breakers, and pushes real-time leaderboard updates to all viewers via WebSockets without page refreshes.

---

## 2. Platform Architecture

```mermaid
graph TD
    Client["Frontend Client (React 18 + Vite + Tailwind CSS + TanStack Query)"]

    subgraph Backend ["Node.js / Express Server"]
        Router["Express REST API (Zod Validation & RBAC)"]
        Service["Domain Services (Business Logic)"]
        SocketEngine["Socket.io Real-Time Server"]
        StorageEngine["Storage Module (Local Disk / Cloud S3)"]
    end

    subgraph Database ["Persistence Layer"]
        Postgres[("PostgreSQL 16+ (Prisma ORM)")]
        Uploads[("Uploads Directory (Proofs & Banners)")]
    end

    Client -->|REST API / JWT| Router
    Router --> Service
    Service -->|Prisma Client| Postgres
    Service -->|Save Proof Screenshots| StorageEngine
    StorageEngine --> Uploads
    Service -->|Broadcast Updates| SocketEngine
    SocketEngine -->|Real-Time Push| Client
```

---

## 3. Tech Stack

- **Frontend**: React 18, Vite, TypeScript (strict mode), Tailwind CSS, shadcn/ui design primitives, React Router v6, TanStack Query (React Query), React Hook Form with Zod resolvers, Lucide React icons, and `socket.io-client`.
- **Backend**: Node.js 20, Express 5, TypeScript (strict mode), Prisma ORM, Zod, JWT (Access + Refresh tokens) with bcrypt password hashing, Socket.io, Multer file upload engine, Helmet, CORS, Express Rate Limit, and Pino structured logger.
- **Database**: PostgreSQL with native check constraints, compound unique indexes, and ACID transactions.
- **Testing & Quality**: Vitest, Supertest, ESLint 9, Prettier, and GitHub Actions CI.

---

## 4. Key Features & Organizer Tiers

| Feature                | Self-Hosted Tier (Everyday Players / Clubs) | Verified Organization Tier (Official Esports Orgs) |
| :--------------------- | :------------------------------------------ | :------------------------------------------------- |
| **Setup & Onboarding** | Instant self-serve creation                 | Admin review & verification badge                  |
| **Money Fields**       | **FORBIDDEN (Must be NULL)**                | Display-only entry fee & prize pool (info only)    |
| **Participant Limits** | Up to 16 teams per event                    | Up to 32 teams per event                           |
| **Active Event Cap**   | Maximum 3 active tournaments simultaneously | Unlimited active tournaments                       |
| **Live Features**      | Embedded YouTube/Twitch stream              | Stream + Live caster commentary + Announcements    |
| **Room Credentials**   | Time-locked release to approved captains    | Time-locked release to approved captains           |

---

## 5. Quick Start & Local Setup

### Prerequisites

- Node.js 20+ (LTS)
- npm 10+
- PostgreSQL (running locally on `127.0.0.1:5432` or cloud instance)

### Installation

```bash
# 1. Clone and install monorepo dependencies
git clone https://github.com/your-username/finalcircle.git
cd finalcircle
npm install

# 2. Configure environment files
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Setup Database (Prisma Migrations & Seed)
npm --workspace=server run db:generate
npm --workspace=server run db:migrate
npm --workspace=server run db:seed

# 4. Start both Server & Client concurrently
npm run dev
```

- **Frontend App**: `http://localhost:5173`
- **Backend API**: `http://localhost:4000`
- **Health Check**: `http://localhost:4000/health`

---

## 6. Testing & Quality Verification

```bash
# Run all 61 Unit and Integration Tests (Vitest & Supertest)
npm test

# Run strict TypeScript compiler typechecks
npm run typecheck

# Run ESLint quality checks
npm run lint

# Run Prettier code style check
npm run format:check

# Run production build (Server tsc + Client Vite)
npm run build
```

---

## 7. Documentation Index

- [PROJECT.md](./PROJECT.md) — Original project brief and non-negotiable engineering rules.
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — System design, monorepo structure, request lifecycle, and role matrix.
- [docs/DATABASE.md](./docs/DATABASE.md) — Prisma schema, Mermaid ER diagram, indexing strategy, and check constraints.
- [docs/API.md](./docs/API.md) — Complete REST API reference with request/response schemas and status codes.
- [docs/FEATURES.md](./docs/FEATURES.md) — Full feature breakdown by user role, tier comparisons, and WebSocket events.
- [docs/BUSINESS_RULES.md](./docs/BUSINESS_RULES.md) — BGMI points matrix, 5-tier tie-breakers, state machines, and money rules.
- [docs/SETUP.md](./docs/SETUP.md) — Step-by-step local setup, PostgreSQL guide, environment variables, and troubleshooting.
- [docs/INTERVIEW_NOTES.md](./docs/INTERVIEW_NOTES.md) — Technical defenses and placement interview Q&A guide.
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Future architecture: Escrow payments, BullMQ check-in, screenshot OCR, and Discord bots.
