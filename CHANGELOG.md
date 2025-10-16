# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Full containerization with Docker and Docker Compose
- PostgreSQL database service with volume persistence
- Backend API server with Express.js
  - TikTok account management endpoints
  - Tag management endpoints
  - Health and readiness checks
  - Structured logging with Winston
  - Rate limiting and security headers
- Polling worker service for scheduled account updates
  - Hourly account data updates
  - Daily posting status reset
  - Independent health monitoring
- Web application deployment with Nginx
- Comprehensive documentation
  - Architecture overview
  - Quick start guide
  - Deployment guide (Docker Compose, Swarm, Kubernetes)
  - Secrets management guide
  - Monitoring and observability guide
  - Contributing guidelines
- Production-ready build scripts
- CI/CD pipeline example (GitHub Actions)
- Database migration system
- Health check endpoints for all services
- Makefile for convenience commands
- Environment configuration templates
- Docker multi-stage builds for optimization
- Graceful shutdown handling
- Database backup/restore procedures

### Changed
- Externalized all configuration to environment variables
- Improved security with Helmet and CORS configuration
- Enhanced error handling and logging
- Updated .gitignore for comprehensive coverage

### Security
- Secrets management documentation and best practices
- Docker secrets support
- Non-root users in production containers
- Rate limiting on API endpoints
- Security headers (Helmet)

## [1.0.0] - Initial Release

### Added
- Mobile application with Expo and React Native
- TikTok account tracking interface
- Follower growth analytics
- Tag-based account organization
- Pull-to-refresh functionality
- Dark/light theme support
- Safe area context handling
- Custom icons with Lucide React Native

[Unreleased]: https://github.com/username/tiktok-tracker/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/username/tiktok-tracker/releases/tag/v1.0.0
