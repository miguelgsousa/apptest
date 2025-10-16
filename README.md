# TikTok Monitoring Platform

This repository contains the mobile client and backend server for the TikTok monitoring platform. The backend provides REST APIs with PostgreSQL persistence and authentication, while the Expo-based mobile client consumes these services.

## Project structure

```
├── mobile/   # Expo + React Native application
└── server/   # Node.js + TypeScript backend (Express, Prisma, PostgreSQL)
```

## Backend server

The backend is located in `server/` and is responsible for:

- Authenticating users with hashed passwords and JWT-based sessions
- Managing monitored TikTok accounts and their follower metrics
- Serving REST APIs with validation, pagination, and error handling
- Documenting the API via OpenAPI/Swagger at `/api/docs`
- Providing Socket.IO hooks for future real-time updates

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### Setup

1. Install dependencies:

   ```bash
   cd server
   npm install
   ```

2. Create a `.env` file in the repository root based on [.env.example](./.env.example) and update the values as needed.

3. Apply the Prisma migrations and generate the client:

   ```bash
   npm run prisma:generate
   npm run prisma:deploy
   ```

4. Seed the default admin user (uses the credentials from the `.env` file):

   ```bash
   npm run prisma:seed
   ```

5. Start the development server:

   ```bash
   npm run dev
   ```

   The server runs on `http://localhost:4000` by default. The OpenAPI documentation will be available at `http://localhost:4000/api/docs`.

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the server in development mode with hot reloading |
| `npm run build` | Compiles the TypeScript source to JavaScript in `dist/` |
| `npm start` | Runs the compiled server |
| `npm run lint` | Lints the source code |
| `npm run prisma:generate` | Generates Prisma client types |
| `npm run prisma:migrate` | Runs interactive development migrations |
| `npm run prisma:deploy` | Applies migrations in non-interactive environments |
| `npm run prisma:seed` | Seeds the database with the default admin user |

### API overview

All API responses are JSON. Authentication uses a Bearer token obtained via `POST /api/auth/login`.

- `POST /api/auth/login` — Authenticate with email/password and receive a JWT.
- `GET /api/accounts` — List monitored accounts with pagination (protected).
- `POST /api/accounts` — Create a new TikTok account to monitor (protected).
- `DELETE /api/accounts/:id` — Delete an account (protected).
- `GET /api/accounts/:id/metrics` — Fetch follower metric history (protected).

Rate limiting applies to all `/api/*` endpoints (100 requests per 15 minutes per IP).

## Mobile application

The Expo application lives in `mobile/`. Follow the instructions in that directory to run the mobile client once the backend is available.
