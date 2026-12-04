FROM node:24.23.0-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS node
FROM mcr.microsoft.com/playwright:v1.65.2-noble@sha256:3f936b2fe433744e8e63bb238a2659b9eb1fdd201d7aa65e4c43f2a84726f97c

COPY --from=node /usr/local/ /usr/local/
WORKDIR /opt/concentus
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    HOME=/tmp

ARG TEST_UID=1000
ARG TEST_GID=1000
RUN corepack enable pnpm && chown "${TEST_UID}:${TEST_GID}" /opt/concentus
USER ${TEST_UID}:${TEST_GID}
COPY --chown=${TEST_UID}:${TEST_GID} package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --chown=${TEST_UID}:${TEST_GID} apps/api/package.json apps/api/package.json
COPY --chown=${TEST_UID}:${TEST_GID} apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile

COPY --chown=${TEST_UID}:${TEST_GID} tsconfig.base.json playwright.config.mts ./
COPY --chown=${TEST_UID}:${TEST_GID} apps/ apps/
COPY --chown=${TEST_UID}:${TEST_GID} database/migrations/ database/migrations/
COPY --chown=${TEST_UID}:${TEST_GID} tests/acceptance.mjs tests/acceptance.mjs
COPY --chown=${TEST_UID}:${TEST_GID} tests/e2e/ tests/e2e/
RUN pnpm build

LABEL io.github.kogakleins.concentus.environment="test" \
      io.github.kogakleins.concentus.component="playwright" \
      io.github.kogakleins.concentus.lifecycle="temporary"

ENTRYPOINT ["pnpm", "exec", "playwright", "test"]
