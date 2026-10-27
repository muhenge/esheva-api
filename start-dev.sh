#!/bin/bash

# Ensure .env file exists
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    echo "Creating .env from .env.example..."
    cp .env.example .env
  else
    echo "Warning: .env and .env.example not found."
  fi
fi

# Ensure uploads directory exists for local file storage
mkdir -p uploads

echo "Starting development containers..."
docker compose -f docker-compose.dev.yml up -d

echo "Following logs (Press Ctrl+C to exit logs)..."
docker compose -f docker-compose.dev.yml logs -f
