# The ROOMATE game server.
#
# Built from the monorepo root so the workspace packages the server imports
# (@roomate/shared, @roomate/content, @roomate/sim) come along. Two stages: the
# first installs every dependency and compiles TypeScript, the second keeps
# only production dependencies and the compiled output.
#
#   docker build -f apps/server/Dockerfile -t roomate-server .
#   docker run -p 2567:2567 -e NODE_ENV=production roomate-server

FROM node:22-slim AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate

COPY pnpm-workspace.yaml pnpm-lock.yaml package.json tsconfig.base.json tsconfig.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/content/package.json packages/content/
COPY packages/sim/package.json packages/sim/
COPY apps/server/package.json apps/server/
RUN pnpm install --frozen-lockfile --filter @roomate/server...

COPY packages/shared packages/shared
COPY packages/content packages/content
COPY packages/sim packages/sim
COPY apps/server apps/server
RUN pnpm --filter @roomate/server build

FROM node:22-slim AS runtime
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.28.0 --activate
ENV NODE_ENV=production
# Railway sets PORT itself; this is the local default.
ENV PORT=2567

COPY --from=build /app/pnpm-workspace.yaml /app/pnpm-lock.yaml /app/package.json ./
COPY --from=build /app/packages/shared packages/shared
COPY --from=build /app/packages/content packages/content
COPY --from=build /app/packages/sim packages/sim
COPY --from=build /app/apps/server apps/server
RUN pnpm install --frozen-lockfile --prod --filter @roomate/server...

EXPOSE 2567
USER node
CMD ["node", "apps/server/dist/index.js"]
