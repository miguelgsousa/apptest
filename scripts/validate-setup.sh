#!/usr/bin/env bash
set -e

if [ ! -f .env ]; then
  echo "⚠️  .env not found - copying from .env.example"
  cp .env.example .env
fi

echo "✅ Docker version: $(docker --version)"
echo "✅ Docker Compose version: $(docker compose version)"

echo "Checking required files..."
for path in docker-compose.yml server/Dockerfile web/Dockerfile README.md; do
  if [ -e "$path" ]; then
    echo "  ✔ $path"
  else
    echo "  ✖ Missing $path"
    exit 1
  fi
done

echo "All good! Start the stack with 'docker-compose up -d'"
