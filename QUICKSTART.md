# Quick Start Guide

Get the TikTok Tracker up and running in 5 minutes!

## Prerequisites

- Docker Engine 20.10+ ([Install Docker](https://docs.docker.com/get-docker/))
- Docker Compose 2.0+ (included with Docker Desktop)
- 4GB RAM minimum
- 10GB disk space

## 🚀 Quick Start (60 seconds)

```bash
# 1. Clone the repository
git clone <repository-url>
cd tiktok-tracker

# 2. Create environment file
cp .env.example .env

# 3. Start everything
docker-compose up -d

# 4. Wait for services to be ready (about 30 seconds)
docker-compose ps

# 5. Verify it's working
curl http://localhost:3000/health
```

That's it! 🎉

## 📱 Access the Application

- **API Server**: http://localhost:3000
- **Web App**: http://localhost:19006
- **API Docs**: http://localhost:3000/api

## 🧪 Try It Out

### Add your first TikTok account

```bash
curl -X POST http://localhost:3000/api/tiktok-accounts \
  -H "Content-Type: application/json" \
  -d '{"username": "@charlidamelio"}'
```

### View all accounts

```bash
curl http://localhost:3000/api/tiktok-accounts | jq
```

### Create a tag

```bash
curl -X POST http://localhost:3000/api/tags \
  -H "Content-Type: application/json" \
  -d '{"name": "Rising Star", "color": "#22C55E"}'
```

## 🎮 Common Commands

```bash
# View logs
docker-compose logs -f

# Stop everything
docker-compose down

# Restart a service
docker-compose restart server

# Enter database shell
docker-compose exec postgres psql -U tiktok_user -d tiktok_tracker
```

## 🔧 Using Make (Optional but Recommended)

If you have `make` installed:

```bash
# View all available commands
make help

# Start services
make up

# View logs
make logs

# Check health
make health

# Backup database
make db-backup
```

## 📊 Check Service Health

```bash
# Option 1: Using curl
curl http://localhost:3000/health
curl http://localhost:3000/ready

# Option 2: Using make
make health

# Option 3: Check Docker status
docker-compose ps
```

## 🌐 Open in Browser

### Web Application
Open http://localhost:19006 in your browser

### API Health Dashboard
Open http://localhost:3000/health in your browser

## 🔍 Troubleshooting

### Services won't start?

```bash
# Check what's using the ports
lsof -i :3000  # API server
lsof -i :5432  # Database
lsof -i :19006 # Web app

# View detailed logs
docker-compose logs
```

### Database connection issues?

```bash
# Wait for database to be ready
docker-compose logs postgres | grep "ready to accept connections"

# Restart API server
docker-compose restart server
```

### Port conflicts?

Edit `.env` and change the ports:
```bash
SERVER_PORT=3001
DB_PORT=5433
WEB_PORT=19007
```

Then restart:
```bash
docker-compose down
docker-compose up -d
```

## 🧹 Clean Up

```bash
# Stop and remove containers (keeps data)
docker-compose down

# Remove everything including data (⚠️ CAUTION)
docker-compose down -v
```

## 📚 Next Steps

1. **Read the full README**: [README.md](./README.md)
2. **Configure for production**: [DEPLOYMENT.md](./DEPLOYMENT.md)
3. **Set up monitoring**: [MONITORING.md](./MONITORING.md)
4. **Manage secrets**: [SECRETS_MANAGEMENT.md](./SECRETS_MANAGEMENT.md)

## 🆘 Need Help?

- Check the [Troubleshooting section](./README.md#troubleshooting)
- View service logs: `docker-compose logs -f`
- Check container status: `docker-compose ps`
- Open an issue on GitHub

## 💡 Tips

- The first startup takes longer (Docker needs to download images)
- Worker updates accounts every hour by default
- All data persists in Docker volumes
- Development mode has hot-reloading enabled
- Use `make` commands for convenience

## 🎯 Development Mode

For active development:

```bash
# Backend development
cd server
npm install
npm run dev

# Mobile development
cd mobile
npm install
npx expo start

# Run database in Docker, backend locally
docker-compose up -d postgres
cd server && npm run dev
```

## 📝 Configuration

Key environment variables in `.env`:

```bash
# Database
DB_PASSWORD=change_this_in_production

# API
TIKTOK_API_KEY=your_api_key_here

# Security
JWT_SECRET=generate_strong_secret_here

# Worker
WORKER_POLL_INTERVAL=0 * * * *  # Every hour
```

Generate secure secrets:
```bash
# JWT Secret
openssl rand -base64 32

# Database Password
openssl rand -base64 24
```

---

**You're all set! 🚀 Happy tracking!**
