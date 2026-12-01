# FinalCircle — Setup & Deployment Guide

This guide covers setting up FinalCircle locally and preparing it for production deployment (Step 7).

---

## 1. Prerequisites

- **Node.js**: Version 20+ LTS (tested on Node 22). Verify with `node -v`.
- **npm**: Version 10+. Verify with `npm -v`.
- **PostgreSQL**: Version 15+ (tested on PostgreSQL 16 & 19) running locally on `127.0.0.1:5432` or hosted on **Neon** / **Supabase**.
- **Git**: Version 2.30+.

---

## 2. Installation & Monorepo Setup

FinalCircle is configured as an npm monorepo with two primary workspaces:

- `client`: Vite + React 18 frontend application.
- `server`: Express 5 + Prisma ORM backend application.

```bash
git clone https://github.com/your-username/finalcircle.git
cd finalcircle
npm install
```

---

## 3. Environment Configuration (Local Development)

Copy the provided `.env.example` templates to `.env` in both workspaces.

### Server Environment (`server/.env`)

```ini
PORT=4000
NODE_ENV=development
DATABASE_URL="postgresql://postgres:1234@127.0.0.1:5432/finalcircle?schema=public"
JWT_SECRET="finalcircle_super_secure_jwt_access_secret_2026_dev_key"
JWT_REFRESH_SECRET="finalcircle_super_secure_jwt_refresh_secret_2026_dev_key"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"
CLIENT_URL="http://localhost:5173"
UPLOAD_DIR="uploads"
```

### Client Environment (`client/.env`)

```ini
VITE_API_URL="http://localhost:4000"
VITE_SOCKET_URL="http://localhost:4000"
VITE_TWITCH_PARENT="localhost"
```

---

## 4. Database Setup (PostgreSQL & Prisma)

1. Create a database named `finalcircle`:
   ```sql
   CREATE DATABASE finalcircle;
   ```
2. Generate Prisma Client and run migrations:
   ```bash
   npm --workspace=server run db:generate
   npm --workspace=server run db:migrate
   ```
3. Seed realistic test data:
   ```bash
   npm --workspace=server run db:seed
   ```

---

## 5. Running Locally & Testing

```bash
# Start both backend and frontend concurrently
npm run dev

# Run all Vitest unit & integration tests
npm test

# Run formatting, lint, typecheck, and production build
npm run format:check
npm run lint
npm run typecheck
npm run build
```

---

## 6. Production Deployment Guide (Step 7)

Production templates are provided at `server/.env.production.example` and `client/.env.production.example`.

### 6.1 Database Hosting (Neon PostgreSQL)

1. Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Copy the pooled connection string (`?sslmode=require`).
3. Run schema migrations once from your local machine pointing at the production `DATABASE_URL`:
   ```bash
   npx prisma migrate deploy --schema=server/prisma/schema.prisma
   ```

### 6.2 Deploying Frontend (`client/`) to Vercel

1. Import the Git repository in Vercel.
2. Set **Root Directory** to `client`.
3. `client/vercel.json` is already configured with SPA rewrites so React Router paths (`/tournaments/:slug`) do not 404 on page reload.
4. Set Environment Variables in Vercel:
   - `VITE_API_URL` = your deployed backend URL (e.g. `https://finalcircle-api.vercel.app`)
   - `VITE_SOCKET_URL` = your deployed backend URL
   - `VITE_TWITCH_PARENT` = your Vercel frontend domain **without** `https://` (e.g. `finalcircle.vercel.app`)

### 6.3 Deploying Backend (`server/`) to Vercel Serverless

The backend includes `server/api/index.ts`, `server/vercel.json`, `trust proxy` configuration, and serverless-safe `/tmp` upload fallback in `server/src/lib/storage.ts`.

1. Create a **second** Vercel project from the same Git repository.
2. Set **Root Directory** to `server`.
3. Set **Build Command** to `npm run vercel-build` (runs `prisma generate && tsc`).
4. Add all Environment Variables from `server/.env.production.example`:
   - `NODE_ENV=production`
   - `DATABASE_URL` (your Neon PostgreSQL URL)
   - `JWT_SECRET` (generate a 64-char random hex string)
   - `JWT_REFRESH_SECRET` (different 64-char random hex string)
   - `CLIENT_URL` (your deployed frontend URL, e.g. `https://finalcircle.vercel.app`, comma-separated if multiple)

> **Important Vercel Serverless Limitations:**
>
> - **WebSockets (`Socket.io`)**: Vercel Serverless Functions are stateless and cannot hold persistent WebSocket connections. REST endpoints (`/auth`, `/tournaments`, `/matches`, `/results`, `/scoreboard`) work normally, while real-time Socket.io push updates require a persistent Node.js host such as **Render**, **Railway**, or **Fly.io** running `npm run start:prod`.
> - **Uploaded Files (`uploads/`)**: On Vercel serverless, `storage.ts` automatically falls back to `/tmp/finalcircle-uploads`, which is temporary. For permanent screenshot storage in production, swap `LocalDiskStorage` in `server/src/lib/storage.ts` to cloud object storage.

### 6.4 Alternative: Deploying Backend to Render / Railway (Full WebSockets Support)

For full real-time Socket.io broadcasting alongside REST APIs:

1. Create a Node.js Web Service with **Root Directory** set to `server`.
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npm run start:prod`
4. Set the same environment variables (`NODE_ENV`, `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`).

### 6.5 Migrating `storage.ts` to Cloud Storage (S3 / Cloudflare R2 / Cloudinary)

All controllers and services depend only on the `StorageService` interface (`saveFile`, `deleteFile`, `getFileUrl`) in `server/src/lib/storage.ts`:

1. Switch Multer from `multer.diskStorage(...)` to `multer.memoryStorage()` so uploaded files are available in `file.buffer`.
2. Implement `CloudStorageService.saveFile(file)` using `@aws-sdk/client-s3` (for S3 or Cloudflare R2) or `cloudinary.uploader.upload_stream` and return the public CDN `https://...` URL.
3. No changes are needed in `results.service.ts` or any route handler.
