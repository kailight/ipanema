#!/usr/bin/env bash
#
# Единый контейнер Ipanema (nginx + приложение + MongoDB): сборка образа и запуск.
# Bash-версия docker/run.ps1 — тот же результат на Linux и macOS.
#
# Использование (из корня репозитория):
#   bash docker/run.sh                 # собрать и запустить на http://localhost:3021
#   bash docker/run.sh -p 8080         # если 3021 занят на хосте
#   bash docker/run.sh -m prod         # прод-сборка внутри контейнера
#   bash docker/run.sh -r              # пересобрать образ
#   bash docker/run.sh -n ipanema-2    # другое имя контейнера
#
# Наружу публикуется только порт nginx. Приложение (3021) и MongoDB (27017)
# остаются внутри контейнера.
#
# Монтирования:
#   <repo>                    -> /app                исходники (живая правка)
#   том ipanema-node-modules  -> /app/node_modules   зависимости, установленные в Linux
#   том ipanema-nuxt          -> /app/.nuxt          сборочный кэш только контейнера
#   том ipanema-mongo-data    -> /data/db            данные MongoDB (не в папке проекта)
#
# `.nuxt` намеренно закрыт отдельным томом: без него контейнер и возможный хостовый
# `pnpm dev` писали бы в один и тот же каталог через bind-mount репозитория и ломали
# сборку друг другу. Том именованный, поэтому пересоздание контейнера не теряет
# собранный сервер и стартует быстро.

set -euo pipefail

NAME=ipanema
PORT=3021
MODE=dev
REBUILD=0

usage() {
  sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'
}

while getopts ':n:p:m:rh' opt; do
  case "$opt" in
    n) NAME="$OPTARG" ;;
    p) PORT="$OPTARG" ;;
    m) MODE="$OPTARG" ;;
    r) REBUILD=1 ;;
    h) usage; exit 0 ;;
    :) echo "Опция -$OPTARG требует значения" >&2; exit 1 ;;
    \?) echo "Неизвестная опция: -$OPTARG" >&2; usage >&2; exit 1 ;;
  esac
done

command -v docker >/dev/null 2>&1 || { echo 'Docker не найден в PATH' >&2; exit 1; }

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ "$REBUILD" = 1 ]; then
  docker rmi ipanema:local >/dev/null 2>&1 || true
fi

echo 'Сборка образа ipanema:local ...'
docker build -t ipanema:local -f "$ROOT/docker/Dockerfile" "$ROOT"

docker rm -f "$NAME" >/dev/null 2>&1 || true

docker run -d \
  --name "$NAME" \
  -p "${PORT}:80" \
  -e "MODE=$MODE" \
  -e "CHOKIDAR_USEPOLLING=true" \
  -e "WATCHPACK_POLLING=true" \
  -v "$ROOT:/app" \
  -v "ipanema-node-modules:/app/node_modules" \
  -v "ipanema-nuxt:/app/.nuxt" \
  -v "ipanema-mongo-data:/data/db" \
  ipanema:local

URL="http://localhost:$PORT"
[ "$PORT" = "80" ] && URL='http://localhost'

echo
echo "Контейнер '$NAME' запущен:  $URL"
echo "Поддомен клиента:            $URL с Host: <slug>.localhost"
echo "Логи:                        docker logs -f $NAME"
echo "Демо-данные:                 создаются автоматически при первом запуске"
echo "Пересеять данные:            docker exec $NAME pnpm seed"
echo "Остановить:                  docker rm -f $NAME"
