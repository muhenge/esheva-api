#!/bin/bash

# A script to manage the docker container for the esheva-api

# Usage: ./run.sh [build|up|down|logs]

# Function to show usage
usage() {
    echo "Usage: $0 {build|up|down|logs}"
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
    *)
        usage
        ;;
esac

exit 0