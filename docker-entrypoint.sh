#!/bin/sh
set -eu

mkdir -p /app/data

# Ensure SQLite schema is up to date on the persistent volume before starting Next.js
/opt/prisma-cli/node_modules/.bin/prisma db push --skip-generate --schema=/app/prisma/schema.prisma

exec node server.js
