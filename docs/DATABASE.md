# FinalCircle — Database Architecture & Schema Documentation

## 1. Overview & Technology Choice

FinalCircle uses **PostgreSQL** managed with **Prisma ORM**.

### Why PostgreSQL?

1. **Relational Integrity**: Tournaments, matches, teams, and registrations form a tightly coupled relational graph where referential integrity (`FOREIGN KEY` cascades/restrictions) is mandatory.
2. **ACID Transactions**: In battle royale tournaments, submitting match results involves writing results for 16 teams, computing points, linking proof screenshots, and logging an audit event. A transaction guarantees that either the entire match result commits or nothing commits.
3. **Compound Unique Constraints & Check Constraints**: PostgreSQL natively enforces constraints such as "a team can only appear once per match", "a placement can only be awarded once per match", and "self-hosted tournaments cannot have entry fees or prize pools".
4. **JSON Support**: Tournament point calculation matrices (e.g. 1st=15pts, 2nd=12pts) are stored in a native `JSON` column on the tournament, allowing customization per event while avoiding extra configuration tables.

---

## 2. Entity-Relationship Model (Mermaid Diagram)

```mermaid
erDiagram
    User ||--o{ Team : "captains"
    User ||--o{ TeamMember : "member of"
    User ||--o{ Organization : "owns"
    User ||--o{ OrganizationMember : "member of"
    User ||--o{ Tournament : "self-hosts"
    User ||--o{ MatchResult : "submits"
    User ||--o{ ResultProof : "uploads"
    User ||--o{ CommentaryPost : "writes"
    User ||--o{ Report : "reports"
    User ||--o{ AuditLog : "triggers"

    Team ||--o{ TeamMember : "contains"
    Team ||--o{ Registration : "registers"
    Team ||--o{ MatchResult : "receives"

    Organization ||--o{ OrganizationMember : "staffs"
    Organization ||--o{ Tournament : "organizes"

    Tournament ||--o{ Registration : "accepts"
    Tournament ||--o{ Match : "schedules"

    Registration ||--o{ RegistrationPlayer : "snapshots"

    Match ||--o| RoomCredential : "secures"
    Match ||--o{ MatchResult : "records"
    Match ||--o{ ResultProof : "verifies"
    Match ||--o{ CommentaryPost : "broadcasts"
```

---

## 3. Detailed Model Definitions

### 3.1 `User`

- **Purpose**: Authenticated account on the platform (player, captain, organizer, or admin).
- **Columns**:
  - `id`: UUID primary key.
  - `email`: Unique email address.
  - `passwordHash`: Bcrypt salted password hash (never plain text).
  - `displayName`: User's public profile name.
  - `role`: Enum `UserRole` (`USER`, `ADMIN`).
  - `isBanned`: Boolean flag. Banned users cannot authenticate or submit data.
  - `createdAt`: Timestamp.

### 3.2 `Team` & `TeamMember`

- **Purpose**: Squads that register for tournaments.
- **Rules**:
  - A Team has one `captainId` (`User`).
  - `TeamMember` links a player to a team and holds their BGMI identity:
    - `inGameName` (IGN, e.g. "SoulMortal").
    - `inGameId` (Numeric ID, e.g. "5123456781").
    - `role`: `CAPTAIN`, `PLAYER`, or `SUBSTITUTE`.
  - **Constraints**:
    - `@@unique([teamId, userId])`: A user can only be in a team once.
    - `@@unique([teamId, inGameId])`: A BGMI character ID cannot be duplicated within the same squad.

### 3.3 `Organization` & `OrganizationMember`

- **Purpose**: Verified gaming clans, colleges, or esports production houses.
- **Rules**:
  - `status`: `PENDING`, `VERIFIED`, `REJECTED`. Only platform admins can set this to `VERIFIED`.
  - Staff roles inside `OrganizationMember`:
    - `OWNER`: Full control over the organization's tournaments.
    - `SCOREKEEPER`: Can input and edit match scores and upload proof.
    - `COMMENTATOR`: Can write to live commentary feeds.
  - **Constraint**: `@@unique([organizationId, userId])`.

### 3.4 `Tournament`

- **Purpose**: The tournament event container.
- **Columns & Rules**:
  - `slug`: URL-friendly unique identifier (e.g., `bgmi-pro-showdown-s1`).
  - `hostType`: `SELF_HOSTED` or `ORGANIZATION`.
  - `hostUserId`: Linked user if `SELF_HOSTED`.
  - `organizationId`: Linked org if `ORGANIZATION`.
  - `visibility`: `PUBLIC` or `INVITE_ONLY` (requires `inviteCode`).
  - `pointsConfig`: JSON defining placement points and kill points.
  - `entryFee` & `prizePool`: Nullable integers.
    > **Crucial Rule**: For `SELF_HOSTED`, both `entryFee` and `prizePool` MUST be `NULL` (enforced via DB check constraint & Zod schema).
  - `streamPlatform`: `YOUTUBE` or `TWITCH`.
  - `streamId`: Channel/Video identifier.
  - `status`: `DRAFT` -> `REGISTRATION_OPEN` -> `ONGOING` -> `COMPLETED` / `CANCELLED`.
  - **Indexes**: `@@index([status])`, `@@index([city])`, `@@index([startsAt])`, `@@index([status, city, startsAt])`.

### 3.5 `Registration` & `RegistrationPlayer`

- **Purpose**: A team entering a tournament.
- **Roster Snapshot**:
  - When registering, the current team roster is frozen into `RegistrationPlayer` records (`inGameName`, `inGameId`).
  - Even if a player later changes their team or nickname, the tournament record retains the exact roster approved for that tournament.
- **Constraints**:
  - `@@unique([tournamentId, teamId])`: A team can only register once per tournament.

### 3.6 `Match` & `RoomCredential`

- **Purpose**: An individual game (e.g., Match 1 - Erangel) within a tournament.
- **Columns**:
  - `matchNumber`: 1, 2, 3...
  - `mapName`: Erangel, Miramar, Sanhok, Vikendi.
  - `status`: `UPCOMING`, `LIVE`, `COMPLETED` (server controlled).
  - **Constraints**: `@@unique([tournamentId, matchNumber])`.
- **`RoomCredential`**:
  - Holds `roomId`, `roomPassword`, and `releaseAt`.
  - Stored separately so it is never accidentally included in public tournament queries.
  - Returned only to approved team members when `currentTime >= releaseAt`.

### 3.7 `MatchResult` & `ResultProof`

- **Purpose**: Verified placement and kill numbers per squad.
- **Columns**:
  - `placement`: 1 to 16.
  - `kills`: Kills achieved by the team in that match.
  - `placementPoints`, `killPoints`, `totalPoints`: Calculated by pure business logic.
  - `submittedById`: Foreign key to `User`.
- **Constraints**:
  - `@@unique([matchId, teamId])`: A team has exactly one result per match.
  - `@@unique([matchId, placement])`: Two teams cannot finish in the exact same placement.
- **`ResultProof`**:
  - Stores screenshot URL (`imageUrl`) showing the in-game result screen.

### 3.8 `CommentaryPost`, `Report`, `AuditLog`

- `CommentaryPost`: Live text updates during matches authored by assigned commentators.
- `Report`: Moderation reports filed against tournaments, users, or match results.
- `AuditLog`: Immutable history of critical actions (`RESULT_SUBMITTED`, `RESULT_EDITED`, `ORG_VERIFIED`).

---

## 4. Key Placement Interview Questions & Answers

#### Q: Why use composite unique constraints on `MatchResult`?

> **Answer**: In battle royale games, placement is zero-sum: only one team can finish 1st, 2nd, etc. `@@unique([matchId, placement])` enforces at the database level that no two squads are awarded the same rank due to human error. Similarly, `@@unique([matchId, teamId])` prevents accidental duplicate submissions for the same team.

#### Q: How is the money rule enforced for self-hosted tournaments?

> **Answer**: Enforced at multiple defense levels:
>
> 1. Input validation with Zod in the API layer.
> 2. Database level: A PostgreSQL `CHECK` constraint:
>    `CHECK ((host_type != 'SELF_HOSTED') OR (entry_fee IS NULL AND prize_pool IS NULL))`
>    This defense-in-depth ensures self-hosted tournaments can never collect money even if an API bug occurred.

#### Q: Why store `RoomCredential` in its own table?

> **Answer**: Information leakage prevention. If credentials were fields directly on the `Match` table, a developer calling `prisma.match.findMany()` might inadvertently serialize `roomId` and `roomPassword` in a public API response. Isolating them requires an intentional query with authorization and time-release validation.
