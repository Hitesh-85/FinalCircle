# FinalCircle — Placement Interview Notes & Technical Defenses

This document is specifically crafted for final-year engineering students preparing to defend the architectural decisions, trade-offs, and design patterns of FinalCircle in software engineering placement interviews.

---

## 1. Core Architectural Questions & Trade-Offs

### Q1: Why did you choose PostgreSQL over MongoDB for a gaming tournament platform?

> **Interview Answer**:
> "Battle royale tournament engines are fundamentally defined by strict relational integrity, zero-sum constraints, and ACID transactions rather than unbounded document storage:
>
> 1. **Zero-Sum Relational Constraints**: In BGMI, only one team can finish 1st in a match, and a team can only appear once per match. PostgreSQL composite unique constraints (`UNIQUE (match_id, placement)` and `UNIQUE (match_id, team_id)`) enforce this invariant directly at the database engine level. In MongoDB, enforcing uniqueness across nested array elements requires complex application-level mutexes or locks that can fail under concurrent writes.
> 2. **Multi-Table Atomic Transactions**: When a scorekeeper submits results, the system must write 16 team placements, calculate kill points, link a screenshot proof, update match status to `COMPLETED`, and record an audit log entry. PostgreSQL guarantees ACID compliance via `prisma.$transaction`: either all records commit simultaneously or the entire operation rolls back.
> 3. **Hybrid JSON Capabilities**: Tournament scoring schemes differ across events (e.g., standard BGIS rules vs aggressive scrim rules). Instead of creating complicated normalized configuration tables with foreign keys, we store point rules as a native PostgreSQL JSON object inside `Tournament.pointsConfig`. This gives us the schema flexibility of a document database while keeping the transactional guarantees of relational storage."

---

### Q2: Why did you choose Prisma ORM instead of writing raw SQL queries?

> **Interview Answer**:
> "We selected Prisma ORM for three primary engineering advantages:
>
> 1. **End-to-End TypeScript Safety**: Prisma generates TypeScript types directly from our `schema.prisma`. If a database column name or relation changes, the TypeScript compiler immediately catches broken queries across our backend codebase during `npm run typecheck`, eliminating runtime SQL syntax errors.
> 2. **Declarative Schema Migrations**: With `prisma migrate dev`, our database schema is version-controlled in Git as immutable SQL migration files. This ensures repeatable, auditable environments across local developer laptops, GitHub Actions CI pipelines, and production staging servers.
> 3. **Protection Against SQL Injection**: Prisma uses parameterized queries by default for all CRUD operations, protecting the platform from SQL injection attacks without requiring manual sanitization."

---

### Q3: Why did you use JWT with Refresh Tokens instead of Stateful Session Cookies?

> **Interview Answer**:
> "We chose a dual-token JWT architecture (short-lived Access Token + long-lived Refresh Token) over stateful session cookies:
>
> 1. **Stateless Scalability**: In a stateful session architecture, the server must store session IDs in memory or query a centralized Redis store on every single HTTP request. With JWTs, the server cryptographically verifies the token signature using the secret key without making a database lookup on every request, allowing our API instances to scale horizontally.
> 2. **Security Trade-Off (Revocation vs Speed)**: Access tokens expire quickly (15 minutes). If an access token is intercepted, the attacker's window is minimal. Meanwhile, refresh tokens (7 days) are exchanged to issue new access tokens. When a user logs out or is banned by an admin (`isBanned: true`), the server invalidates their access on the next refresh cycle.
> 3. **Cross-Origin & Multi-Client Support**: FinalCircle's frontend and backend run on separate origins (e.g., `finalcircle.gg` vs `api.finalcircle.gg`), and we anticipate native mobile apps in future roadmap phases. Bearer authorization headers avoid third-party cookie blocking issues enforced by modern browsers."

---

### Q4: Why did you use Socket.io instead of HTTP Short Polling or Long Polling?

> **Interview Answer**:
> "In live esports broadcasting, hundreds or thousands of spectators watch simultaneous matches.
>
> 1. **Elimination of Polling Stampedes**: If 1,000 users refresh or poll an endpoint every 2 seconds to check if match results are in, the database experiences 500 queries per second of identical, redundant data.
> 2. **Sub-Millisecond Push Latency**: Socket.io maintains a persistent, full-duplex TCP WebSocket connection. When the scorekeeper clicks 'Submit Results', the server saves the data in a transaction and pushes the updated scoreboard to all connected clients in the `tournament:<id>` room within milliseconds.
> 3. **Multiplexed Rooms**: Sockets are organized into rooms (`socket.join('tournament:123')`). Spectators watching Tournament A never receive events or waste bandwidth for Tournament B.
> 4. **Read-Only Client Invariant**: To prevent cheating or state corruption, clients can never emit score data over sockets; sockets are strictly a push mechanism for verified server-side domain events."

---

### Q5: How does your 5-tier tie-breaker algorithm work, and why is it implemented as a pure function?

> **Interview Answer**:
> "Battle royale games like BGMI have complex multi-team standings where teams frequently finish with identical total points. We implement official BGMI esports tie-breaking rules strictly evaluated in this order:
>
> 1. **Total Points** (Placement Points + Kill Points).
> 2. **First-Place Finishes / Chicken Dinners** (rewarding match winners).
> 3. **Total Placement Points** (rewarding tactical survival over aggressive early frags).
> 4. **Total Kills** (rewarding elimination prowess).
> 5. **Best Placement in the Last Match** (recency tie-breaker).
>
> We implemented this in `src/lib/ranking.ts` as a **pure function** (`rankTeams`). Because pure functions have no side effects, rely on no external state, and don't make database calls:
>
> - They are completely deterministic: identical inputs always yield identical rankings.
> - They run in less than 1 millisecond.
> - They can be tested exhaustively with unit tests against edge cases (such as our 16-team realistic tournament test suite)."

---

### Q6: How does multi-tenant isolation work, and how do you prevent Organization A from tampering with Organization B?

> **Interview Answer**:
> "We enforce multi-tenant authorization through a server-side permission evaluator (`checkTournamentPermission`):
>
> 1. **BOLA/IDOR Defense**: Many applications only check if a user is logged in (`requireAuth`), which allows any logged-in user to mutate another tenant's resource if they guess the UUID. In FinalCircle, every tournament mutation route checks resource ownership before executing business logic.
> 2. **Dual-Tier Resolution**:
>    - If the tournament is `SELF_HOSTED`, the server asserts `tournament.hostUserId === req.user.id`.
>    - If the tournament is `ORGANIZATION`, the server queries `OrganizationMember` for `(tournament.organizationId, req.user.id)` and verifies the user holds an authorized staff role (`OWNER` or `SCOREKEEPER`).
> 3. **Automated Verification**: We wrote integration tests (`org-isolation.test.ts`) where User A (Owner of Org Alpha) attempts to start matches, set room credentials, and edit announcements on an Org Beta tournament. The server consistently denies access with `403 Forbidden`."

---

### Q7: How are BGMI custom room credentials secured against leaking to viewers?

> **Interview Answer**:
> "Custom room credentials (Room ID and Room Password) are highly sensitive because if leaked, unauthorized players or stream snipers will flood the in-game lobby:
>
> 1. **Schema Isolation**: Credentials are stored in a dedicated `RoomCredential` model rather than directly on `Match`. Public endpoints (`GET /tournaments/:slug` and `GET /matches`) select only public match attributes (`mapName`, `scheduledAt`, `status`) and never include the `roomCredential` relation.
> 2. **Two-Factor Access Check**: To retrieve room credentials via `GET /matches/:id/room`, the requester must satisfy two conditions:
>    - They must belong to an **APPROVED** squad in that specific tournament (or be staff).
>    - The current server time must be greater than or equal to `releaseAt`. If requested before the countdown expires, the server responds with `403 Forbidden` and the reveal timestamp.
> 3. **Client Protection**: The frontend never has access to the credentials prior to release time, preventing inspection via browser developer tools or network sniffers."

---

### Q8: What was intentionally left out of v1, and why?

> **Interview Answer**:
> "Engineering is about making deliberate trade-offs to deliver a rock-solid, production-grade core product:
>
> 1. **Real Money Payments / Entry Fees**: Handling real money in India requires payment gateway integrations (Razorpay), escrow account management, KYC verification under PMLA, and compliance with the Public Gambling Act and state-specific games-of-skill regulations. Instead of building a fragile or legally risky payment feature, we enforced that self-hosted tournaments cannot have fees or prizes (guaranteed by database check constraints), while verified organizations have display-only fields.
> 2. **Multiple Game Support**: Games like Valorant, CS:GO, and FIFA use match-based team-vs-team scoring (rounds won, overtime, penalty shootouts). BGMI is a 16-team Battle Royale scored on placement and kills with 5-tier tie-breakers. Generalizing the platform prematurely would have diluted the domain model. We focused 100% on BGMI to build an authentic, esports-grade engine.
> 3. **AI / OCR Standings Extraction**: While automated screenshot parsing is on our roadmap, v1 relies on a human-in-the-loop scorekeeper workflow backed by mandatory screenshot proof and database audit logs. This guaranteed 100% data accuracy for initial launch while keeping deployment lightweight."
