#!/bin/sh
set -eu

mkdir -p /app/data

PRISMA="/opt/prisma-cli/node_modules/.bin/prisma"
SCHEMA="--schema=/app/prisma/schema.prisma"

# 按 prisma/migrations 升级数据库。以前用 db push 建的老库没有迁移记录（P3005），
# 先把 0_init 标记为已执行（它和改用迁移前的表结构一致），再执行后续迁移
if ! out=$($PRISMA migrate deploy $SCHEMA 2>&1); then
  echo "$out"
  if echo "$out" | grep -q "P3005"; then
    echo "Baselining existing database with 0_init"
    $PRISMA migrate resolve --applied 0_init $SCHEMA
    $PRISMA migrate deploy $SCHEMA
  else
    exit 1
  fi
else
  echo "$out"
fi

exec node server.js
