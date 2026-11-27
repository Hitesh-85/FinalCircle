# FinalCircle — Interview Notes & Technical Defenses

This guide prepares you to answer deep technical questions during software engineering placement interviews.

---

## 1. Core Architectural Questions

### Q: Why did you choose PostgreSQL over MongoDB for a gaming tournament platform?

> **Answer**:
> BGMI tournaments require strict relational integrity and ACID compliance:
>
> 1. **Zero-Sum Contradiction Prevention**: Only one team can finish 1st in a match, and a team can only appear once per match. PostgreSQL composite unique constraints (`[matchId, placement]` and `[matchId, teamId]`) enforce this directly at the database engine level.
> 2. **Multi-Table Atomic Transactions**: Submitting results requires inserting 16 team placements, calculating scores, uploading screenshot proof, and writing an audit log. A relational transaction guarantees all records commit together or roll back completely.
> 3. **Hybrid JSON Capabilities**: Tournament scoring schemes vary across tournaments. Instead of creating complex normalized configuration tables, we store point rules as a JSON object inside `Tournament.pointsConfig`, combining the speed of document storage with relational safety.

---

### Q: How do you prevent cross-organization data tampering (Organization A accessing Organization B)?

> **Answer**:
> We implement a multi-layered server-side permission evaluator in `src/modules/organizations/permissions.ts`:
>
> 1. Every route that modifies tournament data calls `checkTournamentPermission(userId, tournamentId, requiredRoles)`.
> 2. The evaluator checks whether the tournament is `SELF_HOSTED` (only the creator user can modify) or `ORGANIZATION`.
> 3. For organizations, it queries the `OrganizationMember` table for `(organizationId, userId)`. If the user is not a member of that specific organization, access is immediately rejected with `403 Forbidden`.
> 4. We verify this boundary with automated tests in `tests/permissions.test.ts`.

---

### Q: How do you protect BGMI room credentials from leaking to public viewers?

> **Answer**:
> Information leakage is prevented through architectural separation:
>
> 1. Room credentials (`roomId`, `roomPassword`, `releaseAt`) are stored in an isolated `RoomCredential` table rather than directly on `Match`. This ensures standard queries for public schedules or streams never accidentally serialize credentials.
> 2. The protected endpoint `GET /matches/:id/room` runs strict server-side checks:
>    - Confirms the user is a member of an **approved** squad for that tournament.
>    - Compares current server time against `releaseAt`. If the time has not arrived, the server rejects the request with `403 Forbidden`.
> 3. Frontend code never receives credentials before release time.

---

### Q: Why use pure functions for points calculation and tie-breakers?

> **Answer**:
> In esports and competitive gaming, ranking disputes are common. Implementing `calculateMatchPoints` and `rankTeams` as pure functions (deterministic functions with no side effects or external database calls):
>
> 1. Enables 100% unit test coverage for edge cases (zero kills, equal points, chicken dinner tie-breaks).
> 2. Makes calculations instant and reusable in both backend aggregation and live preview widgets in the frontend.

---

### Q: How did you design file storage for local development while preparing for cloud deployment?

> **Answer**:
> We applied the **Dependency Inversion Principle**. Controllers and services do not import Multer or the `fs` filesystem module directly. Instead, they depend on an abstract `StorageService` interface (`saveFile`, `deleteFile`, `getFileUrl`). For local development, `LocalDiskStorage` handles files on the local filesystem. When deploying to production (Step 7), we can switch to S3 or Cloudflare R2 by modifying only `src/lib/storage.ts` without touching a single line of business logic.
