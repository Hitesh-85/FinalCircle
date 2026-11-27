# FinalCircle — Feature Specifications

This document describes every core feature in FinalCircle, the user personas who use it, and the step-by-step technical and user workflow.

---

## 1. Public Discovery & "Watch Live" Stream

- **Who uses it**: Unauthenticated visitors, gaming fans, college students, tournament organizers.
- **How it works step by step**:
  1. A visitor opens the platform home page (`/`) and discovers the **"Live Now"** ticker at the top.
  2. If any match in a tournament is currently `LIVE`, a pulsing red badge appears with an active **"Watch Live"** button.
  3. Clicking takes the user to `/tournaments/:slug/live`.
  4. The page embeds the official YouTube player or Twitch stream (`parent=localhost` in dev, or deployed domain).
  5. Under the stream, the **Official Scoreboard** renders live.
  6. When the scorekeeper submits results for the next match, the scoreboard and commentary ticker update in real-time over Socket.io **without the user refreshing the page**.
  7. **Security guarantee**: Public viewers never see room passwords or private match credentials.

---

## 2. Squad Registration & Immutable Roster Snapshot

- **Who uses it**: Team Captains.
- **How it works step by step**:
  1. A captain registers their squad on `/teams` by providing squad name, tag, and captain BGMI credentials (IGN and numeric BGMI ID).
  2. The captain invites up to 5 teammates by email and specifies their in-game nicknames and IDs (max roster size: 6 players).
  3. The captain browses to an open tournament (`/tournaments/:slug`) and clicks **Register Squad**.
  4. The captain selects their squad and submits registration.
  5. The backend validates:
     - The tournament status is `REGISTRATION_OPEN`.
     - The squad is not already registered.
     - The squad has at least 4 active players.
     - If the event is `INVITE_ONLY`, the correct invite code was provided.
  6. The server saves the registration and creates **immutable `RegistrationPlayer` snapshot records**. Even if a player later changes their team or nickname, the historical record retains the exact roster approved for that tournament.

---

## 3. Participant Hub & Time-Released Room Credentials

- **Who uses it**: Approved players and team captains.
- **How it works step by step**:
  1. After registration is approved, players open `/tournaments/:slug/hub`.
  2. **Three Dedicated Tabs**:
     - **Live & Room Details**: Embedded stream, live announcements, and the **Room Credentials Card**.
     - **Registered Squads**: Roster list of all rival squads in the lobby.
     - **Scoreboard**: Current tournament standings.
  3. **Room Credentials Security**:
     - Before `releaseAt`: The card is locked, displays a lock icon, and shows a real-time countdown timer until unlock.
     - At `releaseAt`: The card unlocks, revealing the custom room ID and password with one-click copy buttons.
     - If an unapproved user or visitor attempts to call `GET /matches/:id/room`, the backend returns `403 Forbidden`.

---

## 4. Self-Hosted Community Tournament Creation

- **Who uses it**: Everyday players, college clubs, community leaders.
- **How it works step by step**:
  1. User navigates to `/host` and clicks **New Tournament**.
  2. The form uses the standard BGMI battle royale template (16 teams, 15-point placement matrix, 1 point per kill).
  3. **Strict Money Rule**:
     - No entry fee or prize pool fields are displayed or allowed.
     - Backend Zod validation rejects requests with money fields.
     - PostgreSQL database check constraint (`check_self_hosted_no_money`) blocks any insertion where `hostType === SELF_HOSTED` and money fields are not null.
  4. The user can manage registration approvals, move matches from `UPCOMING` to `LIVE`, and input scores.
  5. Self-hosted users are capped at 3 active tournaments simultaneously.

---

## 5. Verified Organization Production Suite

- **Who uses it**: Verified esports production houses, professional clans, verified colleges.
- **How it works step by step**:
  1. An organization applies for verification.
  2. Platform administrators review and approve the organization via the Admin panel (`/admin`).
  3. Verified organizations receive an official verification badge on tournament cards and detail pages.
  4. **Display-Only Money Fields**: Organizations can showcase entry fees and prize pools for promotional clarity (display-only, no in-app payment handling in v1).
  5. **Staff Delegation**:
     - Organization owner can invite **Scorekeepers** and **Commentators**.
     - Scorekeepers have permission to input and edit scores for org tournaments.
     - Commentators can write live text updates to the live commentary feed.
     - Strict server isolation guarantees Organization A staff cannot touch Organization B tournaments.

---

## 6. Official Match Result Entry & Audit Trail

- **Who uses it**: Scorekeepers, Tournament Hosts, Admins.
- **How it works step by step**:
  1. Scorekeeper opens `/tournaments/:slug/results`.
  2. Selects the match round (e.g. Match 1 — Erangel).
  3. Uploads the mandatory end-game standings screenshot proof (JPEG, PNG, or WebP).
  4. Inputs team placements (1 to 16) and kill counts.
  5. The UI shows a live preview of calculated points and blocks duplicate placements (e.g. two teams both set to Rank 1).
  6. On submit, the server executes a **single ACID transaction**:
     - Saves proof file to disk (`/uploads/proofs/...`).
     - Computes official placement points and kill points.
     - Inserts `MatchResult` records for all teams.
     - Marks match as `COMPLETED`.
     - Logs an immutable `AuditLog` entry.
     - Recalculates leaderboard using 5-tier tie-breakers and broadcasts `scoreboard:update` via Socket.io.
