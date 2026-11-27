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

## 2. Request-Response Lifecycle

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

## 3. Real-Time WebSocket Architecture

- **Engine**: Socket.io server integrated with the Node.js HTTP server.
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

---

## 4. File Storage Abstraction (`storage.ts`)

To avoid cloud vendor lock-in and enable smooth deployment migration:

- Application services and controllers only interact with the `StorageService` interface:
  ```ts
  interface StorageService {
    saveFile(file: Express.Multer.File): Promise<string>;
    deleteFile(fileUrlOrPath: string): Promise<void>;
    getFileUrl(relativePath: string): string;
  }
  ```
- In Step 3, `LocalDiskStorage` stores files in `uploads/` (git-ignored).
- In Step 7 (Deploy preparation), this implementation can be swapped to AWS S3, Cloudflare R2, or Cloudinary by updating **only** `src/lib/storage.ts`.
