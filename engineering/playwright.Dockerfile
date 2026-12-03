FROM node:24.23.0-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS node
FROM mcr.microsoft.com/playwright:v1.65.2-noble@sha256:3f936b2fe433744e8e63bb238a2659b9eb1fdd201d7aa65e4c43f2a84726f97c

COPY --from=node /usr/local/ /usr/local/
WORKDIR /opt/concentus
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    HOME=/tmp

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN corepack enable pnpm && pnpm install --frozen-lockfile

COPY tsconfig.base.json playwright.config.mts ./
COPY apps/ apps/
COPY tests/e2e/ tests/e2e/
RUN pnpm build

ENTRYPOINT ["pnpm", "exec", "playwright", "test"]
