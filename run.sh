#!/bin/bash

# A script to manage the docker container for the esheva-api

# Usage: ./run.sh [build|up|down|logs|dev|dev-down]

# Function to show usage
usage() {
        cat <<EOF
Usage: $0 COMMAND [ARGS...]

Common commands:
    build                 Build the docker image
    up                    Start the docker-compose stack (creates .env from .env.example if missing)
    down                  Stop the docker-compose stack
    logs                  Show docker-compose logs
    dev                   Start the development compose file (build)
    dev-down              Stop the development compose stack
    dev-start             Start the development stack, wait for DB, and run migrations

Migration & DB commands (defaults to dev environment; add 'prod' as last arg to target production compose):
    migrate:generate NAME [prod]   Generate a new migration (passes NAME to the CLI)
    migrate:create NAME [prod]     Create an empty migration
    migrate:run [prod]             Run pending migrations
    migrate:revert [prod]          Revert last migration
    migrate:show [prod]            Show migrations
    seed [prod]                    Run seed script inside the container

EOF
        exit 1
}

# Check for argument
if [ -z "$1" ]; then
    usage
fi

# Main logic
case "$1" in
    build)
        echo "Building docker image..."
        docker-compose build
        ;;
    up)
        # Ensure .env exists (create from example if missing)
        if [ ! -f .env ]; then
            if [ -f .env.example ]; then
                echo ".env not found — copying .env.example to .env"
                cp .env.example .env
            else
                echo "Warning: .env not found and .env.example missing — continuing without .env"
            fi
        fi

        echo "Starting docker container..."
        docker-compose up -d
        ;;
    down)
        echo "Stopping docker container..."
        docker-compose down
        ;;
    logs)
        echo "Showing docker container logs..."
        docker-compose logs -f
        ;;
    dev)
        echo "Building and starting development container..."
        docker-compose -f docker-compose.dev.yml up --build
        ;;
    dev-down)
        echo "Stopping development container..."
        docker-compose -f docker-compose.dev.yml down
        ;;
    dev-start)
        # Ensure .env exists for dev environment
        if [ ! -f .env ]; then
            if [ -f .env.example ]; then
                echo ".env not found — copying .env.example to .env"
                cp .env.example .env
            else
                echo "Warning: .env not found and .env.example missing — continuing without .env"
            fi
        fi

        echo "Stopping any running development containers..."
        docker-compose -f docker-compose.dev.yml down --remove-orphans
        echo "Starting development environment and running migrations..."
        docker-compose -f docker-compose.dev.yml up -d --build

        # Wait for the database service to be ready using pg_isready inside the db container
        echo "Waiting for database to be ready..."
        retry=0
        max_retries=30
        until docker-compose -f docker-compose.dev.yml exec -T db pg_isready -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-esheva_api} >/dev/null 2>&1; do
            retry=$((retry + 1))
            if [ "$retry" -ge "$max_retries" ]; then
                echo "Timed out waiting for the database to be ready after ${max_retries} attempts."
                exit 1
            fi
            sleep 2
        done

        # run migrations
        docker-compose -f docker-compose.dev.yml exec api-dev npm run migration:run
        echo "Development environment started and migrations run."
        ;;
    # migration helpers - default to dev containers (optional 'prod' argument to target production compose stack)
    migrate:generate)
        NAME="$2"
        ENV_TARGET="$3"
        if [ -z "$NAME" ]; then
            echo "Usage: $0 migrate:generate <MigrationName> [prod]"
            exit 1
        fi
        if [ "$ENV_TARGET" = "prod" ]; then
            COMPOSE_FILE=docker-compose.yml
            SERVICE=api
        else
            COMPOSE_FILE=docker-compose.dev.yml
            SERVICE=api-dev
        fi

        echo "Ensuring $COMPOSE_FILE stack is up (db + $SERVICE)..."
        docker-compose -f $COMPOSE_FILE up -d db $SERVICE

        echo "Waiting for DB to be ready..."
        retry=0; max_retries=30
        until docker-compose -f $COMPOSE_FILE exec -T db pg_isready -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-esheva_api} >/dev/null 2>&1; do
            retry=$((retry+1))
            if [ "$retry" -ge "$max_retries" ]; then
                echo "Timed out waiting for DB to be ready"
                exit 1
            fi
            sleep 2
        done

        echo "Generating migration: $NAME"
        docker-compose -f $COMPOSE_FILE exec -T $SERVICE npm run migration:generate -- "$NAME"
        ;;
    migrate:create)
        NAME="$2"
        ENV_TARGET="$3"
        if [ -z "$NAME" ]; then
            echo "Usage: $0 migrate:create <MigrationName> [prod]"
            exit 1
        fi
        if [ "$ENV_TARGET" = "prod" ]; then
            COMPOSE_FILE=docker-compose.yml
            SERVICE=api
        else
            COMPOSE_FILE=docker-compose.dev.yml
            SERVICE=api-dev
        fi

        echo "Ensuring $COMPOSE_FILE stack is up (db + $SERVICE)..."
        docker-compose -f $COMPOSE_FILE up -d db $SERVICE

        echo "Waiting for DB to be ready..."
        retry=0; max_retries=30
        until docker-compose -f $COMPOSE_FILE exec -T db pg_isready -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-esheva_api} >/dev/null 2>&1; do
            retry=$((retry+1))
            if [ "$retry" -ge "$max_retries" ]; then
                echo "Timed out waiting for DB to be ready"
                exit 1
            fi
            sleep 2
        done

        echo "Creating migration: $NAME"
        docker-compose -f $COMPOSE_FILE exec -T $SERVICE npm run migration:create -- "$NAME"
        ;;
    migrate:run)
        ENV_TARGET="$2"
        if [ "$ENV_TARGET" = "prod" ]; then
            COMPOSE_FILE=docker-compose.yml
            SERVICE=api
        else
            COMPOSE_FILE=docker-compose.dev.yml
            SERVICE=api-dev
        fi

        echo "Ensuring $COMPOSE_FILE stack is up (db + $SERVICE)..."
        docker-compose -f $COMPOSE_FILE up -d db $SERVICE

        echo "Waiting for DB to be ready..."
        retry=0; max_retries=30
        until docker-compose -f $COMPOSE_FILE exec -T db pg_isready -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-esheva_api} >/dev/null 2>&1; do
            retry=$((retry+1))
            if [ "$retry" -ge "$max_retries" ]; then
                echo "Timed out waiting for DB to be ready"
                exit 1
            fi
            sleep 2
        done

        echo "Running migrations in $SERVICE..."
        docker-compose -f $COMPOSE_FILE exec -T $SERVICE npm run migration:run
        ;;
    migrate:revert)
        ENV_TARGET="$2"
        if [ "$ENV_TARGET" = "prod" ]; then
            COMPOSE_FILE=docker-compose.yml
            SERVICE=api
        else
            COMPOSE_FILE=docker-compose.dev.yml
            SERVICE=api-dev
        fi

        echo "Ensuring $COMPOSE_FILE stack is up (db + $SERVICE)..."
        docker-compose -f $COMPOSE_FILE up -d db $SERVICE

        echo "Waiting for DB to be ready..."
        retry=0; max_retries=30
        until docker-compose -f $COMPOSE_FILE exec -T db pg_isready -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-esheva_api} >/dev/null 2>&1; do
            retry=$((retry+1))
            if [ "$retry" -ge "$max_retries" ]; then
                echo "Timed out waiting for DB to be ready"
                exit 1
            fi
            sleep 2
        done

        echo "Reverting last migration in $SERVICE..."
        docker-compose -f $COMPOSE_FILE exec -T $SERVICE npm run migration:revert
        ;;
    migrate:show)
        ENV_TARGET="$2"
        if [ "$ENV_TARGET" = "prod" ]; then
            COMPOSE_FILE=docker-compose.yml
            SERVICE=api
        else
            COMPOSE_FILE=docker-compose.dev.yml
            SERVICE=api-dev
        fi

        echo "Showing migrations for $SERVICE..."
        docker-compose -f $COMPOSE_FILE exec -T $SERVICE npm run migration:show
        ;;
    seed)
        ENV_TARGET="$2"
        if [ "$ENV_TARGET" = "prod" ]; then
            COMPOSE_FILE=docker-compose.yml
            SERVICE=api
        else
            COMPOSE_FILE=docker-compose.dev.yml
            SERVICE=api-dev
        fi

        echo "Ensuring $COMPOSE_FILE stack is up (db + $SERVICE)..."
        docker-compose -f $COMPOSE_FILE up -d db $SERVICE

        echo "Waiting for DB to be ready..."
        retry=0; max_retries=30
        until docker-compose -f $COMPOSE_FILE exec -T db pg_isready -U ${DB_USERNAME:-postgres} -d ${DB_NAME:-esheva_api} >/dev/null 2>&1; do
            retry=$((retry+1))
            if [ "$retry" -ge "$max_retries" ]; then
                echo "Timed out waiting for DB to be ready"
                exit 1
            fi
            sleep 2
        done

        echo "Running seed script in $SERVICE..."
        docker-compose -f $COMPOSE_FILE exec -T $SERVICE npm run seed
        ;;
    *)
        usage
        ;;
esac

exit 0