# Multi-stage build for web application
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app

# Copy mobile package files (web uses the mobile code)
COPY ../mobile/package.json ../mobile/package-lock.json* ./

# Install dependencies
RUN npm ci && \
    npm cache clean --force

# Development stage
FROM base AS development
WORKDIR /app

# Copy package files
COPY ../mobile/package.json ../mobile/package-lock.json* ./

# Install all dependencies
RUN npm ci

# Copy mobile source code
COPY ../mobile .

# Expose port for Expo web
EXPOSE 19006

# Start development server
CMD ["npx", "expo", "start", "--web", "--host", "0.0.0.0"]

# Build stage
FROM base AS builder
WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy mobile source
COPY ../mobile .

# Build for web
RUN npx expo export:web

# Production stage
FROM nginx:alpine AS production

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
