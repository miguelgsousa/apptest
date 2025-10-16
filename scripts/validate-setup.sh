#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔍 TikTok Tracker - Setup Validation"
echo "===================================="
echo ""

# Check Docker
echo -n "Checking Docker... "
if command -v docker &> /dev/null; then
    DOCKER_VERSION=$(docker --version | cut -d ' ' -f3 | cut -d ',' -f1)
    echo -e "${GREEN}✓${NC} Docker $DOCKER_VERSION"
else
    echo -e "${RED}✗${NC} Docker not found"
    exit 1
fi

# Check Docker Compose
echo -n "Checking Docker Compose... "
if docker compose version &> /dev/null; then
    COMPOSE_VERSION=$(docker compose version | cut -d ' ' -f4)
    echo -e "${GREEN}✓${NC} Docker Compose $COMPOSE_VERSION"
elif command -v docker-compose &> /dev/null; then
    COMPOSE_VERSION=$(docker-compose --version | cut -d ' ' -f4 | cut -d ',' -f1)
    echo -e "${GREEN}✓${NC} Docker Compose $COMPOSE_VERSION"
else
    echo -e "${RED}✗${NC} Docker Compose not found"
    exit 1
fi

# Check environment files
echo -n "Checking .env file... "
if [ -f ".env" ]; then
    echo -e "${GREEN}✓${NC} Found"
else
    echo -e "${YELLOW}⚠${NC} Not found - copying from .env.example"
    cp .env.example .env
fi

# Check directory structure
echo ""
echo "Checking directory structure:"

check_dir() {
    if [ -d "$1" ]; then
        echo -e "  ${GREEN}✓${NC} $1"
    else
        echo -e "  ${RED}✗${NC} $1 missing"
    fi
}

check_file() {
    if [ -f "$1" ]; then
        echo -e "  ${GREEN}✓${NC} $1"
    else
        echo -e "  ${RED}✗${NC} $1 missing"
    fi
}

check_dir "server"
check_dir "server/src"
check_dir "server/src/routes"
check_dir "server/src/services"
check_dir "server/src/db"
check_dir "server/src/worker"
check_dir "server/src/utils"
check_dir "mobile"
check_dir "web"

echo ""
echo "Checking key files:"
check_file "docker-compose.yml"
check_file "server/Dockerfile"
check_file "server/package.json"
check_file "server/src/index.js"
check_file "server/src/db/connection.js"
check_file "server/src/routes/tiktok-accounts.js"
check_file "server/src/worker/polling-worker.js"
check_file "README.md"
check_file "Makefile"

echo ""
echo "Checking documentation:"
check_file "QUICKSTART.md"
check_file "DEPLOYMENT.md"
check_file "MONITORING.md"
check_file "SECRETS_MANAGEMENT.md"
check_file "CONTRIBUTING.md"

echo ""
echo -e "${GREEN}✓${NC} Setup validation complete!"
echo ""
echo "Next steps:"
echo "  1. Review and edit .env file with your configuration"
echo "  2. Run: docker-compose up -d"
echo "  3. Wait for services to start (about 30 seconds)"
echo "  4. Check health: curl http://localhost:3000/health"
echo ""
echo "For more information, see:"
echo "  - QUICKSTART.md for quick start guide"
echo "  - README.md for full documentation"
echo "  - make help for available commands"
