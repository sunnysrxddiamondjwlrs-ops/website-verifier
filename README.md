# SRX Suite

Production-ready website validation suite — a TypeScript/Express + MongoDB backend and a
React + Vite + Tailwind frontend in an npm-workspaces monorepo.

## Features

- **JWT auth** (access + refresh), bcrypt password hashing, role-based access (`admin` / `user`)
- **Website Validator** — HTTPS, status, SEO (title/description/canonical/robots/sitemap), emails,
  phones, social profiles, key pages, and tech detection (Shopify, WordPress, GA, GTM, Pixel) with a 0–100 score
- **Excel/CSV import** — bulk-validate up to 50 URLs with bounded concurrency
- **History** — search, filter, paginate, delete, and export to `.xlsx`
- **Settings** — profile, password, theme/notifications, hashed API keys
- Hardened with Helmet, CORS, rate limiting, Mongo-sanitize, and XSS sanitization

## Prerequisites

- Node.js 20+
- A MongoDB instance (local `mongod` or a MongoDB Atlas cluster)

## Setup

```bash
cp .env.example .env      # then fill in MONGODB_URI and JWT secrets
npm install
npm run dev
```

- Frontend: `http://127.0.0.1:5173`
- Backend health: `http://127.0.0.1:4001/api/health`

Create an account from the **Register** tab on the login screen (users are stored in MongoDB).

> **Atlas + `querySrv ECONNREFUSED`?** Node's DNS resolver can fail SRV lookups on some
> Windows/VPN setups. Set `DNS_SERVERS=8.8.8.8,1.1.1.1` in `.env`.

## Scripts

```bash
npm run dev            # backend + frontend together
npm run dev:backend    # backend only (tsx watch)
npm run dev:frontend   # frontend only (vite)
npm run build          # type-check + build both
npm run typecheck      # type-check both workspaces
npm run format         # prettier --write
```

## Architecture

Strict MVC on the backend: **Route → Controller → Service → DB → Response**. Controllers stay thin,
all logic lives in services, validation is centralized with Zod, and errors flow through a single
error middleware returning `{ success, message, errors }`. See `backend/src/` and `frontend/src/`.
