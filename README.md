# Esheva API

Esheva API is a NestJS + TypeScript backend for a marketplace app featuring:
- Individual and shop account types (streamlined registration)
- JWT cookie-based authentication and profile management
- OAuth (Google, Microsoft, Apple)
- Product/post listing management with rich metadata and search
- Multi-image uploads supporting JPEG, PNG, WebP, HEIC/HEIF up to 10MB per image
- Automatic image optimization and WebP transcoding via Cloudinary
- Real-time post metrics: view tracking (`views`, `viewCount`) and like/unlike actions (`likes`, `likeCount`)
- Dynamic database seeding with realistic fashion items and test accounts

## Tech Stack
- NestJS 11
- TypeScript 5
- TypeORM 0.3
- PostgreSQL 15
- Swagger/OpenAPI
- Multer + Cloudinary (or local disk uploads)
- Docker + Docker Compose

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
- [Post Metrics: Views and Likes](#post-metrics-views-and-likes)
- [Media and Image Uploads](#media-and-image-uploads)
- [Scripts](#scripts)
- [Troubleshooting](#troubleshooting)

## Project Structure

```text
src/
  auth/          Authentication, JWT guards, OAuth strategies
  users/         User profiles, account types, avatar uploads
  post/          Product posts, feed, search, likes, views, image associations
  config/        Database (TypeORM/Postgres) and storage (Multer/Cloudinary) configs
  database/      Database seeders (Faker-powered users, shops, and products)
  migrations/    TypeORM migrations
```

## Prerequisites
- Node.js 18+
- npm 9+
- PostgreSQL 15+ (if running locally without Docker)
- Docker + Docker Compose (optional, recommended)

## Environment Variables
Create your local environment file:

```bash
cp .env.example .env
```

Important variables (from `.env.example`):

```env
# App
PORT=3000

# Database (PostgreSQL) - Option A: Individual connection params
DB_TYPE=postgres
DB_HOST=db
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=password
DB_NAME=esheva_api
DB_SSL=false

# Database - Option B: Connection URL (e.g. Neon, Supabase, Render)
# DATABASE_URL=postgres://user:password@host:5432/esheva_api?sslmode=require

# Security
API_KEY=your_api_key_here
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRATION_TIME=3600
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key
JWT_REFRESH_EXPIRATION_TIME=604800

# Storage Configuration
# Set to 'true' to use Cloudinary (production/Vercel), 'false' for local storage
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
- The app listens on port `8090` by default in `src/main.ts`.
- Every API request (except Swagger docs) must include the `x-api-key` header.
- Either `DATABASE_URL` or the individual `DB_*` parameters can be used for database connections.
- Set `DB_SSL=true` (or append `?sslmode=require` in `DATABASE_URL`) for hosted PostgreSQL instances like Neon in production.

## Production Deployment

Production API docs (Swagger):
- `https://esheva-api.vercel.app/api/docs`

Production notes:
- Platform: Vercel
- Database: Neon PostgreSQL
- Ensure production environment variables are configured in Vercel project settings (`DATABASE_URL` or `DB_*`, `USE_CLOUDINARY=true`, `API_KEY`, `JWT_*`).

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

Or simply:

```env
DATABASE_URL=postgresql://<user>:<password>@<host>/<database>?sslmode=require
```

## Run Locally

```bash
npm install
cp .env.example .env
# Edit .env with your local credentials
npm run migration:run
npm run start:dev
```

API base URL:
- `http://localhost:8090/api`

Swagger docs:
- `http://localhost:8090/api/docs`

## Run with Docker

### Quick start scripts

1. **Development with logs (`start-dev.sh`)**:
   Ensures `.env` and `uploads/` directory exist, spins up containers, and tails live logs:
   ```bash
   ./start-dev.sh
   ```

2. **Automated development setup with migrations (`run.sh dev-start`)**:
   Builds dev containers, waits for PostgreSQL health checks (`pg_isready`), and runs pending migrations automatically:
   ```bash
   ./run.sh dev-start
   ```

### Manual docker commands

```bash
./run.sh up         # Production compose stack (detached)
./run.sh down       # Stop production compose stack
./run.sh logs       # Tail production logs

./run.sh dev        # Dev compose stack (build & start)
./run.sh dev-down   # Stop dev compose stack
```

Default docker ports:
- API: `8090`
- Postgres: host `5433` -> container `5432`

## Database Migrations and Seed

### Local npm commands:

```bash
npm run migration:generate -- src/migrations/YourMigrationName
npm run migration:create -- src/migrations/YourMigrationName
npm run migration:run
npm run migration:revert
npm run migration:show
npm run seed
```

### Docker helper commands:

```bash
./run.sh migrate:generate YourMigrationName
./run.sh migrate:create YourMigrationName
./run.sh migrate:run
./run.sh migrate:revert
./run.sh migrate:show
./run.sh seed
```

### Database Seeding details:
Running `npm run seed` or `./run.sh seed`:
- Creates or updates the default shop account:
  - Phone: `0788630438`
  - Username: `henzshop`
  - Password: `Hello.23`
  - Shop Name: `henz shop`
- Generates 9 randomized users (`INDIVIDUAL` and `SHOP` accounts) using Faker.
- Populates realistic product posts across diverse fashion categories (clothes, shoes, accessories) with high quality product images.

## API Access and Security

### Required API Key
All routes (except Swagger docs) require the `x-api-key` header:

```http
x-api-key: <API_KEY from .env>
```

### Auth Model
- Authentication supports both `INDIVIDUAL` and `SHOP` account types.
- Login sets HTTP-only JWT cookies (`access_token` and `refresh_token`).
- Protected endpoints support both cookie authentication and Bearer token in the `Authorization` header (`Authorization: Bearer <token>`).
- Global prefix: All routes are scoped under `/api`.

## Main Endpoints

### Auth (`/api/auth`)
- `POST /signup` - Register an individual or shop account (simplified shop signup requires only `shopName`, `shopPhone`, and `password`)
- `POST /signin` - User login with phone number and password
- `GET /refresh` - Refresh JWT access token
- `DELETE /logout` - Clear auth cookies and logout
- `GET /profile` - Get authenticated user profile
- `PUT /change-password` - Change account password (auth)
- `POST /forgot-password` - Request a password reset code
- `POST /reset-password` - Reset password with code
- `GET /google`, `/google/callback` - Google OAuth
- `GET /microsoft`, `/microsoft/callback` - Microsoft OAuth
- `GET /apple`, `/apple/callback` - Apple OAuth

### Users (`/api/users`)
- `POST /register` - Alternative user registration endpoint
- `GET /profile/:id` - Public profile with paginated user posts (auth)
- `PATCH /profile` - Update profile information (first name, last name, username, email)
- `POST /profile/image` - Upload user profile avatar (JPEG, PNG, WebP, HEIC/HEIF up to 10MB) (auth)
- `DELETE /delete-account` - Soft-delete user account (auth)

### Posts (`/api/posts`)
- `POST /` - Create a product post with images (auth, up to 10 images, 10MB each)
- `GET /feed` - Paginated feed of available products
- `GET /feed/cursor` - High-performance cursor-based feed
- `GET /feed/search` - Multi-criteria search and filter (query keyword, seller, category, brand, size, color, price range, style tags)
- `GET /` - List all posts (admin)
- `GET /:id` - Get single post details by ID
- `PATCH /:id` - Update post details or replace pictures (auth, owner only)
- `PATCH /:id/status` - Update post status (e.g. `AVAILABLE`, `SOLD_OUT`) (auth, owner only)
- `POST /:id/view` - Increment post view count and return updated post
- `POST /:id/like` - Like a post and return updated post
- `DELETE /:id/like` - Unlike a post (safely decrements) and return updated post
- `DELETE /:id` - Delete post and associated images (auth, owner only)
- `GET /test-cloudinary` - Cloudinary connectivity health check

## Post Metrics: Views and Likes

Every post tracks view counts and like counters:

- **Views**:
  - Tracked in `PostEntity.views` (integer).
  - Calling `POST /api/posts/:id/view` atomically increments the counter.
  - Payloads expose both `views` (database column) and `viewCount` (frontend-friendly alias).
- **Likes**:
  - Tracked in `PostEntity.likes` (integer, non-negative).
  - Calling `POST /api/posts/:id/like` atomically increments likes.
  - Calling `DELETE /api/posts/:id/like` decrements likes (guarded against negative values).
  - Payloads expose both `likes` and `likeCount`.
  - Self-healing schema: `PostService` automatically ensures the `likes` column exists on application startup.
- `viewCount` and `likeCount` are automatically computed and included across feed lists, search results, post details, and user profile post listings.

## Media and Image Uploads

- **Supported Formats**: JPEG, JPG, PNG, WebP, HEIC, HEIF (native support for iPhone / smartphone camera uploads).
- **File Limits**:
  - Up to 10MB per file (`MAX_FILE_SIZE = 10MB`) to accommodate high-resolution smartphone photography.
  - Up to 10 pictures per post.
- **Cloudinary Storage (`USE_CLOUDINARY=true`)**:
  - Automatically transcodes uploaded images (including HEIC/HEIF) to modern WebP format.
  - Automatically bounds dimensions at 1600x1600 px (`crop: 'limit'`) for crisp mobile and web display.
  - Applies smart perceptual compression (`quality: 'auto:good'`).
- **Local Storage (`USE_CLOUDINARY=false`)**:
  - Files are written to the `./uploads` directory with UUID-based unique filenames.
  - Static file serving at `/uploads/<filename>`.
  - `./uploads` is automatically ignored in Docker builds and Git.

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

# Database & Migrations
npm run migration:generate -- src/migrations/MigrationName
npm run migration:create -- src/migrations/MigrationName
npm run migration:run
npm run migration:revert
npm run migration:show
npm run seed
```

## Troubleshooting

- **`401 Unauthorized` on every endpoint**:
  - Ensure the `x-api-key` header matches the `API_KEY` defined in `.env`.

- **OAuth routes return `503`**:
  - Verify that the corresponding OAuth provider credentials are fully configured in `.env`.

- **Image upload issues or 400 Bad Request**:
  - Confirm the file does not exceed 10MB.
  - Supported formats are JPEG, PNG, WebP, HEIC, and HEIF.
  - If using Cloudinary, check `USE_CLOUDINARY=true` and your Cloudinary API keys (test with `GET /api/posts/test-cloudinary`).
  - In local storage mode, ensure the `uploads/` directory exists and has write permissions (handled automatically by `start-dev.sh`).

- **Database connection errors**:
  - Verify `DB_*` variables or `DATABASE_URL`.
  - If using Neon PostgreSQL, ensure `DB_SSL=true` (or `?sslmode=require`).
  - When using Docker, ensure PostgreSQL has finished booting and is healthy (`run.sh dev-start` and docker health checks handle this automatically).

- **Port configuration**:
  - The API listens on port `8090` by default in `src/main.ts`. Check your client requests use `http://localhost:8090/api`.
