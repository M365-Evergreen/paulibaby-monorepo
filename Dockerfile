# syntax=docker/dockerfile:1

FROM node:22-alpine AS dependencies
WORKDIR /app

RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# Fetch packages separately so source edits do not invalidate the package cache.
RUN pnpm fetch --frozen-lockfile

FROM dependencies AS build
ARG APP=public
COPY . .
RUN pnpm install --offline --frozen-lockfile \
    && if [ "$APP" = "admin" ]; then \
         pnpm --filter "@paulibaby/${APP}" exec vite build \
         && mkdir -p /app/site \
         && cp -a apps/admin/dist/client/. /app/site/; \
       else \
         pnpm --filter "@paulibaby/${APP}" build \
         && mkdir -p /app/site \
         && cp -a "apps/${APP}/dist/." /app/site/; \
       fi

FROM nginx:1.27-alpine AS runtime
ARG APP=public
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/site/ /usr/share/nginx/html/

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
