# syntax=docker/dockerfile:1
#
# Единый контейнер Ipanema: внутри живут все три роли —
#   * nginx  — единственная точка входа, маршрутизация по поддомену клиента;
#   * app    — Nuxt (dev-сервер или собранный `.output`);
#   * mongod — база, к которой приложение обращается по 127.0.0.1.
# Отдельных контейнеров и compose нет: наружу публикуется только порт nginx.
# См. docs/deployment.md.
FROM node:22-bookworm-slim

ENV DEBIAN_FRONTEND=noninteractive

# --- nginx + MongoDB в одном образе ---
RUN set -eux; \
    apt-get update; \
    apt-get install -y --no-install-recommends nginx curl gnupg ca-certificates; \
    curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc \
      | gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor; \
    echo "deb [ signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] http://repo.mongodb.org/apt/debian bookworm/mongodb-org/7.0 main" \
      > /etc/apt/sources.list.d/mongodb-org-7.0.list; \
    apt-get update; \
    apt-get install -y --no-install-recommends mongodb-org-server tini; \
    rm -rf /var/lib/apt/lists/*

# Версия pnpm зафиксирована в package.json (packageManager).
RUN corepack enable && corepack prepare pnpm@8.14.1 --activate

# Конфиг nginx: поддомены клиентов и проксирование на приложение внутри контейнера.
COPY docker/nginx.conf /etc/nginx/nginx.conf

WORKDIR /app

# Данные Mongo и её логи лежат вне /app: /data/db монтируется томом, чтобы
# пересборка и пересоздание контейнера не теряли базу.
RUN mkdir -p /data/db /data/log

COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

# Наружу — только nginx. Приложение (3021) и база (27017) доступны лишь внутри.
EXPOSE 80

# tini перехватывает сигналы и не оставляет зомби-процессы от mongod/nginx.
ENTRYPOINT ["/usr/bin/tini", "--", "/usr/local/bin/entrypoint.sh"]
