#!/bin/bash
set -e

# If the user belongs to the 'docker' group in /etc/group but the current login
# session hasn't refreshed group membership yet, re-run with 'sg docker'.
if [ -S /var/run/docker.sock ] && [ ! -w /var/run/docker.sock ]; then
  if id -nG "$USER" 2>/dev/null | grep -qw docker && [ "${_DOCKER_SG_REEXEC:-0}" != "1" ]; then
    export _DOCKER_SG_REEXEC=1
    exec sg docker -c "$(printf '%q ' "$0" "$@")"
  fi
fi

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
docker compose -f docker-compose.dev.yml up -d "$@"

echo "Following logs (Press Ctrl+C to exit logs)..."
docker compose -f docker-compose.dev.yml logs -f
