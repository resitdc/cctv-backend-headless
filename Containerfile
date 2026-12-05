# syntax=docker/dockerfile:1.7

# ==============================================================================
# Stage 1: Production dependencies only
# ==============================================================================
FROM node:22-bookworm-slim AS prod-deps
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ==============================================================================
# Stage 2: Typecheck & compile TypeScript
# ==============================================================================
FROM node:22-bookworm-slim AS builder
WORKDIR /app

COPY package.json package-lock.json tsconfig.json ./
RUN npm ci

COPY index.ts ./
COPY src ./src

RUN npm run typecheck && npm run build

# ==============================================================================
# Stage 3: Minimal hardened runtime image (Node 22 LTS + FFmpeg + tini)
# ==============================================================================
FROM node:22-bookworm-slim AS runtime

ARG IMAGE_SOURCE="https://github.com/resitdc/cctv-backend-headless"
ARG IMAGE_VERSION="1.0.0"
ARG IMAGE_REVISION="dev"

LABEL org.opencontainers.image.title="cctv-backend-headless" \
      org.opencontainers.image.description="Headless backend for capturing live screenshots and clips from Indonesian municipal CCTV HLS streams" \
      org.opencontainers.image.source="${IMAGE_SOURCE}" \
      org.opencontainers.image.version="${IMAGE_VERSION}" \
      org.opencontainers.image.revision="${IMAGE_REVISION}" \
      org.opencontainers.image.licenses="ISC"

ENV NODE_ENV=production \
    PORT=5555 \
    SETTINGS_PATH=/app/settings.json \
    TZ=Asia/Jakarta

# Install FFmpeg (HLS + libx264), tini (PID 1 zombie reaper for ffmpeg child processes),
# ca-certificates (TLS for municipal HTTPS streams), and tzdata.
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
      ca-certificates \
      ffmpeg \
      tini \
      tzdata && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy compiled output, production node_modules, and default settings owned by non-root `node`
COPY --from=prod-deps --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json settings.json ./

RUN mkdir -p /app/cache && chown -R node:node /app/cache

USER node

EXPOSE 5555

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 5555) + '/api/v1/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "dist/index.js"]
