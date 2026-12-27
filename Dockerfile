# The documentation site in website/, as docs.eavfw.io serves it. It is not needed to use or develop the framework.
FROM node:20-bookworm-slim AS build
WORKDIR /src
COPY . .
# The apps in the frames are built from the packages, and then the pages around them.
RUN npm ci --force --ignore-scripts && npm ci --prefix website
ARG SITE_URL=https://docs.eavfw.io
ENV SITE_URL=$SITE_URL ASTRO_TELEMETRY_DISABLED=1
RUN cd website && npm run demos && npm run build && npm run check

FROM nginx:1.28-alpine
COPY website/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /src/website/dist /usr/share/nginx/html
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO /dev/null http://127.0.0.1:3000/ || exit 1
