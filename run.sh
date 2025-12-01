#!/bin/bash

# A script to manage the docker container for the esheva-api

# Usage: ./run.sh [build|up|down|logs|dev|dev-down]

# Function to show usage
usage() {
    echo "Usage: $0 {build|up|down|logs|dev|dev-down|dev-start}"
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
        echo "Stopping any running development containers..."
        docker-compose -f docker-compose.dev.yml down --remove-orphans
        echo "Starting development environment and running migrations..."
        docker-compose -f docker-compose.dev.yml up -d --build
        # Ensure .env exists for dev environment
        if [ ! -f .env ]; then
            if [ -f .env.example ]; then
                echo ".env not found — copying .env.example to .env"
                cp .env.example .env
            else
                echo "Warning: .env not found and .env.example missing — continuing without .env"
            fi
        fi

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
    *)
        usage
        ;;
esac

exit 0