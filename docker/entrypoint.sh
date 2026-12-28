#!/usr/bin/env bash
# Единый контейнер Ipanema: поднимает mongod → nginx → приложение.
# Порядок важен: приложение на старте сразу обращается к Mongo, а nginx должен
# быть готов принять запрос, как только контейнер опубликовал порт 80.
set -euo pipefail

log() { echo "[ipanema] $*"; }

# --- MongoDB ---
if ! pgrep -x mongod >/dev/null 2>&1; then
  log "стартую mongod (data: /data/db)"
  mongod \
    --dbpath /data/db \
    --bind_ip 127.0.0.1 \
    --port "${DB_PORT:-27017}" \
    --logpath /data/log/mongod.log \
    --logappend \
    --fork
fi

# Ждём, пока порт базы начнёт отвечать: без этого первый запрос приложения падает.
ready=0
for _ in $(seq 1 60); do
  if (exec 3<>"/dev/tcp/127.0.0.1/${DB_PORT:-27017}") 2>/dev/null; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" != "1" ]; then
  log "БД не поднялась за 60 с — последние строки лога:"
  tail -n 40 /data/log/mongod.log 2>/dev/null || true
  exit 1
fi
log "mongod готов на 127.0.0.1:${DB_PORT:-27017}"

# --- nginx ---
log "проверяю конфиг nginx"
nginx -t
log "стартую nginx (наружу — порт 80)"
nginx

# --- зависимости ---
# node_modules держим в отдельном томе: исходники монтируются с хоста, а бинари
# пакетов должны оставаться внутри контейнера — на Windows они win32, здесь Linux.
if [ ! -d node_modules/.pnpm ]; then
  log "первый запуск: pnpm install"
  pnpm install --frozen-lockfile
fi

# --- демо-данные при первом старте ---
# Пока база пуста (свежий том Mongo), наполняем её демо-бизнесом, залами и
# бронями — сотруднику не нужно вручную звать `pnpm seed`. На следующих
# перезапусках данные уже на месте, и seed не запускается: иначе он затирал бы
# всё, что сотрудник успел изменить. Отключается переменной SEED_ON_START=false.
if [ "${SEED_ON_START:-true}" = "true" ]; then
  if DB_HOST=127.0.0.1 DB_PORT="${DB_PORT:-27017}" \
      node --env-file=.env.dev scripts/ensure-demo-data.mjs; then
    log "демо-данные на месте — seed не требуется"
  else
    log "пустая база — создаю демо-данные (pnpm seed)"
    if DB_HOST=127.0.0.1 DB_PORT="${DB_PORT:-27017}" pnpm seed; then
      log "демо-данные готовы"
    else
      log "seed не удался — поднимаю приложение без демо-данных"
    fi
  fi
fi

# --- приложение ---
# Порт приложения наружу не публикуется: его закрывает nginx.
MODE="${MODE:-dev}"
log "режим запуска: $MODE"
if [ "$MODE" = "prod" ]; then
  pnpm build
  HOST=127.0.0.1 PORT=3021 exec pnpm prod
fi

exec pnpm exec nuxt dev --dotenv .env.dev --port 3021 --host 127.0.0.1
