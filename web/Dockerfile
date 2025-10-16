# syntax=docker/dockerfile:1

FROM node:18-alpine AS base
WORKDIR /app

FROM base AS deps
COPY mobile/package.json mobile/package-lock.json* ./
RUN npm install && npm cache clean --force

FROM base AS development
WORKDIR /app
COPY mobile/package.json mobile/package-lock.json* ./
RUN npm install && npm cache clean --force
COPY mobile ./
EXPOSE 19006
CMD ["npx", "expo", "start", "--web", "--host", "0.0.0.0"]

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY mobile ./
RUN npx expo export --platform web

FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -q -O - http://localhost/health || exit 1
