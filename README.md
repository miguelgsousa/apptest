# TikTok Tracker Platform

Full-stack environment for tracking TikTok accounts, featuring a React Native (Expo) client, Node.js/Express API, background polling worker, and PostgreSQL database. The stack is fully containerized and designed for local development and production deployments.

## 📦 Architecture Overview

```
┌────────────────────────────────────────────────────────────────────────────────┐
│                                    Clients                                      │
├────────────────────────────────────────────────────────────────────────────────┤
│  Mobile (Expo) ─────────┐                                                     │
│  Web (React Native Web) ├────── HTTP/JSON ──────┐                              │
│                         │                      │                              │
└─────────────────────────┘                      │                              │
                                                ▼                              │
┌──────────────────────────────────────────────────────────────────────────────┐ │
│                            API Server (Express)                              │ │
│  • REST endpoints (/api/tiktok-accounts, /api/tags)                          │ │
│  • Structured logging (Winston)                                              │ │
│  • Security (Helmet, CORS, rate limiting)                                    │ │
│  • Health (/health) & readiness (/ready) probes                              │ │
└───────────────┬──────────────────────────────────────────────────────────────┘ │
                │                                                             ▲  │
                │                                                             │  │
                ▼                                                             │  │
┌──────────────────────────────────────────────────────────────────────────────┐ │
│                    Background Worker (node-cron + Express)                  │ │
│  • Periodic account refresh                                                 │ │
│  • Daily posting status reset                                               │ │
│  • Health (/health) & readiness (/ready) endpoints                          │ │
└───────────────┬──────────────────────────────────────────────────────────────┘ │
                │                                                             ▲  │
                │                                                             │  │
                ▼                                                             │  │
┌──────────────────────────────────────────────────────────────────────────────┐ │
│                                PostgreSQL 15                                │ │
│  • tiktok_accounts, tags, account_tags, follower_history                    │ │
│  • Connection pooling                                                       │ │
│  • Automatic migrations on startup                                          │ │
└──────────────────────────────────────────────────────────────────────────────┘ │
                                                                                │
┌────────────────────────────────────────────────────────────────────────────────┐
│                                    Tooling                                      │
│  • Docker & Docker Compose (local/dev)                                          │
│  • Docker Compose + overrides (production)                                      │
│  • GitHub Actions CI template                                                   │
│  • PgAdmin profile for DB inspection                                            │
└────────────────────────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

```bash
# 1. Copy configuration template
cp .env.example .env

# 2. Start the full stack (API, worker, web, PostgreSQL)
docker-compose up -d

# 3. Watch logs
docker-compose logs -f server

# 4. Verify health endpoints
curl http://localhost:3000/health
curl http://localhost:3000/ready
curl http://localhost:3001/health
```

Access points:
- **Mobile (web fallback)**: http://localhost:19006
- **API docs**: http://localhost:3000/api
- **PgAdmin (optional)**: http://localhost:5050 (requires `--profile tools`)

## ⚙️ Services

| Service   | Description                                | Port |
|-----------|--------------------------------------------|------|
| postgres  | PostgreSQL 15 with persistent volume        | 5432 |
| server    | Express API with structured logging         | 3000 |
| worker    | Background polling worker                   | 3001 |
| web       | React Native web experience (Expo)          | 19006 |
| pgadmin   | Database UI (optional profile `tools`)      | 5050 |

## 🛠️ Development Scripts

Root `package.json` scripts:

```bash
npm run setup            # Install server + mobile dependencies
npm run docker:up        # Start stack
npm run docker:down      # Stop stack
npm run docker:prod      # Start with production overrides
npm run lint:server      # Lint backend
npm run test:server      # Run backend tests (placeholder)
```

Server `package.json` scripts include Docker build helpers, production starts, worker entrypoints, and migration tooling.

## 🔐 Configuration & Secrets

All configuration is externalized via environment variables. Templates are provided in:
- `.env.example` (root)
- `server/.env.example`
- `mobile/.env.example`

**Development**: Copy to `.env` files and update values locally. Keep these files out of version control.

**Production**: Use secret managers whenever possible (Docker secrets, Kubernetes secrets, AWS Secrets Manager, Azure Key Vault, etc.). When deploying to containers, mount secrets as files or inject via environment variables at runtime.

Recommended production secrets:
- `DATABASE_URL`
- `DB_PASSWORD`
- `JWT_SECRET`
- `TIKTOK_API_KEY`

Rotate secrets regularly and avoid reusing keys between environments.

## 📈 Monitoring & Logging

- All services expose `/health` (liveness) and `/ready` (readiness) endpoints.
- Winston provides structured JSON logs (pipe straight to ELK, Loki, etc.).
- Docker health checks guard against unhealthy containers.
- Prometheus scraping is supported by polling `/ready` or future `/metrics` endpoints.

## 🧪 Testing

Run backend tests:
```bash
cd server
npm test
```

Use `docker-compose -f docker-compose.test.yml up` to execute containerized test suites (customize as needed).

## 🧰 Docker Images

| Target | Command | Purpose |
|--------|---------|---------|
| `server` (dev) | `docker-compose up server` | Hot reload with volume mounts |
| `server` (prod) | `docker-compose -f docker-compose.yml -f docker-compose.prod.yml up server` | Optimized build |
| `web` (prod) | `docker-compose -f docker-compose.yml -f docker-compose.prod.yml up web` | Nginx static hosting |

## 🧭 Troubleshooting

| Issue | Symptoms | Resolution |
|-------|----------|------------|
| Database connection refused | API `/ready` returns 503 | Ensure Postgres started, credentials match `.env`, retry `docker-compose up -d postgres` |
| Ports already in use | Docker fails to bind | Adjust `SERVER_PORT`, `DB_PORT`, or `WEB_PORT` in `.env` |
| Worker not updating accounts | No logs, stale data | Check `docker-compose logs worker`, verify `WORKER_ENABLED=true` |
| Expo web blank screen | 500 responses in logs | Verify API health, update `.env` for base URL |

## 🗂️ Project Layout

```
project
├── docker-compose.yml            # Local/dev stack
├── docker-compose.prod.yml       # Production overrides
├── package.json                  # Workspace scripts
├── server/                       # Express API + worker
│   ├── src/
│   │   ├── db/                   # Connection + migrations
│   │   ├── routes/               # REST endpoints
│   │   ├── services/             # External integrations
│   │   ├── utils/logger.js       # Structured logging
│   │   └── worker/               # Polling worker entry
│   ├── Dockerfile                # Multi-stage build
│   ├── .env.example
│   └── package.json
├── web/                          # Expo web image
│   ├── Dockerfile
│   └── nginx.conf
└── mobile/                       # Existing Expo application
    └── .env.example
```

## 📝 CI/CD Template

A GitHub Actions example workflow lives in `.github/workflows/ci.yml.example`. Copy to `ci.yml` and customize to:
- Lint & test the server
- Build/push Docker images
- Run Trivy (or similar) scans
- Deploy to staging/production environments

## 📚 Next Steps

- Enhance worker metrics with Prometheus counters
- Add authentication/authorization to API endpoints
- Integrate real TikTok data source
- Expand test coverage and contract tests

---

For more detailed operational guides, see inline comments in `docker-compose.yml` and script targets in `server/package.json`. Happy tracking!
