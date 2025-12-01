# Esheva API

This is the backend API for the Esheva application.

## Table of Contents

- [Esheva API](#esheva-api)
  - [Table of Contents](#table-of-contents)
  - [Features](#features)
  - [Getting Started](#getting-started)
    - [Prerequisites](#prerequisites)
    - [Installation](#installation)
    - [Environment Variables](#environment-variables)
    - [Running the Application](#running-the-application)
    - [Running with Docker](#running-with-docker)
  - [Database Migrations](#database-migrations)
  - [Seeding the Database](#seeding-the-database)
  - [API Documentation](#api-documentation)
  - [Testing](#testing)
  - [Linting and Formatting](#linting-and-formatting)

## Features

- User Authentication (Sign up, Sign in, Change Password, Forgot Password, Reset Password, Refresh Token)
- User Management
- Post Management (CRUD operations for posts and associated pictures)
- Image Uploads (Cloudinary integration)
- Database Migrations

## Getting Started

### Prerequisites

Before you begin, ensure you have met the following requirements:

*   Node.js (v18 or higher)
*   npm (v8 or higher)
*   PostgreSQL database (the repo is configured for Postgres)
*   Docker and Docker Compose (optional, for containerized setup)

### Installation

1.  Clone the repository:
    ```bash
    git clone https://your-repository-url/esheva-api.git
    cd esheva-api
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```

### Environment Variables

Create a `.env` file in the root of the project based on the `.env.example` file:

```bash
cp .env.example .env
```

Edit the `.env` file and fill in the appropriate values for your database (DB_HOST, DB_PORT, DB_USERNAME, DB_PASSWORD, DB_NAME), JWT secrets, and Cloudinary credentials.

### Running the Application

To run the application in development mode (local / non-docker):

```bash
npm run start:dev
```

The API will be accessible at `http://localhost:3000` (or the port specified in your `.env` file).

When running in Docker the service listens on port 8090 (API inside container listens on 8090), so the compose stacks map:

- API: host 8090 -> container 8090 (http://localhost:8090)
- Postgres: host 5433 -> container 5432 (connect from host to localhost:5433)

To run the application in production mode:

```bash
npm run start:prod
```

### Running with Docker

Ensure you have Docker and Docker Compose installed.

1.  Build the Docker image:
    ```bash
    ./run.sh build
    ```
2.  Start the application:
    ```bash
    ./run.sh up
    ```
    Note: if `.env` is missing the `up` command will copy `.env.example` to `.env` automatically. The API will then be available at `http://localhost:8090`.
3.  Stop the application:
    ```bash
    ./run.sh down
    ```
4.  View application logs:
    ```bash
    ./run.sh logs
    ```

Dev helper — start + run migrations

The `dev-start` helper will:

- bring up the `docker-compose.dev.yml` stack
- copy `.env.example` to `.env` if `.env` was missing
- wait for Postgres to become healthy
- run the TypeORM migrations automatically inside the `api-dev` container

Use:

```bash
./run.sh dev-start
```

If you prefer to use the `docker compose` plugin instead of the legacy `docker-compose` CLI, replace usages of `docker-compose` with `docker compose` when running containers (or update `run.sh`).

## Database Migrations

To generate a new migration:

```bash
npm run migration:generate src/migrations/YourMigrationName
```

To run pending migrations:

```bash
npm run migration:run
```

To revert the last migration:

```bash
npm run migration:revert
```

You can also do all migration and seeding work inside the Docker containers using the helper script `run.sh`.

Examples (defaults to the development compose stack unless you add `prod` as the last argument):

```bash
# Generate a migration (dev)
./run.sh migrate:generate YourMigrationName

# Create an empty migration (dev)
./run.sh migrate:create YourMigrationName

# Run migrations (dev)
./run.sh migrate:run

# Revert the last migration (dev)
./run.sh migrate:revert

# Show migrations (dev)
./run.sh migrate:show

# Seed the DB (dev)
./run.sh seed

# Target production compose instead:
./run.sh migrate:run prod
./run.sh seed prod
```

## Seeding the Database

To seed the database with initial data:

```bash
npm run seed
```

TIP: When running from host vs inside docker — prefer using `./run.sh seed` (or `./run.sh seed prod`) so the script will ensure the DB is ready and run inside the container environment where TypeScript / ts-node is available.

Clean-up note
------------

This project previously included MySQL dependencies. Since the app now uses PostgreSQL you may want to remove the MySQL driver and its types from `package.json` to avoid confusion:

```bash
npm remove mysql2
npm uninstall -D @types/mysql
npm install
```

## API Documentation

Once the application is running, the API documentation (Swagger UI) will be available at `http://localhost:3000/api`.

## Testing

To run unit tests:

```bash
npm run test
```

To run end-to-end tests:

```bash
npm run test:e2e
```

## Linting and Formatting

To lint and fix code style issues:

```bash
npm run lint
```

To format code with Prettier:

```bash
npm run format
```
