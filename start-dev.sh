#!/bin/bash

echo "Starting development container..."
sudo docker compose -f docker-compose.dev.yml up -d

echo "Following logs (Press Ctrl+C to exit logs)..."
sudo docker compose -f docker-compose.dev.yml logs -f
