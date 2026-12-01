# OBPARK & OBCREW — PaaS Production Deployment Configuration

> Target infrastructure: Managed PaaS (Render / Vercel / Railway) with managed PostgreSQL (Aiven / Neon / RDS with TLS) and managed TLS Redis (`rediss://`).
> Dockerfiles are intentionally omitted at service roots because root services target Node buildpack deployments (`obpark-backend/apps/auth-identity/Dockerfile` remains standalone for the identity service).

---

## 1. Service Topology & HTTPS/WSS Routing

1. **obpark-maps** (`PORT=3002`)
   - Package manager: `npm` (`package-lock.json`)
   - Install: `npm ci`
   - Build: `npm run build` (`nest build`)
   - Start: `npm run start:prod` (`node dist/main.js`)
   - Health check path: `GET /health/ready`
   - Sticky sessions / single instance (or Socket.IO Redis adapter if horizontally scaled) required for WebSocket `/location` & `/admin-radar`.

2. **obpark-backend** (`PORT=3001` or PaaS `$PORT`)
   - Package manager: `pnpm` (`pnpm-lock.yaml`)
   - Install: `pnpm install --frozen-lockfile`
   - Build: `pnpm run build` (`pnpm run prisma:generate && nest build`)
   - Pre-deploy / release command: See [MIGRATION_STRATEGY.md](../obpark-backend/prisma/MIGRATION_STRATEGY.md) (`npx prisma migrate deploy` on fresh DBs; baseline first if migrating a `db push` DB).
   - Start: `pnpm run start:prod` (`node dist/src/main.js`)
   - Health check path: `GET /health/live` (and `GET /health/maps-service` to verify Maps link)
   - Swagger UI `/api` is automatically disabled in `NODE_ENV=production`.

3. **obcrew-admin** (`PORT=3060`)
   - Package manager: `pnpm` (`pnpm-lock.yaml`)
   - Install: `pnpm install --frozen-lockfile`
   - **Important (`next build` env requirement):** Export `NEXT_PUBLIC_BACKEND_URL=https://...` and `NEXT_PUBLIC_MAPS_URL=https://...` **during build** so Next.js bakes HTTPS URLs (and `wss://` Socket.IO upgrades) into client bundles.
   - Build: `pnpm run build` (`next build`)
   - Start: `pnpm run start` (`next start -p 3060`)

---

## 2. Environment Contracts (Zero Secrets in Source Control)

- **obcrew-admin**: [.env.example](./.env.example) (`NEXT_PUBLIC_BACKEND_URL`, `NEXT_PUBLIC_MAPS_URL`)
- **obpark-backend**: [../obpark-backend/.env.example](../obpark-backend/.env.example) (fail-closed Zod validation in `src/config/env.validation.ts` enforces strong `>=32`-char `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MAPS_INTERNAL_API_KEY`, HTTPS non-localhost `MAPS_SERVICE_URL`, and HTTPS `CORS_ORIGINS`)
- **obpark-maps**: [../obpark-maps/.env.example](../obpark-maps/.env.example) (fail-closed validation in `src/config/env.validation.ts` enforces strong `JWT_ACCESS_SECRET`, `MAPS_INTERNAL_API_KEY`, HTTPS `CORS_ORIGINS`, and non-localhost `REDIS_URL`/`REDIS_HOST` with strict `rediss://` TLS verification)
