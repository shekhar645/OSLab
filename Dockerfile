# Frontend build, using the existing Vite + React dependency lockfile.
FROM node:22-bookworm-slim AS frontend-build
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ENV VITE_PUBLIC_DEMO=true
RUN npm run build

# C++ backend: use the same compilation units as build-oslab.bat.
FROM debian:trixie-slim AS backend-build
RUN apt-get update && apt-get install -y --no-install-recommends g++ libasio-dev ca-certificates curl \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /src
COPY backend/ ./backend/
RUN curl --fail --location --retry 3 \
  https://github.com/CrowCpp/Crow/releases/download/v1.3.4/crow_all.h \
  --output backend/crow_all.h
RUN g++ -std=c++17 -O1 -pthread \
  backend/server.cpp backend/scheduling/algorithms.cpp \
  backend/memory/page_replacement.cpp backend/disk/disk_scheduler.cpp \
  backend/allocation/allocator.cpp backend/deadlock/banker.cpp \
  backend/concurrency/sync_lab.cpp backend/filesystem/fs_lab.cpp \
  backend/monitor/system_monitor.cpp -o /tmp/oslab-server

# Small runtime: Nginx serves the built frontend and proxies approved API routes.
FROM debian:trixie-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends nginx-light gettext-base libstdc++6 \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=backend-build /tmp/oslab-server /app/oslab-server
COPY --from=frontend-build /src/frontend/dist /app/public
COPY deploy/nginx.conf.template /app/nginx.conf.template
COPY deploy/start.sh /app/start.sh
RUN sed -i 's/\r$//' /app/start.sh /app/nginx.conf.template && chmod 755 /app/start.sh
ENV PORT=10000
EXPOSE 10000
USER 10001:10001
CMD ["/app/start.sh"]
