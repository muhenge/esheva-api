# Esheva API

Esheva API is a NestJS + TypeScript backend for a marketplace app with:
- Individual and shop accounts
- JWT cookie-based authentication
- OAuth (Google, Microsoft, Apple)
- Product/post listing management with image uploads
- Post view tracking (`views` + `viewCount` in payloads)

## Tech Stack
- NestJS 11
- TypeScript 5
- TypeORM 0.3
- PostgreSQL 15
- Swagger/OpenAPI
- Multer + Cloudinary (or local uploads)
- Docker + docker-compose

## Table of Contents
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Production Deployment](#production-deployment)
- [Run Locally](#run-locally)
- [Run with Docker](#run-with-docker)
- [Database Migrations and Seed](#database-migrations-and-seed)
- [API Access and Security](#api-access-and-security)
- [Main Endpoints](#main-endpoints)
- [View Tracking](#view-tracking)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)

## Project Structure

```text
src/
  auth/          Authentication, JWT guards, OAuth strategies
  users/         User profiles and account management
  post/          Product posts, feeds, search, images, views
  config/        Database and storage configuration
  migrations/    TypeORM migrations
```

## Prerequisites
- Node.js 18+
- npm 9+
- PostgreSQL 15+ (if running locally without Docker)
- Docker + Docker Compose (optional, recommended)

## Environment Variables
Create your local env file:

```bash
cp .env.example .env
```

Important variables (from `.env.example`):

```env
# App
PORT=3000

# Database
DB_TYPE=postgres
DB_HOST=db
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_NAME=esheva_api
DB_SSL=false

# Security
API_KEY=your_api_key_here
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRATION_TIME=3600
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key
JWT_REFRESH_EXPIRATION_TIME=604800

# Storage
USE_CLOUDINARY=false
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Frontend (OAuth redirect target)
FRONTEND_URL=http://localhost:3000

# OAuth (optional)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_CALLBACK_URL=http://localhost:8090/api/auth/google/callback
MICROSOFT_CLIENT_ID=...
MICROSOFT_CLIENT_SECRET=...
MICROSOFT_CALLBACK_URL=http://localhost:8090/api/auth/microsoft/callback
APPLE_CLIENT_ID=...
APPLE_TEAM_ID=...
APPLE_KEY_ID=...
APPLE_PRIVATE_KEY_LOCATION=./apple-private-key.p8
APPLE_CALLBACK_URL=http://localhost:8090/api/auth/apple/callback
```

Notes:
- The app currently listens on port `8090` in `src/main.ts`.
- Every API request (except Swagger docs) must include `x-api-key`.
- For Neon Postgres in production, use your Neon host/user/password/database in `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, and `DB_NAME`.
- Set `DB_SSL=true` for Neon in production.

## Production Deployment

Production API docs (Swagger):
- `https://esheva-api.vercel.app/api/docs`

Production notes:
- Platform: Vercel
- Database: Neon PostgreSQL
- Ensure production environment variables are configured in Vercel project settings.

Example Neon production DB settings:

```env
DB_TYPE=postgres
DB_HOST=<your-neon-host>
DB_PORT=5432
DB_USERNAME=<your-neon-username>
DB_PASSWORD=<your-neon-password>
DB_NAME=<your-neon-database>
DB_SSL=true
```

## Run Locally

```bash
npm install
cp .env.example .env
# edit .env
npm run migration:run
npm run start:dev
```

API base URL:
- `http://localhost:8090/api`

Swagger docs:
- `http://localhost:8090/api/docs`

## Run with Docker

### Quick start

```bash
./run.sh dev-start
```

This will:
- Build and start `api-dev` + `db`
- Wait for PostgreSQL to be healthy
- Run pending migrations

### Manual docker commands

```bash
./run.sh up         # production compose file
./run.sh down
./run.sh logs

./run.sh dev        # dev compose
./run.sh dev-down
```

Default docker ports:
- API: `8090`
- Postgres: host `5433` -> container `5432`

## Database Migrations and Seed

Local npm commands:

```bash
npm run migration:generate -- src/migrations/YourMigrationName
npm run migration:create -- src/migrations/YourMigrationName
npm run migration:run
npm run migration:revert
npm run migration:show
npm run seed
```

Docker helper commands:

```bash
./run.sh migrate:generate YourMigrationName
./run.sh migrate:create YourMigrationName
./run.sh migrate:run
./run.sh migrate:revert
./run.sh migrate:show
./run.sh seed
```

## API Access and Security

### Required API key
All routes (except docs) require:

```http
x-api-key: <API_KEY from .env>
```

### Auth model
- Login sets JWT cookies (access + refresh)
- Protected routes use `JwtGuard`
- Some endpoints also support Bearer auth in Swagger

### Global API prefix
All endpoints are under `/api`.

## Main Endpoints

### Auth (`/api/auth`)
- `POST /signup` - Register individual or shop account
- `POST /signin` - Login
- `GET /refresh` - Refresh JWT token
- `DELETE /logout` - Logout
- `GET /profile` - Current user profile (auth)
- `PUT /change-password` - Change password (auth)
- `POST /forgot-password` - Request reset code
- `POST /reset-password` - Reset password
- `GET /google`, `/google/callback` - Google OAuth
- `GET /microsoft`, `/microsoft/callback` - Microsoft OAuth
- `GET /apple`, `/apple/callback` - Apple OAuth

### Users (`/api/users`)
- `POST /register` - Alternative registration endpoint
- `GET /profile/:id` - Public profile + paginated user posts (auth)
- `PATCH /profile` - Update own profile (auth)
- `DELETE /delete-account` - Soft-delete account (auth)

### Posts (`/api/posts`)
- `POST /` - Create post with image upload (auth)
- `PATCH /:id` - Update post details/images (auth, owner only)
- `PATCH /:id/status` - Update post status (auth, owner only)
- `GET /feed` - Paginated available products
- `GET /feed/cursor` - Cursor-based feed
- `GET /feed/search` - Filtered search
- `GET /:id` - Get post details
- `POST /:id/view` - Track a product view and return updated post
- `DELETE /:id` - Delete post (auth)
- `GET /test-cloudinary` - Cloudinary connectivity test

## View Tracking
- `PostEntity` stores `views` (integer counter).
- API responses now include both:
  - `views` (DB field)
  - `viewCount` (frontend-friendly alias)
- `POST /api/posts/:id/view` increments views atomically.
- `viewCount` is included in feed, detail, and user profile post payloads.

## Scripts

```bash
# App lifecycle
npm run start
npm run start:dev
npm run start:debug
npm run build
npm run start:prod

# Quality and tests
npm run lint
npm run format
npm run test
npm run test:watch
npm run test:cov
npm run test:e2e

# DB
npm run migration:generate
npm run migration:create
npm run migration:run
npm run migration:revert
npm run migration:show
npm run seed
```

## Troubleshooting

- `401 Unauthorized` on every endpoint:
  - Ensure `x-api-key` header matches `API_KEY` in `.env`.

- OAuth routes return `503`:
  - Configure the corresponding OAuth environment variables.

- Image upload issues:
  - Check `USE_CLOUDINARY` and Cloudinary credentials.
  - In local mode, uploaded files are served from `/uploads`.

- Database connection errors:
  - Confirm `DB_*` values and PostgreSQL availability.
  - For Docker, ensure containers are running and healthy.

- Port confusion:
  - Server is configured to listen on `8090` in current code.
