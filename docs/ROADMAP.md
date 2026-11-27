# FinalCircle — Future Engineering Roadmap

This document outlines the architectural blueprints for major features intentionally excluded from the v1 scope. Each section details the technical architecture, database additions, external integrations, and compliance considerations required to implement them in subsequent phases.

---

## 1. Payments with Escrow & Financial Compliance

### Problem & Objective

In v1, money fields (`entryFee` and `prizePool`) are strictly display-only for verified organizations and forbidden for self-hosted tournaments to eliminate regulatory and financial liability. In v2, FinalCircle can introduce automated entry-fee collection, verified prize pool payouts, and escrow protection for competitive leagues.

### Architecture & Implementation Blueprint

- **Payment Gateway Integration**: Integrate **Razorpay** or **Cashfree** with Webhook listeners (`/api/webhooks/payments`) verified using HMAC SHA-256 signatures.
- **Double-Entry Escrow Ledger**: Instead of storing a mutable balance on users, implement an immutable double-entry ledger table:
  ```prisma
  model EscrowTransaction {
    id            String            @id @default(uuid())
    tournamentId  String
    userId        String
    amount        Int               // In paise (INR)
    type          TransactionType   // ENTRY_FEE_HOLD, PRIZE_PAYOUT, REFUND_CANCELLATION
    status        TransactionStatus // PENDING, HELD_IN_ESCROW, DISBURSED, REFUNDED
    gatewayTxId   String            @unique
    createdAt     DateTime          @default(now())
  }
  ```
- **Escrow Hold & Release Life Cycle**:
  1. When a team registers for a paid tournament, each player or the captain pays their portion into an escrow sub-account.
  2. Funds remain locked in escrow during tournament execution.
  3. Upon tournament completion, score verification, and proof approval by platform admins, an automated payout worker transfers prize money directly to the winning teams' verified UPI IDs or bank accounts.
  4. If a tournament is cancelled or disqualified, the escrow engine triggers automatic 100% refunds.
- **Regulatory Compliance**: Indian regulations (Public Gambling Act and state-specific games-of-skill regulations) require:
  - Mandatory Aadhaar/PAN KYC verification for cash withdrawals above ₹10,000.
  - TDS (Tax Deducted at Source) calculation and withholding under Section 194BA of the Income Tax Act.
  - Geo-blocking IP addresses from states where paid esports contests are legally restricted (e.g., Assam, Odisha, Telangana, Andhra Pradesh).

---

## 2. Automated Team Check-In & Auto-Disqualification (Auto-DQ)

### Problem & Objective

In esports, teams frequently register but fail to show up, holding room slots hostage and delaying matches. Manual attendance tracking by tournament organizers causes massive friction and scheduling delays.

### Architecture & Implementation Blueprint

- **Distributed Scheduler**: Introduce **Redis with BullMQ** to manage precise, distributed time-based jobs.
- **Check-In Window Protocol**:
  1. At `scheduledAt - 30 minutes`, a BullMQ job fires to open a 15-minute Check-In window.
  2. The server emits a push notification and Socket.io event `checkin:open` to team captains.
  3. Captains click a "Confirm Squad Check-In" button, verifying their in-game presence.
- **Auto-Disqualification Engine**:
  1. At `scheduledAt - 15 minutes`, a `checkin:finalize` worker scans the tournament registrations.
  2. Any squad that failed to check in is atomically transitioned from `APPROVED` to `DISQUALIFIED` (`REASON: CHECK_IN_TIMEOUT`).
  3. The worker automatically pulls the top teams from the `WAITLIST` pool and approves them into the vacant slots.
  4. Room credentials are automatically generated and released only to teams with `CHECKED_IN` status.

---

## 3. Optical Character Recognition (OCR) for Standings Screenshots

### Problem & Objective

Currently, scorekeepers must manually type in placements and kill counts for 16 teams while uploading the in-game screenshot proof. Although verified by audit logs, manual entry takes 3–5 minutes per match and can introduce human typos.

### Architecture & Implementation Blueprint

- **OCR Pipeline**: Integrate **Google Cloud Vision API** (or an on-premise **Tesseract.js / OpenCV** container):
  1. When the scorekeeper uploads the end-of-game standings screenshot (`POST /matches/:id/ocr`), the image is pre-processed (grayscale, contrast boost, thresholding).
  2. The OCR engine detects tabular bounding boxes corresponding to BGMI's match summary layout:
     - Column 1: Team Rank / Placement (#1 to #16).
     - Column 2: In-Game Team Name / Tag.
     - Column 3: Total Eliminations / Kills.
- **Fuzzy Name Matching**: Team names in BGMI screenshots often have custom stylized symbols or font glyphs (e.g., `父 SOUL 父`, `亗 GODL 亗`). Use Levenshtein distance matching against the registered team names in the tournament to resolve exact `teamId` associations.
- **Human-in-the-Loop Review**: The OCR result is sent back to the scorekeeper UI as pre-filled input fields. The scorekeeper visually confirms the screenshot side-by-side with the extracted numbers, makes any necessary manual adjustments, and clicks "Confirm & Commit", maintaining 100% data accuracy.

---

## 4. Local Tournament Discovery & College Chapters

### Problem & Objective

Colleges and local gaming cafés want to host localized BGMI circuits where nearby players can find campus events, regional rivalries, and LAN tournaments.

### Architecture & Implementation Blueprint

- **PostGIS Geospatial Queries**: Upgrade PostgreSQL with the `PostGIS` extension:
  ```sql
  ALTER TABLE "Tournament" ADD COLUMN "location" geography(Point, 4326);
  CREATE INDEX tournament_location_idx ON "Tournament" USING GIST ("location");
  ```
- **Campus & Region Filtering**:
  - Distance-based queries (`ST_DWithin`) allowing users to find tournaments within 5km, 25km, or 50km radius ("Tournaments happening near Mumbai University").
  - Filter by venue type: `LAN_OFFLINE` (with venue address and map pin) vs `ONLINE`.
- **Verified College Chapters**:
  - Students register with academic institutional email addresses (`.edu` or `.ac.in`).
  - Automatic assignment to campus chapter hubs (e.g., "IIT Bombay Esports Club").
  - Inter-college leaderboards and annual season points tracking top university rosters across semesters.

---

## 5. Discord Bot for Registrations & Live Match Alerts

### Problem & Objective

Most BGMI clan communities coordinate daily scrims and casual tournaments inside Discord servers. Forcing players to constantly switch contexts between Discord and a web browser reduces engagement.

### Architecture & Implementation Blueprint

- **Discord Bot Architecture**: Deploy a dedicated **Discord.js (v14)** microservice connected to the FinalCircle REST API and WebSocket events:
  - Slash Commands:
    - `/tournaments` — Lists open tournaments with registration countdowns.
    - `/register <tournament-slug>` — Initiates interactive Discord modal where the captain selects their registered squad.
    - `/room <match-id>` — Sends an ephemeral private DM to the verified captain containing the Room ID and Password once the release time is reached.
    - `/standings <tournament-slug>` — Generates a dynamic SVG/Canvas leaderboard graphic and posts it directly in the Discord channel.
- **Webhook WebSockets Bridge**: The bot maintains an active Socket.io connection to FinalCircle. When an organizer changes a match to `LIVE` or submits results, the bot immediately posts a formatted rich embed in the organization's Discord channel with stream links and instant score re-rankings.
