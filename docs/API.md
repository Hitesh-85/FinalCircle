# FinalCircle — API Reference

Base URL in development: `http://localhost:4000`

All endpoints accept and return JSON unless otherwise noted (such as file uploads).
Protected routes require the `Authorization: Bearer <accessToken>` header.

---

## 1. Authentication (`/auth`)

### `POST /auth/register`

- **Auth**: None
- **Body**:
  ```json
  {
    "email": "captain@squad.gg",
    "password": "password123",
    "displayName": "Mortal"
  }
  ```
- **Response `201`**:
  ```json
  {
    "user": {
      "id": "uuid",
      "email": "captain@squad.gg",
      "displayName": "Mortal",
      "role": "USER",
      "createdAt": "2026-11-28T00:00:00.000Z"
    },
    "accessToken": "jwt.token.string",
    "refreshToken": "jwt.refresh.string"
  }
  ```

### `POST /auth/login`

- **Auth**: None
- **Body**: `{ "email": "admin@finalcircle.gg", "password": "password123" }`
- **Response `200`**: User object + `accessToken` + `refreshToken`

### `POST /auth/refresh`

- **Auth**: None
- **Body**: `{ "refreshToken": "..." }`
- **Response `200`**: New `accessToken` and `refreshToken`

### `GET /auth/me`

- **Auth**: Bearer Token
- **Response `200`**: Profile, captained teams, and organization memberships

---

## 2. Teams (`/teams`)

### `POST /teams`

- **Auth**: Bearer Token
- **Body**:
  ```json
  {
    "name": "Team Soulmates",
    "tag": "SOUL",
    "captainInGameName": "SoulMortal",
    "captainInGameId": "5123456781"
  }
  ```
- **Response `201`**: Team object with members

### `GET /teams/my`

- **Auth**: Bearer Token
- **Response `200`**: List of teams user captains or belongs to

### `POST /teams/:id/members`

- **Auth**: Bearer Token (Captain only)
- **Body**:
  ```json
  {
    "userEmail": "player2@squad.gg",
    "inGameName": "SoulViper",
    "inGameId": "5123456782",
    "role": "PLAYER"
  }
  ```
- **Response `201`**: Created `TeamMember`

---

## 3. Organizations (`/organizations`)

### `POST /organizations`

- **Auth**: Bearer Token
- **Body**: `{ "name": "Arena Esports", "description": "Collegiate host" }`
- **Response `201`**: Organization with `status: "PENDING"`

### `POST /organizations/:id/members`

- **Auth**: Bearer Token (Org Owner only)
- **Body**: `{ "userEmail": "staff@org.gg", "role": "SCOREKEEPER" }`
- **Response `201`**: Created `OrganizationMember`

---

## 4. Tournaments (`/tournaments`)

### `POST /tournaments`

- **Auth**: Bearer Token
- **Body (Self-Hosted)**:
  ```json
  {
    "title": "College BGMI Cup",
    "hostType": "SELF_HOSTED",
    "startsAt": "2026-12-01T14:00:00.000Z",
    "maxTeams": 16,
    "city": "Ranchi"
  }
  ```
- **Body (Organization)**:
  ```json
  {
    "title": "BGMI Pro Championship",
    "hostType": "ORGANIZATION",
    "organizationId": "uuid",
    "startsAt": "2026-12-01T14:00:00.000Z",
    "entryFee": 500,
    "prizePool": 50000,
    "streamUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  }
  ```
- **Response `201`**: Created `Tournament` with `status: "DRAFT"`

### `GET /tournaments`

- **Auth**: None
- **Query**: `status`, `city`, `hostType`, `search`, `page`, `limit`
- **Response `200`**: Paginated array of public tournaments

### `GET /tournaments/:slug`

- **Auth**: Optional
- **Query**: `inviteCode` (if tournament is `INVITE_ONLY`)
- **Response `200`**: Full tournament details, verified organizer badge, approved teams, matches

### `POST /tournaments/:id/publish`

- **Auth**: Bearer Token (Host / Org Owner / Scorekeeper)
- **Response `200`**: Tournament status updated to `REGISTRATION_OPEN`

---

## 5. Registrations (`/tournaments/:tournamentId/registrations`)

### `POST /tournaments/:tournamentId/registrations`

- **Auth**: Bearer Token (Team Captain only)
- **Body**:
  ```json
  {
    "teamId": "uuid",
    "inviteCode": "secret123",
    "selectedMemberIds": ["uuid-1", "uuid-2", "uuid-3", "uuid-4"]
  }
  ```
- **Response `201`**: Created `Registration` with roster snapshot

### `PATCH /registrations/:id/status`

- **Auth**: Bearer Token (Organizer only)
- **Body**: `{ "status": "APPROVED" }`
- **Response `200`**: Updated registration

---

## 6. Matches & Room Credentials (`/matches`)

### `POST /tournaments/:tournamentId/matches`

- **Auth**: Bearer Token (Organizer only)
- **Body**:
  ```json
  {
    "matchNumber": 1,
    "mapName": "Erangel",
    "scheduledAt": "2026-12-01T15:00:00.000Z"
  }
  ```
- **Response `201`**: Created `Match`

### `PATCH /matches/:id/status`

- **Auth**: Bearer Token (Organizer only)
- **Body**: `{ "status": "LIVE" }`
- **Response `200`**: Server transitions status to `LIVE` and emits socket event `match:status`

### `PUT /matches/:id/room`

- **Auth**: Bearer Token (Organizer only)
- **Body**:
  ```json
  {
    "roomId": "ROOM_101",
    "roomPassword": "PASS_ABC",
    "releaseAt": "2026-12-01T14:45:00.000Z"
  }
  ```
- **Response `200`**: Credentials saved

### `GET /matches/:id/room`

- **Auth**: Bearer Token (Approved squad member only, after `releaseAt`)
- **Response `200`**: `{ "roomId": "ROOM_101", "roomPassword": "PASS_ABC", "releaseAt": "..." }`
- **Response `403`**: Locked if before `releaseAt` or if user is unapproved

---

## 7. Results & Scoreboard (`/matches` & `/tournaments`)

### `POST /matches/:id/results`

- **Auth**: Bearer Token (Organizer / Scorekeeper only)
- **Form-Data**:
  - `proof`: Screenshot image file (max 5MB)
  - `results`: JSON string of team placements and kills:
    ```json
    [
      { "teamId": "uuid-1", "placement": 1, "kills": 10 },
      { "teamId": "uuid-2", "placement": 2, "kills": 8 }
    ]
    ```
- **Response `201`**: Match completed, results saved, points computed, audit log created, socket event `scoreboard:update` broadcasted

### `GET /tournaments/:id/scoreboard`

- **Auth**: None (Public)
- **Response `200`**:
  ```json
  {
    "tournamentId": "uuid",
    "tournamentTitle": "BGMI Pro Showdown",
    "totalMatchesCompleted": 3,
    "scoreboard": [
      {
        "rank": 1,
        "teamId": "uuid-1",
        "teamName": "Team Soulmates",
        "teamTag": "SOUL",
        "matchesPlayed": 3,
        "totalPoints": 67,
        "firstPlaceWins": 2,
        "totalPlacementPoints": 42,
        "totalKills": 25,
        "lastMatchPlacement": 1,
        "matchRecords": [...]
      }
    ]
  }
  ```

---

## 8. Commentary & Announcements

### `POST /matches/:id/commentary`

- **Auth**: Bearer Token (Commentator / Org Owner)
- **Body**: `{ "text": "Zone 5 shifting towards Military Base! Team Soul holds the high ground." }`

### `GET /matches/:id/commentary`

- **Auth**: None (Public)
- **Query**: `page=1&limit=50`

### `PUT /tournaments/:id/announcement`

- **Auth**: Bearer Token (Organizer only)
- **Body**: `{ "announcement": "Next match starts in 10 minutes!" }`

---

## 9. Reports & Admin Moderation (`/admin`)

- `POST /reports`: Any authenticated user can submit a report.
- `GET /admin/organizations/queue`: Admin verification list for pending organizations.
- `PATCH /admin/organizations/:id`: Approve (`VERIFIED`) or reject an organization.
- `GET /admin/reports`: Admin view of filed reports.
- `PATCH /admin/reports/:id`: Resolve or dismiss a report.
- `PATCH /admin/users/:id/ban`: Ban or unban a user.
- `PATCH /admin/tournaments/:id`: Remove / cancel a violating tournament.
