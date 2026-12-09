# /Dockerfile - for build playground to experimental site `flavored.fuyeor.com`
# monorepo/Dockerfile.frontend

# ==========================================
# build @ffm/playground
# ==========================================
FROM node:26-slim AS builder
ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN npm install -g pnpm@10.32.1

WORKDIR /app

# prepare depends
COPY .npmrc package.json pnpm-lock.yaml pnpm-workspace.yaml ./
# copy shared package
COPY package/converter/package.json package/converter/
COPY package/editor/core/package.json package/editor/core/
COPY package/editor/vue/package.json package/editor/vue/
COPY package/formatter/package.json package/formatter/
COPY package/linkify/package.json package/linkify/
COPY package/parser/package.json package/parser/
COPY package/renderer/vue/package.json package/renderer/vue/
COPY playground/package.json playground/

RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile

# copy source code
COPY . .

# build linkify before parser consumers resolve its package exports
RUN pnpm --filter @ffm/linkify build:tld

# generate production locale assets before the playground build copies public files
RUN pnpm locale make playground --prod

# build playground
RUN pnpm --filter @ffm/playground build

# ==========================================
# release
# ==========================================
FROM ghcr.io/fuyeor/nginx:alpine AS runner

# copy build artifacts
COPY --from=builder /app/playground/dist /usr/share/nginx/dist