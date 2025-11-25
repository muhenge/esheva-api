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
        # Wait for the database service to be ready (adjust sleep duration if needed)
        echo "Waiting for database to be ready..."
        sleep 10 
        docker-compose -f docker-compose.dev.yml exec api-dev npm run migration:run
        echo "Development environment started and migrations run."
        ;;
    *)
        usage
        ;;
esac

exit 0