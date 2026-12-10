FROM oven/bun:1-alpine AS builder
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
# Asset CDN for the directory's mirrored PDFs and product images (src/lib/direktori/assets.ts).
# Unset = links go to the insurers' own URLs. Set as a build variable, e.g. https://assets.insurans.co
ARG PUBLIC_ASSETS_CDN_URL=""
ENV PUBLIC_ASSETS_CDN_URL=$PUBLIC_ASSETS_CDN_URL
RUN bun run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
CMD ["nginx", "-g", "daemon off;"]
