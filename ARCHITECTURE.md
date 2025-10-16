# Architecture Documentation

## System Overview

The TikTok Tracker is a distributed system designed for tracking and analyzing TikTok account metrics. It follows a microservices-oriented architecture with clear separation of concerns.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          Client Layer                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌─────────────────┐              ┌──────────────────┐          │
│  │                 │              │                  │          │
│  │  Mobile App     │              │  Web App         │          │
│  │  (React Native) │              │  (RN Web/Nginx)  │          │
│  │                 │              │                  │          │
│  └────────┬────────┘              └────────┬─────────┘          │
│           │                                │                     │
└───────────┼────────────────────────────────┼─────────────────────┘
            │                                │
            │         HTTP/REST API          │
            └────────────────┬───────────────┘
                             │
┌────────────────────────────┼─────────────────────────────────────┐
│                   Application Layer                               │
├───────────────────────────────────────────────────────────────────┤
│                             │                                      │
│  ┌──────────────────────────▼───────────────────────┐            │
│  │                                                   │            │
│  │           API Server (Express.js)                │            │
│  │                                                   │            │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────┐ │            │
│  │  │  Accounts   │  │    Tags     │  │  Health  │ │            │
│  │  │   Routes    │  │   Routes    │  │  Checks  │ │            │
│  │  └─────────────┘  └─────────────┘  └──────────┘ │            │
│  │                                                   │            │
│  │  ┌──────────────────────────────────────────┐   │            │
│  │  │      Middleware Layer                     │   │            │
│  │  │  - Auth  - CORS  - Rate Limit  - Helmet  │   │            │
│  │  └──────────────────────────────────────────┘   │            │
│  │                                                   │            │
│  └───────────────────────┬───────────────────────────┘            │
│                          │                                        │
│  ┌───────────────────────▼───────────────────────┐               │
│  │                                               │               │
│  │         Polling Worker (node-cron)            │               │
│  │                                               │               │
│  │  ┌─────────────┐  ┌─────────────────────┐   │               │
│  │  │  Scheduled  │  │   Daily Status      │   │               │
│  │  │  Updates    │  │   Reset             │   │               │
│  │  └─────────────┘  └─────────────────────┘   │               │
│  │                                               │               │
│  └───────────────────────┬───────────────────────┘               │
│                          │                                        │
└──────────────────────────┼────────────────────────────────────────┘
                           │
┌──────────────────────────┼────────────────────────────────────────┐
│                   Data Layer                                       │
├────────────────────────────────────────────────────────────────────┤
│                          │                                         │
│  ┌───────────────────────▼──────────────────────────┐             │
│  │                                                   │             │
│  │        PostgreSQL Database                       │             │
│  │                                                   │             │
│  │  ┌──────────────┐  ┌──────────────────────────┐ │             │
│  │  │   Tables     │  │      Indexes             │ │             │
│  │  ├──────────────┤  ├──────────────────────────┤ │             │
│  │  │ • accounts   │  │ • username_idx           │ │             │
│  │  │ • tags       │  │ • account_id_idx         │ │             │
│  │  │ • history    │  │ • recorded_at_idx        │ │             │
│  │  └──────────────┘  └──────────────────────────┘ │             │
│  │                                                   │             │
│  └───────────────────────────────────────────────────┘             │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                   External Services                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐        ┌──────────────────┐               │
│  │  TikTok API      │        │  Monitoring      │               │
│  │  (Third-party)   │        │  (Prometheus,    │               │
│  │                  │        │   Grafana, Loki) │               │
│  └──────────────────┘        └──────────────────┘               │
│                                                                   │
└───────────────────────────────────────────────────────────────────┘
```

## Component Details

### 1. Mobile Application
- **Technology**: Expo + React Native
- **Routing**: Expo Router (file-based)
- **State Management**: 
  - TanStack Query (server state, caching)
  - Zustand (client state, persistence)
- **UI**: Lucide React Native icons, Expo Image, Safe Area Context
- **Features**:
  - Account dashboard with real-time metrics
  - Pull-to-refresh functionality
  - Tag-based filtering
  - Dark/light theme
  - Responsive design

### 2. Web Application
- **Technology**: React Native Web + Nginx
- **Build**: Expo web export
- **Deployment**: Static files served by Nginx
- **Features**:
  - Shared codebase with mobile
  - Progressive Web App (PWA) ready
  - Production-optimized bundles
  - Security headers

### 3. API Server
- **Technology**: Node.js + Express.js
- **Architecture**: RESTful API
- **Middleware Stack**:
  - Helmet (security headers)
  - CORS (cross-origin requests)
  - Rate limiting (DDoS protection)
  - Body parser (JSON/URL-encoded)
  - Request logger (Winston)
- **Endpoints**:
  - `/health` - Liveness probe
  - `/ready` - Readiness probe
  - `/api/tiktok-accounts` - Account CRUD
  - `/api/tags` - Tag management
- **Features**:
  - Graceful shutdown
  - Structured logging
  - Error handling
  - Database connection pooling

### 4. Polling Worker
- **Technology**: Node.js + node-cron
- **Purpose**: Background job processing
- **Jobs**:
  - Account data updates (hourly)
  - Daily status reset (midnight)
- **Features**:
  - Independent health monitoring
  - Configurable schedules
  - Error recovery
  - Separate from API server

### 5. PostgreSQL Database
- **Version**: PostgreSQL 15
- **Schema**:
  ```sql
  tiktok_accounts (
    id, username, profile_image_url, followers,
    follower_growth, posted_today, last_video_views,
    last_updated, created_at
  )
  
  tags (
    id, name, color, created_at
  )
  
  account_tags (
    account_id, tag_id
  )
  
  follower_history (
    id, account_id, followers, recorded_at
  )
  
  schema_migrations (
    version, applied_at
  )
  ```
- **Features**:
  - ACID compliance
  - Connection pooling
  - Indexes on frequently queried columns
  - Cascade deletes for referential integrity

## Data Flow

### Account Creation Flow
```
1. User submits username via Mobile/Web
   │
   ▼
2. API validates input
   │
   ▼
3. API fetches data from TikTok service
   │
   ▼
4. API begins transaction
   │
   ├─▶ Insert into tiktok_accounts
   │
   └─▶ Insert into follower_history
   │
   ▼
5. API commits transaction
   │
   ▼
6. API returns created account
   │
   ▼
7. Mobile/Web updates UI
```

### Account Update Flow (Worker)
```
1. Cron triggers worker (hourly)
   │
   ▼
2. Worker queries all accounts
   │
   ▼
3. For each account:
   │
   ├─▶ Fetch latest data from TikTok
   │
   ├─▶ Calculate follower growth
   │
   ├─▶ Update tiktok_accounts table
   │
   └─▶ Insert into follower_history
   │
   ▼
4. Worker logs results
   │
   ▼
5. Next scheduled run
```

## Security Architecture

### Network Security
- HTTPS/TLS in production (via reverse proxy)
- CORS configured for allowed origins
- Rate limiting per IP address
- Helmet security headers

### Application Security
- SQL injection prevention (parameterized queries)
- Input validation and sanitization
- JWT for authentication (ready for implementation)
- Non-root users in Docker containers

### Secrets Management
- Environment variables for configuration
- Docker secrets in production
- No secrets in code or version control
- Support for external secret managers

## Scalability Design

### Horizontal Scaling
- **API Server**: Stateless, can scale to N instances
- **Worker**: Can run multiple instances with distributed locks
- **Database**: Primary-replica replication for read scaling
- **Web**: Static assets served from CDN

### Vertical Scaling
- Resource limits configured in Docker
- Connection pooling to manage database load
- Efficient queries with proper indexing

### Caching Strategy
- Client-side caching (TanStack Query)
- Database query result caching (future)
- CDN caching for static assets

## Monitoring & Observability

### Metrics (Prometheus-ready)
- HTTP request rate, duration, errors
- Database connection pool status
- Account update success/failure rate
- Worker execution time

### Logging (Structured JSON)
- Request/response logging
- Error logging with stack traces
- Audit logging for sensitive operations
- Log aggregation (Loki-ready)

### Health Checks
- Liveness probes (`/health`)
- Readiness probes (`/ready`)
- Database connectivity checks
- Worker health endpoint

### Alerting
- High error rate
- API server down
- Database connection issues
- Worker failures

## Deployment Strategies

### Development
- Docker Compose with hot-reload
- Local database
- Mock TikTok API

### Staging
- Docker Compose or Kubernetes
- Separate database
- Real or sandboxed TikTok API

### Production
- Kubernetes or Docker Swarm
- High-availability database (RDS, Cloud SQL)
- Load balancer (Nginx, HAProxy, cloud LB)
- Multiple replicas of each service
- Blue-green or rolling deployments

## Technology Choices

### Why Node.js?
- JavaScript/TypeScript across stack
- Large ecosystem (npm)
- Good for I/O-bound operations
- Easy containerization

### Why PostgreSQL?
- ACID compliance (data integrity)
- Rich query capabilities
- JSON support for flexible schemas
- Mature, battle-tested

### Why Docker?
- Environment consistency
- Easy scaling
- Service isolation
- Simplified deployment

### Why React Native?
- Code sharing (mobile + web)
- Large component ecosystem
- Hot reload for productivity
- Native performance

## Future Enhancements

### Phase 2
- [ ] User authentication and multi-tenancy
- [ ] Real-time updates via WebSockets
- [ ] Advanced analytics dashboard
- [ ] Email/SMS notifications
- [ ] Export data (CSV, PDF)

### Phase 3
- [ ] Multiple social platform support
- [ ] Machine learning predictions
- [ ] Competitor analysis
- [ ] Custom reporting
- [ ] API for third-party integrations

### Infrastructure
- [ ] Kubernetes deployment
- [ ] Service mesh (Istio)
- [ ] Message queue (RabbitMQ, Kafka)
- [ ] Redis caching layer
- [ ] Elasticsearch for search

## References

- [The Twelve-Factor App](https://12factor.net/)
- [Microservices Patterns](https://microservices.io/patterns/index.html)
- [Docker Best Practices](https://docs.docker.com/develop/dev-best-practices/)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)
- [React Native Architecture](https://reactnative.dev/docs/architecture-overview)
