#!/bin/sh
set -e

echo "Starting Wasaa Notification Service..."

# Run migrations only if SKIP_MIGRATIONS is not set
if [ "${SKIP_MIGRATIONS}" != "true" ]; then
  echo "Running database migrations..."

  # Wait a bit for postgres to be fully ready (docker healthcheck ensures it's accepting connections)
  sleep 3

  # Run migrations with Prisma
  npx prisma migrate deploy || {
    echo "Migration failed, but continuing to start application..."
    echo "You may need to run migrations manually: docker compose exec notification-service npx prisma migrate deploy"
  }

  echo "Migrations completed!"
else
  echo "Skipping migrations (SKIP_MIGRATIONS=true)"
fi

# Start the application
echo "Starting application..."
exec "$@"
