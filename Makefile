.PHONY: help setup up down restart logs build clean test db-backup db-restore health

# Default target
help:
	@echo "TikTok Tracker - Available Commands"
	@echo "===================================="
	@echo ""
	@echo "Setup & Configuration:"
	@echo "  make setup          - Initial project setup"
	@echo "  make env            - Create .env from template"
	@echo ""
	@echo "Docker Operations:"
	@echo "  make up             - Start all services"
	@echo "  make down           - Stop all services"
	@echo "  make restart        - Restart all services"
	@echo "  make build          - Rebuild all containers"
	@echo "  make clean          - Remove containers and volumes"
	@echo ""
	@echo "Development:"
	@echo "  make logs           - View logs (all services)"
	@echo "  make logs-server    - View server logs"
	@echo "  make logs-worker    - View worker logs"
	@echo "  make logs-db        - View database logs"
	@echo "  make shell-server   - Enter server container shell"
	@echo "  make shell-db       - Enter database shell"
	@echo ""
	@echo "Database:"
	@echo "  make db-backup      - Backup database"
	@echo "  make db-restore     - Restore database from backup"
	@echo "  make db-reset       - Reset database (DANGER!)"
	@echo ""
	@echo "Health & Testing:"
	@echo "  make health         - Check service health"
	@echo "  make test           - Run tests"
	@echo ""
	@echo "Production:"
	@echo "  make prod-build     - Build production images"
	@echo "  make prod-up        - Start in production mode"

# Setup
setup: env
	@echo "Installing dependencies..."
	@cd server && npm install
	@cd mobile && npm install
	@echo "Setup complete!"

env:
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo ".env file created. Please edit it with your configuration."; \
	else \
		echo ".env file already exists."; \
	fi

# Docker operations
up:
	docker-compose up -d
	@echo "Services started. Run 'make health' to verify."

down:
	docker-compose down

restart:
	docker-compose restart

build:
	docker-compose build

rebuild:
	docker-compose up -d --build

clean:
	@echo "WARNING: This will remove all containers and volumes!"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose down -v; \
		echo "Cleanup complete."; \
	else \
		echo "Aborted."; \
	fi

# Logs
logs:
	docker-compose logs -f

logs-server:
	docker-compose logs -f server

logs-worker:
	docker-compose logs -f worker

logs-db:
	docker-compose logs -f postgres

logs-web:
	docker-compose logs -f web

# Shell access
shell-server:
	docker-compose exec server sh

shell-worker:
	docker-compose exec worker sh

shell-db:
	docker-compose exec postgres psql -U tiktok_user -d tiktok_tracker

# Database operations
db-backup:
	@mkdir -p server/backups
	@echo "Creating backup..."
	docker-compose exec -T postgres pg_dump -U tiktok_user tiktok_tracker | gzip > server/backups/backup-$$(date +%Y%m%d-%H%M%S).sql.gz
	@echo "Backup created in server/backups/"

db-restore:
	@echo "Available backups:"
	@ls -lh server/backups/
	@read -p "Enter backup filename: " backup; \
	gunzip < server/backups/$$backup | docker-compose exec -T postgres psql -U tiktok_user tiktok_tracker

db-reset:
	@echo "WARNING: This will delete all data!"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker-compose down -v postgres; \
		docker-compose up -d postgres; \
		sleep 5; \
		docker-compose restart server worker; \
		echo "Database reset complete."; \
	else \
		echo "Aborted."; \
	fi

# Health checks
health:
	@echo "Checking service health..."
	@echo "\n=== API Server ==="
	@curl -s http://localhost:3000/health | jq . || echo "Server not responding"
	@echo "\n=== API Readiness ==="
	@curl -s http://localhost:3000/ready | jq . || echo "Server not ready"
	@echo "\n=== Worker ==="
	@curl -s http://localhost:3001/health | jq . || echo "Worker not responding"
	@echo "\n=== Container Status ==="
	@docker-compose ps

status:
	docker-compose ps

# Testing
test:
	@echo "Running backend tests..."
	@cd server && npm test

test-coverage:
	@echo "Running tests with coverage..."
	@cd server && npm run test:coverage

# Production
prod-build:
	docker-compose build --target production

prod-up:
	NODE_ENV=production docker-compose up -d

# Development helpers
dev-server:
	cd server && npm run dev

dev-mobile:
	cd mobile && npx expo start

# Tools
pgadmin:
	docker-compose --profile tools up -d pgadmin
	@echo "PgAdmin available at http://localhost:5050"

# Monitoring
stats:
	docker stats --no-stream

# Update images
pull:
	docker-compose pull

# Security scan
scan:
	@echo "Scanning for vulnerabilities..."
	@cd server && npm audit
	@echo "\nScanning Docker images..."
	@docker scan tiktok-tracker-server:latest || echo "Docker scan not available"
