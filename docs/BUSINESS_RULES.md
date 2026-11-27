# FinalCircle — Business Rules Engine

This document details the exact domain rules and mathematical invariants implemented in FinalCircle.

---

## 1. Points Calculation Matrix

In BGMI (battle royale), team performance is determined by two factors: **Placement** and **Kills**.

### Default Point Matrix

|  Placement   | Placement Points |
| :----------: | :--------------: |
|   **1st**    |      15 pts      |
|   **2nd**    |      12 pts      |
|   **3rd**    |      10 pts      |
|   **4th**    |      8 pts       |
|   **5th**    |      6 pts       |
|   **6th**    |      4 pts       |
|   **7th**    |      2 pts       |
|   **8th**    |       1 pt       |
| **9th–16th** |      0 pts       |

- **Kill Points**: 1 point per kill.
- **Formula**:
  $$\text{Total Points} = \text{Placement Points} + (\text{Kills} \times \text{Kill Points Multiplier})$$
- **Implementation**: Pure function in `server/src/lib/points.ts` (`calculateMatchPoints`).
- **Configurability**: Every tournament stores its point configuration in a JSON column `pointsConfig`. Organizers can customize points per kill or custom placement points without schema migrations.

---

## 2. Scoreboard Ranking & 5-Tier Tie-Breakers

When sorting teams on the overall tournament leaderboard, ties frequently occur. FinalCircle resolves ties using official BGMI esports criteria strictly evaluated in this order:

```
1. Total Points (descending)
   ↓ (if equal)
2. Number of 1st places / Chicken Dinners (descending)
   ↓ (if equal)
3. Total Placement Points (descending)
   ↓ (if equal)
4. Total Kills (descending)
   ↓ (if equal)
5. Best Placement in the Last Match (ascending: Rank 1 > Rank 2)
```

- **Implementation**: Pure function in `server/src/lib/ranking.ts` (`rankTeams`).

---

## 3. Tournament Lifecycle Status Flow

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Organizer creates tournament
    DRAFT --> REGISTRATION_OPEN : Publish action
    REGISTRATION_OPEN --> ONGOING : Organizer starts Match 1 (LIVE)
    ONGOING --> COMPLETED : All matches completed & scores verified
    DRAFT --> CANCELLED : Admin or Organizer removes
    REGISTRATION_OPEN --> CANCELLED : Admin or Organizer removes
    ONGOING --> CANCELLED : Admin removal
```

- `DRAFT`: Private to organizer. Rules, schedule, and maps can be adjusted.
- `REGISTRATION_OPEN`: Publicly discoverable. Captains can register squads.
- `ONGOING`: Matches are being hosted. Registration is locked.
- `COMPLETED`: All matches finalized. Scoreboard is final.
- `CANCELLED`: Flagged for violations or cancelled by organizer.

---

## 4. Match Lifecycle & Server-Controlled Transitions

```mermaid
stateDiagram-v2
    [*] --> UPCOMING : Match created with scheduledAt
    UPCOMING --> LIVE : Start Match action (Server-controlled)
    LIVE --> COMPLETED : Submit Results with screenshot proof
```

- **Server-Decided**: A client can never declare a match finished or live. The server validates that the actor is an authorized Scorekeeper or Owner before applying the transition.

---

## 5. Two Organizer Tiers & The Strict Money Rule

| Feature              | Self-Hosted Tier                     | Verified Organization Tier                    |
| :------------------- | :----------------------------------- | :-------------------------------------------- |
| **Target Audience**  | College clubs, gaming clans, friends | Professional esports orgs, colleges           |
| **Verification**     | Instant, self-serve                  | Admin approval required                       |
| **Entry Fee**        | **FORBIDDEN (Must be NULL)**         | Display-only (Information only)               |
| **Prize Pool**       | **FORBIDDEN (Must be NULL)**         | Display-only (Information only)               |
| **Team Cap**         | Max 16 teams                         | Up to 32 teams                                |
| **Active Event Cap** | Max 3 active events per user         | Unlimited                                     |
| **Live Features**    | Stream link only                     | Stream, caster commentary feed, announcements |

### Defense-in-Depth Money Rule:

1. **Zod Validation**: `createTournamentSchema` rejects requests where `hostType === SELF_HOSTED` and `entryFee` or `prizePool` are present or greater than 0.
2. **Database Check Constraint**: PostgreSQL migration enforces:
   ```sql
   CHECK ("hostType" != 'SELF_HOSTED' OR ("entryFee" IS NULL AND "prizePool" IS NULL))
   ```
3. **No Payment Gateways**: In v1, there is zero payment gateway integration or wallet logic.

---

## 6. Room Credentials Security Protocol

1. `RoomCredential` is isolated in a dedicated table, separate from `Match`.
2. Public API responses (`GET /tournaments/:slug`, `GET /tournaments`, socket events) never include room credentials.
3. Protected endpoint `GET /matches/:id/room` checks:
   - User is authenticated.
   - User belongs to an `APPROVED` registered team for this tournament (or is staff).
   - Server timestamp $\ge$ `releaseAt`.
   - If before `releaseAt`, the server returns `403 Forbidden` with the unlock timestamp.
