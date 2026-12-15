# agency-core image. Chromium is included for the QA agent (screenshots, checks).
# Stage 1 builds the console (apps/console); agency-core serves the static files at /console.
FROM node:22-bookworm-slim AS console
WORKDIR /c
COPY apps/console/package.json apps/console/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY apps/console/ ./
RUN npm run build

FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends chromium fonts-noto-core ca-certificates git \
 && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production BROWSER_EXECUTABLE=/usr/bin/chromium
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/brain/package.json packages/brain/
COPY packages/agents/package.json packages/agents/
COPY packages/tools/package.json packages/tools/
COPY apps/core/package.json apps/core/
RUN npm ci --no-audit --no-fund
COPY . .
COPY --from=console /c/dist ./apps/console/dist
RUN npx tsx scripts/sync-skills.ts
USER node
EXPOSE 8080
CMD ["npx", "tsx", "apps/core/src/main.ts"]
