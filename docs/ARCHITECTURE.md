# FinalCircle — Architecture & System Design

## 1. System Overview

```mermaid
graph TD
    User["Web Browser / Client (React 18 + Vite)"]
    Admin["Admin Panel / Organizer Dashboard"]

    subgraph Server ["Node.js / Express Backend"]
        API["Express REST API (Routes & Controllers)"]
        Service["Service Layer (Business Logic)"]
        WS["Socket.io Real-Time Server"]
        Storage["storage.ts (Disk / Cloud Abstraction)"]
        Middleware["Security & Auth Middleware (JWT, Roles, Zod, Rate Limit)"]
    end

    subgraph Data ["Persistence & Files"]
        DB[("PostgreSQL Database (Prisma ORM)")]
        Uploads[("Local Disk /uploads (Proofs & Banners)")]
    end

    User -->|HTTP Requests| API
    Admin -->|HTTP Requests| API
    API --> Middleware
    Middleware --> Service
    Service -->|ACID Transactions| DB
    Service -->|Save Screenshot| Storage
    Storage --> Uploads
    Service -->|Emit Verified Events| WS
    WS -->|WebSocket Push| User
```

---

## 2. Monorepo Structure

```
finalcircle/
├── .github/
│   └── workflows/ci.yml         # GitHub Actions CI pipeline
├── client/                      # Frontend Vite + React 18 SPA
│   ├── src/
│   │   ├── api/                 # API client utilities (Axios / Fetch)
│   │   ├── components/          # Reusable UI components (Navbar, Scoreboard, etc.)
│   │   ├── context/             # Global AuthContext & token management
│   │   ├── hooks/               # Custom hooks (e.g. useCountdown)
│   │   ├── lib/                 # Utilities (api client, socket instance, cn)
│   │   ├── pages/               # 11 Dedicated Application Views
│   │   └── App.tsx              # React Router v6 routing declarations
│   └── package.json
├── server/                      # Backend Express 5 REST API & WebSockets
│   ├── prisma/
│   │   ├── schema.prisma        # 14 Relational Models with constraints
│   │   ├── migrations/          # Versioned SQL migrations (DDL + check constraints)
│   │   └── seed.ts              # Realistic esports test seed data
│   ├── src/
│   │   ├── modules/             # Feature Modules (Routes, Controller, Service, Schemas)
│   │   │   ├── auth/            # Registration, login, token refresh
│   │   │   ├── teams/           # Squad creation & roster management
│   │   │   ├── organizations/   # Org verification & multi-tenant permissions
│   │   │   ├── tournaments/     # Tournament discovery, creation & publishing
│   │   │   ├── registrations/   # Squad snapshot registrations & approvals
│   │   │   ├── matches/         # Scheduling, status machine & room credentials
│   │   │   ├── results/         # Atomic submission, proof upload & audit log
│   │   │   ├── commentary/      # Real-time caster commentary feed
│   │   │   ├── reports/         # Content moderation & abuse reporting
│   │   │   └── admin/           # Platform administration & verification
│   │   ├── middleware/          # auth, roles, validate, errorHandler, rateLimit
│   │   ├── sockets/             # Socket.io server & event emitter
│   │   └── lib/                 # storage, points, ranking, prisma, logger, jwt
│   ├── tests/                   # 10 Vitest Unit & Integration test suites (61 tests)
│   └── package.json
├── docs/                        # Complete technical documentation suite
├── PROJECT.md                   # Core product brief & engineering invariants
└── README.md                    # Repository homepage & quickstart guide
```

---

## 3. Request-Response Lifecycle

Every HTTP request traverses a strict layered architecture:

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client (React App)
    participant Rate as RateLimiter
    participant Auth as requireAuth
    participant Val as validate(Zod)
    participant Ctrl as Controller
    participant Svc as Service
    participant DB as Prisma (PostgreSQL)

    Client->>Rate: HTTP Request
    Rate->>Auth: Pass (if under limit)
    Auth->>Val: Verify Bearer JWT & user status
    Val->>Ctrl: Validate body/params against schema
    Ctrl->>Svc: Call business method
    Svc->>DB: Perform queries & atomic transactions
    DB-->>Svc: Return entities
    Svc-->>Ctrl: Return processed data
    Ctrl-->>Client: HTTP JSON Response (200 / 201)
```

---

## 4. Role & Permission Matrix

FinalCircle implements Role-Based Access Control (RBAC) at two levels: **System Roles** (`UserRole`) and **Tenant-Scoped Roles** (`OrgMemberRole`, `TeamMemberRole`).

| Role                    | Scope             | Key Capabilities & Boundaries                                                                                                     |
| :---------------------- | :---------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| **Visitor**             | Public            | Browse public tournaments, search events, use Watch Live, view real-time scoreboards. Cannot register teams or host events.       |
| **User**                | Platform          | Create and manage teams, self-host up to 3 active tournaments, report violations.                                                 |
| **Team Captain**        | Team              | Manage team roster (up to 6 members), register squad snapshots for tournaments, access room credentials once released.            |
| **Self-Host Organizer** | Owned Tournaments | Manage only their own tournaments. Strictly prohibited from setting entry fees or prize pools.                                    |
| **Organization Owner**  | Organization      | Full administrative control over their verified organization's tournaments, matches, staff rosters, and announcements.            |
| **Scorekeeper**         | Organization      | Submit match results with screenshot proof, update match status (UPCOMING -> LIVE), edit results with mandatory reason for audit. |
| **Commentator**         | Organization      | Post live text commentary broadcasts for ongoing organization matches. Cannot modify scores or schedule.                          |
| **Platform Admin**      | Global            | Review and verify/reject organization applications, resolve user reports, ban offending accounts, cancel fraudulent tournaments.  |

---

## 5. Real-Time WebSocket Architecture

- **Engine**: Socket.io server mounted alongside Express on the same Node.js HTTP server.
- **Room Strategy**: Clients join channel `tournament:<tournamentId>` when viewing a tournament.
- **Event Flow**: Sockets are **read-only** for clients. Clients cannot emit arbitrary game state. Sockets only broadcast what the backend service commits and verifies:

```mermaid
sequenceDiagram
    autonumber
    actor Scorekeeper
    participant API as /matches/:id/results
    participant Svc as ResultsService
    participant DB as PostgreSQL
    participant WS as Socket.io Server
    actor Viewers as Connected Viewers (Phones / Browsers)

    Scorekeeper->>API: POST results + Screenshot proof
    API->>Svc: Validate staff permissions
    Svc->>DB: Save in 1 Transaction (Results + Proof + Audit)
    DB-->>Svc: Commit OK
    Svc->>WS: emitSocketEvent("scoreboard:update", newScoreboard)
    WS-->>Viewers: Push updated scoreboard without page refresh
```

### Registered WebSocket Events

| Event Name            | Trigger                                      | Target Room       | Payload Description                                   |
| :-------------------- | :------------------------------------------- | :---------------- | :---------------------------------------------------- |
| `match:status`        | Organizer starts match or finalizes scores   | `tournament:<id>` | `{ matchId, matchNumber, status }`                    |
| `scoreboard:update`   | Transaction saves and computes match results | `tournament:<id>` | `{ tournamentId, scoreboard: TeamScoreboardEntry[] }` |
| `commentary:new`      | Commentator posts live text update           | `tournament:<id>` | `{ id, authorName, text, createdAt }`                 |
| `announcement:update` | Organizer pins new tournament announcement   | `tournament:<id>` | `{ pinnedAnnouncement }`                              |

---

## 6. Points & Ranking Algorithms (Pure Functions)

### 6.1 Match Points Calculation (`server/src/lib/points.ts`)

```ts
export function calculateMatchPoints(
  placement: number,
  kills: number,
  config: PointsConfig = DEFAULT_POINTS_CONFIG,
): MatchScoreResult {
  const placementPoints = config.placements[String(placement)] ?? 0;
  const killPoints = Math.max(0, kills) * (config.killPoints ?? 1);
  return {
    placementPoints,
    killPoints,
    totalPoints: placementPoints + killPoints,
  };
}
```

### 6.2 Scoreboard Ranking & 5-Tier Tie-Breaker Engine (`server/src/lib/ranking.ts`)

```ts
export function rankTeams(entries: TeamScoreboardEntry[]): RankedScoreboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    // 1. Total points (descending)
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    // 2. Chicken Dinners / 1st place wins (descending)
    if (b.firstPlaceWins !== a.firstPlaceWins) return b.firstPlaceWins - a.firstPlaceWins;
    // 3. Placement points (descending)
    if (b.totalPlacementPoints !== a.totalPlacementPoints)
      return b.totalPlacementPoints - a.totalPlacementPoints;
    // 4. Total kills (descending)
    if (b.totalKills !== a.totalKills) return b.totalKills - a.totalKills;
    // 5. Best placement in last match (ascending: lower placement number is better)
    return a.lastMatchPlacement - b.lastMatchPlacement;
  });

  return sorted.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}
```

---

## 7. File Storage Abstraction (`storage.ts`)

To avoid cloud vendor lock-in and enable smooth deployment migration:

- Application services and controllers interact only with the `StorageService` interface:
  ```ts
  export interface StorageService {
    saveFile(file: Express.Multer.File): Promise<string>;
    deleteFile(fileUrlOrPath: string): Promise<void>;
    getFileUrl(relativePath: string): string;
  }
  ```
- In local development, `LocalDiskStorage` handles saving files to `uploads/` (git-ignored).
- When transitioning to cloud deployment (Step 7), `storage.ts` can be swapped to AWS S3, Cloudflare R2, or Cloudinary without altering any controller or service code.
