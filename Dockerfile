# syntax=docker/dockerfile:1

ARG NODE_IMAGE=node:22-alpine
ARG NPM_REGISTRY=https://registry.npmmirror.com

FROM ${NODE_IMAGE} AS base
ARG NPM_REGISTRY
RUN apk add --no-cache openssl \
  && npm install -g pnpm@10.12.1 --registry=${NPM_REGISTRY}

FROM base AS deps
ARG NPM_REGISTRY
WORKDIR /app
COPY package.json pnpm-lock.yaml .npmrc ./
COPY prisma/schema.prisma ./prisma/schema.prisma
RUN pnpm config set registry ${NPM_REGISTRY} \
  && pnpm install --frozen-lockfile \
  && pnpm exec prisma generate

FROM deps AS builder
ARG NEXT_PUBLIC_ROOT_DOMAIN=site.haowu.fun
ARG NEXT_PUBLIC_SITE_URL=
ARG NEXT_PUBLIC_ANALYTICS_SCRIPT_URL=
ARG NEXT_PUBLIC_ANALYTICS_WEBSITE_ID=
ARG NEXT_PUBLIC_BAIDU_TONGJI_ID=
ENV NEXT_PUBLIC_ROOT_DOMAIN=${NEXT_PUBLIC_ROOT_DOMAIN}
ENV NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL}
ENV NEXT_PUBLIC_ANALYTICS_SCRIPT_URL=${NEXT_PUBLIC_ANALYTICS_SCRIPT_URL}
ENV NEXT_PUBLIC_ANALYTICS_WEBSITE_ID=${NEXT_PUBLIC_ANALYTICS_WEBSITE_ID}
ENV NEXT_PUBLIC_BAIDU_TONGJI_ID=${NEXT_PUBLIC_BAIDU_TONGJI_ID}
ENV NEXT_STANDALONE=1
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY . .
RUN pnpm run build

FROM ${NODE_IMAGE} AS prisma-cli
ARG NPM_REGISTRY
RUN apk add --no-cache openssl \
  && mkdir -p /opt/prisma-cli \
  && npm --prefix /opt/prisma-cli install --no-save --no-audit --no-fund --registry=${NPM_REGISTRY} prisma@6.19.3

FROM ${NODE_IMAGE} AS runner
RUN apk add --no-cache openssl \
  && addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

COPY --from=prisma-cli /opt/prisma-cli /opt/prisma-cli
COPY --from=builder /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=builder /app/prisma/migrations ./prisma/migrations
COPY --from=builder /app/prisma/seed.mjs ./prisma/seed.mjs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --chown=nextjs:nodejs docker-entrypoint.sh ./docker-entrypoint.sh

RUN sed -i 's/\r$//' ./docker-entrypoint.sh \
  && chmod +x ./docker-entrypoint.sh \
  && mkdir -p /app/data \
  && chown -R nextjs:nodejs /app/data

USER nextjs
EXPOSE 3000

CMD ["./docker-entrypoint.sh"]
