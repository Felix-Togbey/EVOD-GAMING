# EVOD Gaming — Full-Stack Community Platform

**Connect. Compete. Conquer.**

EVOD Gaming is a gaming community platform for PC gamers. The original project was a static, frontend-only website (HTML/CSS/JavaScript); this repository is its full-stack evolution: a **React single-page application** backed by an **Express REST API**, a **Prisma ORM** data layer, and a real **database with authentication and role-based authorization**.

Members can create an account, sign in, save favourite games, register for tournaments, update their profile, and send messages to the team. Administrators can manage games, news, events, and the contact inbox from a dedicated dashboard.

---

## Table of contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [Architecture](#architecture)
4. [Repository structure](#repository-structure)
5. [Database schema](#database-schema)
6. [Authentication & authorization](#authentication--authorization)
7. [Getting started (local development)](#getting-started-local-development)
8. [API reference](#api-reference)
9. [Tests](#tests)
10. [Deployment on Render](#deployment-on-render)
11. [Other deployment options](#other-deployment-options)
12. [Troubleshooting](#troubleshooting)
13. [Legacy version](#legacy-version)

---

## Features

- **Home** — featured games, latest news, and upcoming events loaded from the API.
- **Games** — search, genre filters, sorting, and favourites. Guests' favourites are kept in `localStorage`; signed-in members' favourites are persisted in the database.
- **News** — category filters, full-text search, and individual article pages.
- **Events** — upcoming tournaments with real registration/cancellation for signed-in members.
- **Join / Login** — real registration and login with hashed passwords, validation, and automatic event selection from invitation links.
- **Account** — profile editing, favourite games, event registrations, and optional password change.
- **Contact** — messages are validated, rate-limited, and stored in the database; admins see them in the dashboard.
- **Admin dashboard** — CRUD for games, news, and events, plus contact-message status management. Images can be uploaded directly from the form (PNG/JPEG/GIF/WebP, max 2 MB); they are stored with the item as a data URL, so they survive redeploys. Existing `/images/...` paths and external image URLs also work.
- **Dark/light theme** — persisted preference with the original colour system.
- **Responsive design** — desktop, tablet, and mobile layouts inherited from the original design.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, React Router 6, Vite 6, plain CSS (original design tokens) |
| Backend | Node.js 20+, Express 4, Zod validation, Helmet, CORS, express-rate-limit |
| Authentication | bcryptjs password hashing, JWT access + refresh tokens in httpOnly cookies, token versioning, CSRF origin checks |
| Database / ORM | Prisma ORM 7 with JS driver adapters: SQLite (`better-sqlite3`) locally, PostgreSQL (`pg`) in production |
| Deployment | Render (API service + static SPA + managed PostgreSQL) |

## Architecture

```text
 Browser (React SPA)
   │  fetch('/api/...', credentials: 'include')
   ▼
 Express API  ──► Zod validation ──► Services ──► Prisma Client ──► Database
   │                 │                              │              (SQLite locally,
   │                 └── JWT / role guards ─────────┘               PostgreSQL on Render)
   │
   └── In production the same Express process also serves apps/web/dist (SPA fallback)

 Cookies:
   accessToken  (httpOnly, 15 min)  ── sent on every request
   refreshToken (httpOnly, 7 days)  ── used only by POST /api/auth/refresh
```

**Request flow example (register for an event):**

1. React submits `POST /api/events/:slug/register` with cookies.
2. `checkOrigin` rejects cross-site requests from unknown origins (CSRF defence).
3. `requireAuth` verifies the access JWT and checks the user's `tokenVersion`.
4. Prisma upserts an `EventRegistration` row with a `@@unique([userId, eventId])` constraint, so double registration is impossible.
5. React refreshes the "registered events" list.

## Repository structure

```text
EVOD-GAMING/
├── apps/
│   ├── api/                        Express + Prisma backend
│   │   ├── prisma/
│   │   │   ├── schema.prisma       SQLite schema (development)
│   │   │   ├── schema.postgres.prisma  PostgreSQL schema (production)
│   │   │   ├── prisma7.config.ts   Prisma 7 config (connection URL from env)
│   │   │   └── seed.js             Games, news, events, admin and demo accounts
│   │   ├── scripts/prisma.mjs      Prisma CLI wrapper (cleans generated client on provider switch)
│   │   ├── src/
│   │   │   ├── app.js              Express app, CORS, cookies, static SPA hosting
│   │   │   ├── server.js           HTTP server + graceful shutdown
│   │   │   ├── config/env.js       Environment configuration and production checks
│   │   │   ├── db/client.js        PrismaClient singleton
│   │   │   ├── middleware/         auth, admin guard, validation, CSRF, error handler
│   │   │   ├── routes/             auth, games, news, events, favorites, contact, health
│   │   │   ├── services/           auth business logic
│   │   │   ├── utils/              errors, JWT/cookies, async wrapper, query helpers
│   │   │   ├── validators/         Zod schemas
│   │   │   └── generated/prisma/    Generated Prisma 7 client (git-ignored)
│   │   └── tests/smoke.test.js     End-to-end API tests (node:test)
│   └── web/                        React SPA
│       ├── public/images/          Images carried over from the original site
│       └── src/
│           ├── api/                Fetch client + useFetch hook
│           ├── components/         Layout, cards, guards, notices, theme toggle
│           ├── context/            AuthContext + ThemeContext
│           ├── pages/              Home, Games, News, Article, Events, Join, Login,
│           │                       Contact, Account, Admin, NotFound
│           └── styles/             global.css (original design) + extras.css
├── legacy/                         Original static HTML/CSS/JS site (reference only)
├── render.yaml                     Render blueprint (API, SPA, PostgreSQL)
└── README.md                       This document
```

## Database schema

| Model | Purpose | Notable fields / constraints |
| --- | --- | --- |
| `User` | Members and admins | unique `username`, unique `email`, `passwordHash`, `role` (`MEMBER`/`ADMIN`), `tokenVersion`, interests |
| `Game` | Game catalogue | unique `slug`, `name`, `genre`, `imageUrl` |
| `News` | News articles | unique `slug`, `category`, `publishedAt` |
| `Event` | Tournaments | unique `slug`, `eventDate`, `time`, `game` |
| `Favorite` | User ↔ game | `@@unique([userId, gameId])`, cascading deletes |
| `EventRegistration` | User ↔ event | `@@unique([userId, eventId])`, cascading deletes |
| `ContactMessage` | Contact inbox | `subject`, `status` (`OPEN`/`IN_PROGRESS`/`CLOSED`) |

The two Prisma schema files are intentionally identical except for the datasource provider. Use `schema.prisma` with SQLite locally and `schema.postgres.prisma` with PostgreSQL in production. Both use `prisma db push` so there are no provider-specific migration files to keep in sync.

With Prisma 7, the connection string lives in `prisma/prisma7.config.ts` (read from `DATABASE_URL`) rather than in the schema, and the client is generated into `apps/api/src/generated/prisma`. The wrapper `scripts/prisma.mjs` clears that folder before generating so switching providers cannot leave a stale client behind. In application code, `src/db/client.js` creates the matching driver adapter from the connection string. Node.js 24 is required because the generated client is TypeScript and Node strips the types at runtime.

## Authentication & authorization

- Passwords are hashed with **bcrypt** (cost 12); plain-text passwords are never stored.
- **Access token**: signed JWT (15 min) carrying user id, role and token version.
- **Refresh token**: signed JWT (7 days), rotated on use. Both are stored in **httpOnly cookies** (`SameSite=Lax` locally, `SameSite=None; Secure` on Render).
- `tokenVersion` is incremented on logout, refresh rotation, and password changes, which invalidates older tokens immediately.
- **Authorization**: `requireAuth` protects member endpoints; `requireAdmin` adds an admin-only check. The API re-verifies roles on every request — hiding a UI button is never the only guard.
- Extra protections: Zod input validation, rate limits on login/register/contact, Helmet security headers, CORS allow-list, and an explicit `Origin` check on state-changing requests.

## Getting started (local development)

Requirements: **Node.js 24+** and npm. No database server is needed locally — SQLite is used.

```bash
# 1. Install dependencies
npm run install:all          # Windows
# or: npm --prefix apps/api install && npm --prefix apps/web install

# 2. Create the API environment file
copy apps\api\.env.example apps\api\.env        # Windows
# cp apps/api/.env.example apps/api/.env        # macOS/Linux

# 3. Create the database, generate the Prisma client, and load seed data
npm run db:setup

# 4. Start both apps in two terminals (or use: npm run dev)
npm run dev:api     # http://localhost:4000
npm run dev:web     # http://localhost:5173
```

Open <http://localhost:5173>. The Vite dev server proxies `/api` to the Express API, so no CORS configuration is needed locally.

**Seed accounts** (local only):

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@evodgaming.com` | `Admin123!` |
| Member | `member@evodgaming.com` | `Member123!` |

Useful commands:

```bash
npm run db:seed                        # Re-seed content (safe: uses upsert)
npm run build                          # Production build of the React app
npm start                              # Run the API (port from .env)
npm test --prefix apps/api             # API smoke tests (database must be seeded)
```

> On Windows PowerShell, if `npm` is blocked by the execution policy, use `npm.cmd` instead.

### Environment variables (`apps/api/.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `NODE_ENV` | `development` / `production` | `development` |
| `PORT` | API port | `4000` |
| `DATABASE_URL` | Prisma connection string | `file:./dev.db` |
| `JWT_ACCESS_SECRET` | Access-token signing secret | dev placeholder (must be changed in production) |
| `JWT_REFRESH_SECRET` | Refresh-token signing secret | dev placeholder (must be changed in production) |
| `ACCESS_TOKEN_TTL` | Access-token lifetime | `15m` |
| `REFRESH_TOKEN_TTL_DAYS` | Refresh-token lifetime | `7` |
| `CORS_ORIGIN` | Comma-separated browser origins | localhost Vite URLs |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Seeded admin credentials | see table above |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | Seeded member credentials | see table above |
| `SEED_DEMO` | Set to `false` to skip the demo member | unset |

`apps/web/.env` is optional. Set `VITE_API_URL` only when the API is not available at `/api` (for example, on Render).

## API reference

All endpoints are prefixed with `/api`. Public endpoints need no token; **Auth** means a valid access-token cookie; **Admin** means an authenticated user with `role = ADMIN`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Health check |
| `GET` | `/auth/session` | Public | Current session (`{ user: null }` for anonymous visitors) |
| `POST` | `/auth/register` | Public | Create account, set auth cookies, optional event registration |
| `POST` | `/auth/login` | Public | Sign in with email or username |
| `POST` | `/auth/refresh` | Public* | Rotate refresh token and issue a new access token |
| `POST` | `/auth/logout` | Public* | Invalidate tokens and clear cookies |
| `GET` | `/auth/me` | Auth | Current user |
| `PATCH` | `/auth/me` | Auth | Update profile / optionally change password |
| `GET` | `/games` | Public | List games (`search`, `genre`, `sort`, `limit`, `offset`) |
| `GET` | `/games/:slug` | Public | One game |
| `POST` | `/games` | Admin | Create game |
| `PATCH` | `/games/:id` | Admin | Update game |
| `DELETE` | `/games/:id` | Admin | Delete game |
| `GET` | `/news` | Public | List articles (`search`, `category`, `sort`, `limit`, `offset`) |
| `GET` | `/news/:slug` | Public | One article |
| `POST` / `PATCH` / `DELETE` | `/news` | Admin | Create / update / delete article |
| `GET` | `/events` | Public | List events (`upcoming=true`, `search`, `sort`) |
| `GET` | `/events/mine` | Auth | Events the current member registered for |
| `GET` | `/events/:slug` | Public | One event (includes registration count) |
| `POST` / `DELETE` | `/events/:slug/register` | Auth | Register / cancel registration |
| `GET` | `/events/:slug/participants` | Admin | Registered members |
| `POST` / `PATCH` / `DELETE` | `/events` | Admin | Create / update / delete event |
| `GET` | `/favorites` | Auth | Favourite game ids and game objects |
| `POST` / `DELETE` | `/favorites/:gameId` | Auth | Add / remove favourite |
| `POST` | `/contact` | Public | Send a message (rate-limited) |
| `GET` | `/contact` | Admin | Message inbox |
| `PATCH` / `DELETE` | `/contact/:id` | Admin | Update status / delete message |

\* Uses the refresh token when present; no access token required.

Errors are JSON: `{ "error": "message", "details": { ... } }`. Validation failures return `422`, authorization failures `401`/`403`, conflicts `409`, missing resources `404`.

## Tests

After installing dependencies and running `npm run db:setup`:

```bash
npm.cmd --prefix apps/api test
```

`tests/smoke.test.js` starts the real Express app on an ephemeral port and checks health, public listings, registration, cookie auth, role enforcement, favourites, event registration input, contact submission, admin CRUD, and logout.

## Deployment on Render

The `render.yaml` blueprint creates **one managed PostgreSQL database**, **one Node API service**, and **one static site for the React build**.

1. Create a Render account at <https://render.com> and connect your GitHub account.
2. Push this repository to GitHub (it is already connected to `origin`).
3. In Render: **New → Blueprint**, choose this repository. Render reads `render.yaml`.
4. When prompted, provide a value for `ADMIN_PASSWORD` (the blueprint marks it `sync: false`). Keep it safe.
5. Deploy. Render will:
   - create the free PostgreSQL database and inject `DATABASE_URL`;
   - generate a PostgreSQL Prisma client (`db:generate:postgres`);
   - push the schema and seed games/news/events/admin (`db:push:postgres`, `db:seed`);
   - build the React app and publish `apps/web/dist`.

   The schema push and seed run in the API **build command**: Render's `preDeployCommand` is only available on paid plans. Both operations are idempotent (`db push` plus Prisma `upsert`), so redeploying is safe.
6. Set the API URL on the static site if your service names differ: the blueprint assumes
   `VITE_API_URL=https://evod-api.onrender.com/api` and `CORS_ORIGIN=https://evod-web.onrender.com`.
7. Visit `https://evod-web.onrender.com`. The first request after a period of inactivity may take ~30–60 seconds on the free plan (the service sleeps).

**Verification checklist**

- `https://evod-api.onrender.com/api/health` returns `{"status":"ok"}`.
- Games/news/events load on the home page.
- Register a member, add a favourite, reload the page, and confirm it persists.
- Sign in with the admin credentials you provided; the **Admin** link appears in the header.
- Send a contact message, then see it in the admin inbox.

> The free PostgreSQL instance is intended for demos. For production, upgrade the database, use strong secrets, and disable the demo account (the blueprint already sets `SEED_DEMO=false`).

## Other deployment options

- **Vercel / Netlify (frontend) + Render (API):** import `apps/web` as the project root, set `VITE_API_URL` to `https://evod-api.onrender.com/api`, and build with `npm run build`. Keep the Render API and database from the blueprint, and add the Vercel/Netlify URL to `CORS_ORIGIN`. Because the SPA uses client-side routes, add a rewrite of `/* → /index.html`.
- **Single-service alternative:** the Express app already serves `apps/web/dist` with an SPA fallback when `NODE_ENV=production`, so the API service can host the whole application if you prefer one URL (build the web app in the API service's build command and copy `dist` there).

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `PrismaClientInitializationError` | Run `npm run db:setup` first. Check `DATABASE_URL` and that the generated client matches the active schema (`db:generate` vs `db:generate:postgres`); the wrapper clears the generated folder for you. |
| `401` after login | Cookies require the frontend and API to use the configured origins; check `CORS_ORIGIN` and that requests use `credentials: 'include'` (the provided client does). |
| `403 Request origin is not allowed` | Add your frontend URL to `CORS_ORIGIN` (comma-separated, no trailing slash). |
| Images missing | They live in `apps/web/public/images`; rebuild the web app after changing them. |
| `npm.ps1 cannot be loaded` | PowerShell execution policy: use `npm.cmd`. |
| Render free-tier cold start | Expected on first request after inactivity; upgrade the plan to avoid it. |

## Legacy version

The original frontend-only site is preserved under `legacy/` (`index.html`, `games.html`, `news.html`, `events.html`, `join.html`, `contact.html`, `css/`, `js/`, `images/`). It is kept for reference and comparison; it is not part of the built application. Its forms only simulated success messages — the React app talks to the real API instead.

---

**EVOD Gaming — Connect. Compete. Conquer.**
