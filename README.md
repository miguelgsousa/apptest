# TikTok Account Tracker

A comprehensive full-stack application for tracking TikTok account analytics, including follower growth, posting activity, and account management with custom tagging.

## 🏗️ Architecture Overview

This application consists of four main components orchestrated via Docker Compose:

```
┌─────────────────────────────────────────────────────────────┐
│                     TikTok Tracker Stack                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │              │    │              │    │              │  │
│  │  Mobile App  │◄───┤  Web App     │◄───┤  API Server  │  │
│  │  (Expo)      │    │  (RN Web)    │    │  (Express)   │  │
│  │              │    │              │    │              │  │
│  └──────────────┘    └──────────────┘    └───────┬──────┘  │
│                                                    │         │
│                      ┌─────────────────────────────┘         │
│                      │                                       │
│  ┌──────────────┐    │              ┌──────────────┐        │
│  │              │    │              │              │        │
│  │  PostgreSQL  │◄───┴──────────────┤  Worker      │        │
│  │  Database    │                   │  (Polling)   │        │
│  │              │                   │              │        │
│  └──────────────┘                   └──────────────┘        │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

### Components

#### 1. **Backend API Server** (`/server`)
- **Technology**: Node.js + Express
- **Purpose**: RESTful API for TikTok account management
- **Features**:
  - Account CRUD operations
  - Tag management
  - Follower history tracking
  - Structured logging (Winston)
  - Rate limiting & security (Helmet)
  - Health & readiness endpoints

#### 2. **Polling Worker** (`/server/worker`)
- **Technology**: Node.js with node-cron
- **Purpose**: Background job processor for periodic data updates
- **Features**:
  - Scheduled TikTok account updates
  - Daily posting status reset
  - Independent health monitoring
  - Configurable polling intervals

#### 3. **Mobile App** (`/mobile`)
- **Technology**: Expo + React Native
- **Purpose**: Cross-platform mobile application
- **Features**:
  - TikTok account dashboard
  - Follower growth analytics
  - Tag-based organization
  - Pull-to-refresh updates
  - Dark/light theme support

#### 4. **Web App** (`/web`)
- **Technology**: React Native Web + Nginx
- **Purpose**: Web-based version of the mobile app
- **Features**:
  - Progressive Web App (PWA)
  - Responsive design
  - Shared codebase with mobile
  - Production-optimized builds

#### 5. **PostgreSQL Database**
- **Technology**: PostgreSQL 15
- **Purpose**: Persistent data storage
- **Schema**:
  - `tiktok_accounts`: Account information
  - `tags`: Custom categorization tags
  - `account_tags`: Many-to-many relationships
  - `follower_history`: Time-series follower data

## 🚀 Quick Start

### Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tiktok-tracker
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   nano .env
   ```

3. **Start the stack**
   ```bash
   docker-compose up -d
   ```

4. **Verify services are running**
   ```bash
   docker-compose ps
   docker-compose logs -f
   ```

5. **Access the applications**
   - **API Server**: http://localhost:3000
   - **Web App**: http://localhost:19006
   - **API Health**: http://localhost:3000/health
   - **Worker Health**: http://localhost:3001/health

### Development Setup

For local development without Docker:

#### Backend Setup
```bash
cd server
npm install
cp .env.example .env
# Configure .env
npm run dev
```

#### Mobile Setup
```bash
cd mobile
npm install
npx expo start
```

## 📦 Docker Commands

### Basic Operations

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f [service-name]

# Restart a service
docker-compose restart [service-name]

# Rebuild containers
docker-compose up -d --build

# Remove volumes (CAUTION: deletes data)
docker-compose down -v
```

### Production Deployment

```bash
# Build production images
docker-compose -f docker-compose.yml build --target production

# Start in production mode
NODE_ENV=production docker-compose up -d
```

### Optional Services

```bash
# Start with PgAdmin for database management
docker-compose --profile tools up -d

# Access PgAdmin at http://localhost:5050
```

## 🔧 Configuration

### Environment Variables

Key configuration options in `.env`:

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `DB_NAME` | PostgreSQL database name | `tiktok_tracker` |
| `DB_USER` | Database username | `tiktok_user` |
| `DB_PASSWORD` | Database password | `tiktok_password` |
| `SERVER_PORT` | API server port | `3000` |
| `TIKTOK_API_KEY` | TikTok API credentials | - |
| `JWT_SECRET` | Secret for JWT signing | - |
| `WORKER_POLL_INTERVAL` | Cron expression for updates | `0 * * * *` |
| `LOG_LEVEL` | Logging verbosity | `info` |

### Secrets Management

**Development**: Use `.env` file (never commit!)

**Production**: Use one of the following:
- Docker secrets
- Kubernetes secrets
- AWS Secrets Manager / Azure Key Vault
- HashiCorp Vault

Example with Docker secrets:
```bash
echo "my_secret_password" | docker secret create db_password -
```

Then update `docker-compose.yml` to use secrets instead of environment variables.

## 📊 API Documentation

### Endpoints

#### Health & Status
- `GET /health` - Server health check
- `GET /ready` - Database readiness check

#### TikTok Accounts
- `GET /api/tiktok-accounts` - List all accounts
- `GET /api/tiktok-accounts/:id` - Get account details
- `POST /api/tiktok-accounts` - Add new account
- `PUT /api/tiktok-accounts/update-stats` - Manual stats refresh
- `DELETE /api/tiktok-accounts/:id` - Remove account

#### Tags
- `GET /api/tags` - List all tags
- `POST /api/tags` - Create new tag
- `PUT /api/tags` - Update tag
- `DELETE /api/tags` - Delete tag

### Example Requests

```bash
# Add a new account
curl -X POST http://localhost:3000/api/tiktok-accounts \
  -H "Content-Type: application/json" \
  -d '{"username": "@example"}'

# Get all accounts
curl http://localhost:3000/api/tiktok-accounts

# Create a tag
curl -X POST http://localhost:3000/api/tags \
  -H "Content-Type: application/json" \
  -d '{"name": "High Growth", "color": "#22C55E"}'
```

## 🔍 Monitoring & Logging

### Structured Logging

All services use structured JSON logging for easy parsing and analysis.

**View logs:**
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f server

# Follow with grep
docker-compose logs -f | grep ERROR
```

**Log files** (mounted volumes):
```
server/logs/
├── combined.log    # All logs
├── error.log       # Error logs only
├── exceptions.log  # Unhandled exceptions
└── rejections.log  # Unhandled promise rejections
```

### Health Checks

All services expose health check endpoints:

```bash
# API Server
curl http://localhost:3000/health
curl http://localhost:3000/ready

# Worker
curl http://localhost:3001/health
curl http://localhost:3001/ready

# Web (Nginx)
curl http://localhost:19006/health
```

### Database Monitoring

**Using PgAdmin**:
```bash
docker-compose --profile tools up -d pgadmin
# Access at http://localhost:5050
```

**Using psql**:
```bash
docker-compose exec postgres psql -U tiktok_user -d tiktok_tracker

# Example queries
SELECT COUNT(*) FROM tiktok_accounts;
SELECT * FROM follower_history ORDER BY recorded_at DESC LIMIT 10;
```

## 🐛 Troubleshooting

### Common Issues

#### 1. Services won't start

**Check logs:**
```bash
docker-compose logs [service-name]
```

**Common causes:**
- Port conflicts (check if ports 3000, 5432, 19006 are in use)
- Missing environment variables
- Database connection issues

**Solution:**
```bash
# Stop all services
docker-compose down

# Check for port conflicts
lsof -i :3000
lsof -i :5432

# Restart with fresh build
docker-compose up -d --build
```

#### 2. Database connection errors

**Verify database is healthy:**
```bash
docker-compose ps postgres
curl http://localhost:3000/ready
```

**Reset database:**
```bash
docker-compose down -v  # WARNING: deletes all data
docker-compose up -d
```

#### 3. API returns 503 errors

**Check readiness:**
```bash
curl http://localhost:3000/ready
```

**Likely causes:**
- Database not connected
- Worker interfering with connections

**Solution:**
```bash
docker-compose restart server
docker-compose logs -f server
```

#### 4. Worker not updating accounts

**Check worker status:**
```bash
docker-compose logs -f worker
curl http://localhost:3001/health
```

**Manual trigger:**
```bash
curl -X PUT http://localhost:3000/api/tiktok-accounts/update-stats
```

#### 5. Web app not loading

**Check build:**
```bash
docker-compose logs -f web
```

**Verify API connection:**
```bash
# Check EXPO_PUBLIC_BASE_URL in docker-compose.yml
```

### Debug Mode

Enable verbose logging:
```bash
LOG_LEVEL=debug docker-compose up -d
docker-compose logs -f
```

## 🔐 Security Best Practices

### Production Checklist

- [ ] Change all default passwords
- [ ] Generate strong `JWT_SECRET` (use `openssl rand -base64 32`)
- [ ] Use environment-specific `.env` files
- [ ] Enable HTTPS/TLS for all endpoints
- [ ] Implement proper authentication/authorization
- [ ] Regular database backups
- [ ] Keep dependencies updated
- [ ] Use Docker secrets for sensitive data
- [ ] Enable rate limiting
- [ ] Configure CORS properly
- [ ] Use non-root users in containers
- [ ] Scan images for vulnerabilities

### Database Backups

**Manual backup:**
```bash
docker-compose exec postgres pg_dump -U tiktok_user tiktok_tracker > backup.sql
```

**Automated backups** (add to crontab):
```bash
0 2 * * * cd /path/to/project && docker-compose exec -T postgres \
  pg_dump -U tiktok_user tiktok_tracker | \
  gzip > backups/backup-$(date +\%Y\%m\%d-\%H\%M\%S).sql.gz
```

**Restore from backup:**
```bash
docker-compose exec -T postgres psql -U tiktok_user tiktok_tracker < backup.sql
```

## 🧪 Testing

```bash
# Backend tests
cd server
npm test

# Mobile tests (if configured)
cd mobile
npm test
```

## 📈 Scaling & Performance

### Horizontal Scaling

Use Docker Swarm or Kubernetes for production scaling:

```bash
# Docker Swarm example
docker swarm init
docker stack deploy -c docker-compose.yml tiktok-tracker
docker service scale tiktok-tracker_server=3
```

### Performance Optimization

1. **Database**: Add indexes for frequently queried columns
2. **API**: Implement caching (Redis)
3. **Worker**: Adjust `WORKER_POLL_INTERVAL` based on load
4. **Connections**: Tune PostgreSQL `max_connections`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

[Your License Here]

## 🆘 Support

For issues and questions:
- GitHub Issues: [Repository Issues]
- Documentation: [Wiki/Docs]
- Email: [Support Email]

---

**Built with ❤️ using Docker, Node.js, React Native, and PostgreSQL**
