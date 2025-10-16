# Monitoring & Observability Guide

This guide covers monitoring, logging, and observability for the TikTok Tracker application.

## 📊 Overview

### Monitoring Stack Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Observability Stack                       │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐    ┌──────────────┐    ┌──────────────┐  │
│  │              │    │              │    │              │  │
│  │  Prometheus  │◄───┤  Grafana     │    │  Loki        │  │
│  │  (Metrics)   │    │  (Dashboard) │    │  (Logs)      │  │
│  │              │    │              │    │              │  │
│  └──────┬───────┘    └──────────────┘    └───────▲──────┘  │
│         │                                          │         │
│         └──────────────┬───────────────────────────┘         │
│                        │                                     │
│  ┌─────────────────────▼──────────────────────────┐         │
│  │                                                 │         │
│  │              Application Services               │         │
│  │    (Server, Worker, Database, Web)             │         │
│  │                                                 │         │
│  └─────────────────────────────────────────────────┘         │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## 🔍 Health Checks

### Built-in Health Endpoints

All services expose health check endpoints:

#### API Server
```bash
# Liveness check (is the service running?)
curl http://localhost:3000/health

# Response
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "uptime": 3600,
  "environment": "production"
}

# Readiness check (can the service accept traffic?)
curl http://localhost:3000/ready

# Response
{
  "status": "ready",
  "database": "connected",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

#### Polling Worker
```bash
curl http://localhost:3001/health
```

#### Web Application
```bash
curl http://localhost:19006/health
```

### Docker Health Checks

Health checks are built into Docker containers:

```bash
# Check container health
docker ps

# View health check logs
docker inspect --format='{{json .State.Health}}' tiktok-tracker-server | jq
```

## 📝 Structured Logging

### Log Levels

- **error**: Error events that might still allow the application to continue
- **warn**: Warning messages for potentially harmful situations
- **info**: Informational messages highlighting progress
- **debug**: Detailed information for debugging

### Log Format

All logs are structured JSON for easy parsing:

```json
{
  "timestamp": "2024-01-15T10:30:00.123Z",
  "level": "info",
  "message": "HTTP Request",
  "service": "tiktok-tracker-api",
  "environment": "production",
  "metadata": {
    "method": "GET",
    "url": "/api/tiktok-accounts",
    "status": 200,
    "duration": "45ms",
    "ip": "192.168.1.100"
  }
}
```

### Viewing Logs

#### Docker Compose
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f server

# Last 100 lines
docker-compose logs --tail=100 server

# Follow with grep
docker-compose logs -f | grep ERROR

# JSON parsing
docker-compose logs server | jq 'select(.level == "error")'
```

#### Log Files

Logs are persisted to files in `server/logs/`:

```bash
# View error logs
tail -f server/logs/error.log

# View all logs
tail -f server/logs/combined.log

# Parse JSON logs
cat server/logs/combined.log | jq 'select(.metadata.duration > "100ms")'
```

### Log Aggregation

#### Using Loki (Recommended)

1. **Add Loki to docker-compose.yml**

```yaml
  loki:
    image: grafana/loki:latest
    ports:
      - "3100:3100"
    volumes:
      - ./monitoring/loki-config.yml:/etc/loki/local-config.yaml
      - loki_data:/loki
    networks:
      - tiktok-network

  promtail:
    image: grafana/promtail:latest
    volumes:
      - ./server/logs:/var/log/app
      - ./monitoring/promtail-config.yml:/etc/promtail/config.yml
    command: -config.file=/etc/promtail/config.yml
    networks:
      - tiktok-network
```

2. **Loki Configuration** (`monitoring/loki-config.yml`)

```yaml
auth_enabled: false

server:
  http_listen_port: 3100

ingester:
  lifecycler:
    address: 127.0.0.1
    ring:
      kvstore:
        store: inmemory
      replication_factor: 1
  chunk_idle_period: 5m
  chunk_retain_period: 30s

schema_config:
  configs:
    - from: 2020-05-15
      store: boltdb
      object_store: filesystem
      schema: v11
      index:
        prefix: index_
        period: 168h

storage_config:
  boltdb:
    directory: /loki/index
  filesystem:
    directory: /loki/chunks

limits_config:
  enforce_metric_name: false
  reject_old_samples: true
  reject_old_samples_max_age: 168h
```

3. **Promtail Configuration** (`monitoring/promtail-config.yml`)

```yaml
server:
  http_listen_port: 9080

positions:
  filename: /tmp/positions.yaml

clients:
  - url: http://loki:3100/loki/api/v1/push

scrape_configs:
  - job_name: app-logs
    static_configs:
      - targets:
          - localhost
        labels:
          job: tiktok-tracker
          __path__: /var/log/app/*.log
```

## 📈 Metrics with Prometheus

### Setup Prometheus

1. **Install prom-client**

```bash
cd server
npm install prom-client
```

2. **Add metrics endpoint** (`server/src/routes/metrics.js`)

```javascript
const express = require('express');
const router = express.Router();
const client = require('prom-client');

// Create a Registry
const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  registers: [register],
});

const accountsTotal = new client.Gauge({
  name: 'tiktok_accounts_total',
  help: 'Total number of TikTok accounts',
  registers: [register],
});

const followerGrowthTotal = new client.Gauge({
  name: 'tiktok_follower_growth_total',
  help: 'Total follower growth across all accounts',
  registers: [register],
});

// Expose metrics endpoint
router.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

module.exports = { router, httpRequestDuration, accountsTotal, followerGrowthTotal };
```

3. **Update metrics in application**

```javascript
// In server/src/index.js
const { router: metricsRouter, httpRequestDuration } = require('./routes/metrics');

app.use('/metrics', metricsRouter);

// Track request duration
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    httpRequestDuration
      .labels(req.method, req.route?.path || req.path, res.statusCode)
      .observe(duration);
  });
  next();
});
```

4. **Add Prometheus to docker-compose.yml**

```yaml
  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
    networks:
      - tiktok-network
```

5. **Prometheus Configuration** (`monitoring/prometheus.yml`)

```yaml
global:
  scrape_interval: 15s
  evaluation_interval: 15s

scrape_configs:
  - job_name: 'tiktok-tracker-api'
    static_configs:
      - targets: ['server:3000']
    metrics_path: '/metrics'

  - job_name: 'tiktok-tracker-worker'
    static_configs:
      - targets: ['worker:3001']
    metrics_path: '/metrics'

  - job_name: 'postgres'
    static_configs:
      - targets: ['postgres-exporter:9187']
```

## 📊 Dashboards with Grafana

### Setup Grafana

1. **Add to docker-compose.yml**

```yaml
  grafana:
    image: grafana/grafana:latest
    ports:
      - "3001:3000"
    volumes:
      - grafana_data:/var/lib/grafana
      - ./monitoring/grafana/dashboards:/etc/grafana/provisioning/dashboards
      - ./monitoring/grafana/datasources:/etc/grafana/provisioning/datasources
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=${GRAFANA_PASSWORD:-admin}
      - GF_USERS_ALLOW_SIGN_UP=false
    networks:
      - tiktok-network
```

2. **Configure Data Sources** (`monitoring/grafana/datasources/datasources.yml`)

```yaml
apiVersion: 1

datasources:
  - name: Prometheus
    type: prometheus
    access: proxy
    url: http://prometheus:9090
    isDefault: true

  - name: Loki
    type: loki
    access: proxy
    url: http://loki:3100
```

3. **Create Dashboard** (`monitoring/grafana/dashboards/tiktok-tracker.json`)

Example dashboard JSON for key metrics:
- Request rate
- Response time (p50, p95, p99)
- Error rate
- Active accounts
- Follower growth
- Database connections

### Key Metrics to Monitor

#### Application Metrics
- Request throughput (requests/second)
- Response time percentiles
- Error rate (4xx, 5xx)
- Active connections

#### Business Metrics
- Total TikTok accounts
- Total follower growth
- Accounts updated (last hour)
- Failed account updates

#### System Metrics
- CPU usage
- Memory usage
- Disk I/O
- Network I/O

#### Database Metrics
- Query duration
- Active connections
- Database size
- Slow queries

## 🚨 Alerting

### Alert Rules

Create alert rules in Prometheus (`monitoring/alerts.yml`):

```yaml
groups:
  - name: tiktok-tracker
    interval: 30s
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High error rate detected"
          description: "Error rate is {{ $value }}% over the last 5 minutes"

      - alert: APIDown
        expr: up{job="tiktok-tracker-api"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: "API server is down"
          description: "API server has been down for more than 1 minute"

      - alert: HighResponseTime
        expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m])) > 1
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "High response time"
          description: "95th percentile response time is {{ $value }}s"

      - alert: DatabaseConnectionsFull
        expr: pg_stat_database_numbackends / pg_settings_max_connections > 0.8
        for: 5m
        labels:
          severity: warning
        annotations:
          summary: "Database connections near limit"
          description: "Database is using {{ $value }}% of max connections"
```

### Notification Channels

Configure Alertmanager (`monitoring/alertmanager.yml`):

```yaml
global:
  resolve_timeout: 5m

route:
  group_by: ['alertname', 'cluster']
  group_wait: 10s
  group_interval: 10s
  repeat_interval: 12h
  receiver: 'default'

receivers:
  - name: 'default'
    email_configs:
      - to: 'alerts@example.com'
        from: 'alertmanager@example.com'
        smarthost: 'smtp.example.com:587'
        auth_username: 'alertmanager@example.com'
        auth_password: 'password'

    slack_configs:
      - api_url: 'https://hooks.slack.com/services/YOUR/WEBHOOK/URL'
        channel: '#alerts'
        title: 'Alert: {{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.description }}{{ end }}'
```

## 🔧 Application Performance Monitoring (APM)

### Using New Relic

```javascript
// server/src/index.js (first line)
require('newrelic');

// newrelic.js
exports.config = {
  app_name: ['TikTok Tracker API'],
  license_key: process.env.NEW_RELIC_LICENSE_KEY,
  logging: {
    level: 'info'
  }
};
```

### Using Datadog

```javascript
const tracer = require('dd-trace').init({
  hostname: process.env.DD_AGENT_HOST,
  port: process.env.DD_TRACE_AGENT_PORT,
  service: 'tiktok-tracker-api',
  env: process.env.NODE_ENV
});
```

## 📱 Uptime Monitoring

### External Monitoring Services

- **UptimeRobot**: Free tier for basic uptime monitoring
- **Pingdom**: Comprehensive monitoring and alerting
- **StatusCake**: Uptime and performance monitoring
- **Better Uptime**: Modern uptime monitoring with status pages

### Self-Hosted Options

#### Uptime Kuma

```yaml
  uptime-kuma:
    image: louislam/uptime-kuma:latest
    ports:
      - "3002:3001"
    volumes:
      - uptime_kuma_data:/app/data
    networks:
      - tiktok-network
```

## 📊 Monitoring Checklist

- [ ] Health checks configured for all services
- [ ] Structured logging implemented
- [ ] Log aggregation (Loki or similar) set up
- [ ] Metrics collection (Prometheus) configured
- [ ] Dashboards (Grafana) created
- [ ] Alert rules defined
- [ ] Notification channels configured
- [ ] Uptime monitoring enabled
- [ ] Database monitoring active
- [ ] Resource limits set
- [ ] Backup monitoring in place
- [ ] Performance baselines established

## 🆘 Troubleshooting

### High Memory Usage
```bash
# Check container stats
docker stats

# View memory details
docker inspect tiktok-tracker-server | jq '.[].HostConfig.Memory'
```

### Slow Queries
```sql
-- Enable slow query logging
ALTER SYSTEM SET log_min_duration_statement = 1000;
SELECT pg_reload_conf();

-- View slow queries
SELECT * FROM pg_stat_statements 
ORDER BY mean_exec_time DESC 
LIMIT 10;
```

### High Error Rate
```bash
# Check error logs
docker-compose logs server | grep '"level":"error"'

# View error metrics
curl http://localhost:3000/metrics | grep http_requests_total | grep '5..'
```

## 📚 Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [Grafana Documentation](https://grafana.com/docs/)
- [Loki Documentation](https://grafana.com/docs/loki/)
- [Winston Logger](https://github.com/winstonjs/winston)
- [Node.js Best Practices - Monitoring](https://github.com/goldbergyoni/nodebestpractices#6-going-to-production-practices)
