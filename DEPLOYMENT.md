# Deployment Guide

This guide covers deploying the TikTok Tracker application to various environments.

## 📋 Pre-Deployment Checklist

### Security
- [ ] All secrets rotated from defaults
- [ ] Strong `JWT_SECRET` generated
- [ ] Database password changed
- [ ] HTTPS/TLS enabled
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] Security headers configured

### Configuration
- [ ] Environment variables set
- [ ] Database connection verified
- [ ] External API keys configured
- [ ] Logging configured
- [ ] Monitoring enabled
- [ ] Backup strategy in place

### Testing
- [ ] All tests passing
- [ ] Load testing completed
- [ ] Security scanning done
- [ ] Health checks verified

## 🐳 Docker Compose Deployment

### Simple Single-Server Deployment

Best for: Small-scale deployments, staging environments

#### 1. Prepare Server
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo apt install docker-compose-plugin -y

# Verify installation
docker --version
docker compose version
```

#### 2. Deploy Application
```bash
# Clone repository
git clone <repository-url>
cd tiktok-tracker

# Configure environment
cp .env.example .env
nano .env  # Edit with production values

# Start services
docker compose up -d

# Verify
docker compose ps
docker compose logs -f

# Check health
curl http://localhost:3000/health
curl http://localhost:3000/ready
```

#### 3. Configure Reverse Proxy (Nginx)

```nginx
# /etc/nginx/sites-available/tiktok-tracker
server {
    listen 80;
    server_name api.yourdomain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;

    # API backend
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

# Web frontend
server {
    listen 443 ssl http2;
    server_name app.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:19006;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/tiktok-tracker /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 4. SSL/TLS with Let's Encrypt
```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d api.yourdomain.com -d app.yourdomain.com
```

## 🎯 Docker Swarm Deployment

Best for: Medium-scale deployments requiring high availability

#### 1. Initialize Swarm
```bash
# On manager node
docker swarm init --advertise-addr <MANAGER-IP>

# On worker nodes (use token from init output)
docker swarm join --token <TOKEN> <MANAGER-IP>:2377
```

#### 2. Create Secrets
```bash
# Database password
echo "production_db_password" | docker secret create db_password -

# JWT secret
openssl rand -base64 32 | docker secret create jwt_secret -

# TikTok API key
echo "your_api_key" | docker secret create tiktok_api_key -
```

#### 3. Deploy Stack
```bash
# Update docker-compose.yml for swarm (add deploy section)
# See docker-compose.swarm.yml example below

docker stack deploy -c docker-compose.swarm.yml tiktok-tracker
```

#### 4. Manage Stack
```bash
# List services
docker service ls

# Scale service
docker service scale tiktok-tracker_server=3

# View logs
docker service logs tiktok-tracker_server

# Update service
docker service update --image tiktok-tracker-server:v2 tiktok-tracker_server

# Remove stack
docker stack rm tiktok-tracker
```

### docker-compose.swarm.yml Example
```yaml
version: '3.8'

services:
  server:
    image: tiktok-tracker-server:latest
    deploy:
      replicas: 3
      update_config:
        parallelism: 1
        delay: 10s
        order: start-first
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
      resources:
        limits:
          cpus: '0.5'
          memory: 512M
        reservations:
          cpus: '0.25'
          memory: 256M
      placement:
        constraints:
          - node.role == worker
    secrets:
      - db_password
      - jwt_secret
      - tiktok_api_key
    # ... rest of config

secrets:
  db_password:
    external: true
  jwt_secret:
    external: true
  tiktok_api_key:
    external: true
```

## ☸️ Kubernetes Deployment

Best for: Large-scale production deployments

### Prerequisites
```bash
# Install kubectl
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# Verify
kubectl version --client
```

### 1. Create Namespace
```yaml
# k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: tiktok-tracker
```

```bash
kubectl apply -f k8s/namespace.yaml
```

### 2. Create Secrets
```yaml
# k8s/secrets.yaml
apiVersion: v1
kind: Secret
metadata:
  name: tiktok-tracker-secrets
  namespace: tiktok-tracker
type: Opaque
stringData:
  db-password: "production_db_password"
  jwt-secret: "production_jwt_secret"
  tiktok-api-key: "your_api_key"
```

```bash
kubectl apply -f k8s/secrets.yaml
```

### 3. Deploy PostgreSQL
```yaml
# k8s/postgres.yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: postgres-pvc
  namespace: tiktok-tracker
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: postgres
  namespace: tiktok-tracker
spec:
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
      - name: postgres
        image: postgres:15-alpine
        env:
        - name: POSTGRES_DB
          value: tiktok_tracker
        - name: POSTGRES_USER
          value: tiktok_user
        - name: POSTGRES_PASSWORD
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: db-password
        ports:
        - containerPort: 5432
        volumeMounts:
        - name: postgres-storage
          mountPath: /var/lib/postgresql/data
      volumes:
      - name: postgres-storage
        persistentVolumeClaim:
          claimName: postgres-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: tiktok-tracker
spec:
  selector:
    app: postgres
  ports:
  - port: 5432
    targetPort: 5432
```

### 4. Deploy Backend
```yaml
# k8s/server.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: server
  namespace: tiktok-tracker
spec:
  replicas: 3
  selector:
    matchLabels:
      app: server
  template:
    metadata:
      labels:
        app: server
    spec:
      containers:
      - name: server
        image: tiktok-tracker-server:latest
        env:
        - name: NODE_ENV
          value: "production"
        - name: PORT
          value: "3000"
        - name: DATABASE_URL
          value: "postgresql://tiktok_user:$(DB_PASSWORD)@postgres:5432/tiktok_tracker"
        - name: DB_PASSWORD
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: db-password
        - name: JWT_SECRET
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: jwt-secret
        - name: TIKTOK_API_KEY
          valueFrom:
            secretKeyRef:
              name: tiktok-tracker-secrets
              key: tiktok-api-key
        ports:
        - containerPort: 3000
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 3000
          initialDelaySeconds: 10
          periodSeconds: 5
        resources:
          requests:
            cpu: 100m
            memory: 128Mi
          limits:
            cpu: 500m
            memory: 512Mi
---
apiVersion: v1
kind: Service
metadata:
  name: server
  namespace: tiktok-tracker
spec:
  selector:
    app: server
  ports:
  - port: 3000
    targetPort: 3000
  type: ClusterIP
```

### 5. Deploy Ingress
```yaml
# k8s/ingress.yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: tiktok-tracker-ingress
  namespace: tiktok-tracker
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/rate-limit: "100"
spec:
  ingressClassName: nginx
  tls:
  - hosts:
    - api.yourdomain.com
    secretName: tiktok-tracker-tls
  rules:
  - host: api.yourdomain.com
    http:
      paths:
      - path: /
        pathType: Prefix
        backend:
          service:
            name: server
            port:
              number: 3000
```

### 6. Apply All Resources
```bash
kubectl apply -f k8s/
kubectl get pods -n tiktok-tracker
kubectl get svc -n tiktok-tracker
kubectl logs -f deployment/server -n tiktok-tracker
```

## 🌩️ Cloud Platform Deployments

### AWS ECS

1. Create ECR repository
2. Push Docker images
3. Create ECS cluster
4. Define task definitions
5. Create ECS services
6. Configure Application Load Balancer
7. Set up RDS for PostgreSQL

### Google Cloud Run

```bash
# Build and push
gcloud builds submit --tag gcr.io/PROJECT-ID/tiktok-tracker-server

# Deploy
gcloud run deploy tiktok-tracker-server \
  --image gcr.io/PROJECT-ID/tiktok-tracker-server \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### Azure Container Instances

```bash
# Create resource group
az group create --name tiktok-tracker --location eastus

# Deploy container
az container create \
  --resource-group tiktok-tracker \
  --name tiktok-tracker-server \
  --image tiktok-tracker-server:latest \
  --dns-name-label tiktok-tracker \
  --ports 3000
```

## 🔄 Zero-Downtime Deployment

### Blue-Green Deployment

```bash
# Deploy new version (green)
docker service create --name server-green tiktok-tracker-server:v2

# Test green deployment
curl http://server-green:3000/health

# Switch traffic
docker service update --label-add version=active server-green
docker service update --label-rm version=active server-blue

# Remove old version after verification
docker service rm server-blue
```

### Rolling Updates

```bash
# Update with rolling strategy
docker service update \
  --image tiktok-tracker-server:v2 \
  --update-parallelism 1 \
  --update-delay 10s \
  tiktok-tracker_server
```

## 📊 Post-Deployment Verification

```bash
# Health checks
curl https://api.yourdomain.com/health
curl https://api.yourdomain.com/ready

# API functionality
curl https://api.yourdomain.com/api/tiktok-accounts

# Load testing
ab -n 1000 -c 10 https://api.yourdomain.com/api/tiktok-accounts

# Monitor logs
docker service logs -f tiktok-tracker_server

# Database connectivity
docker exec -it postgres psql -U tiktok_user -d tiktok_tracker -c "SELECT COUNT(*) FROM tiktok_accounts;"
```

## 🔙 Rollback Procedures

### Docker Compose
```bash
# Rollback to previous image
docker-compose down
docker pull tiktok-tracker-server:previous-tag
docker-compose up -d
```

### Docker Swarm
```bash
docker service rollback tiktok-tracker_server
```

### Kubernetes
```bash
kubectl rollout undo deployment/server -n tiktok-tracker
kubectl rollout status deployment/server -n tiktok-tracker
```

## 📈 Scaling Guidelines

### Horizontal Scaling
```bash
# Docker Swarm
docker service scale tiktok-tracker_server=5

# Kubernetes
kubectl scale deployment server --replicas=5 -n tiktok-tracker
```

### Auto-scaling (Kubernetes)
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: server-hpa
  namespace: tiktok-tracker
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: server
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

## 🆘 Troubleshooting

See [README.md Troubleshooting section](./README.md#troubleshooting) for common issues and solutions.
