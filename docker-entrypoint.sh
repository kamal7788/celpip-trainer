#!/bin/sh
set -e
pnpm --filter @celpip/db exec prisma migrate deploy
pnpm --filter @celpip/db db:seed
exec pnpm --filter @celpip/web start
