# syntax=docker/dockerfile:1.7

FROM node:24-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS build

WORKDIR /workspace

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml nx.json tsconfig.json tsconfig.base.json ./
COPY apps ./apps
COPY libs ./libs

RUN pnpm install --frozen-lockfile && \
    pnpm nx prune api

FROM node:24-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS runtime

ENV NODE_ENV=production
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@11.17.0 --activate && \
    mkdir -p /app && chown node:node /app

COPY --from=build --chown=node:node /workspace/apps/api/dist ./

RUN pnpm install --prod --frozen-lockfile --ignore-scripts && \
    rm -rf /root/.local/share/pnpm/store /root/.cache/node/corepack /root/.cache/pnpm

USER node

EXPOSE 3000

CMD ["node", "main.js"]
