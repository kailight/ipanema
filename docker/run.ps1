<#
  Единый контейнер Ipanema (nginx + приложение + MongoDB): сборка образа и запуск.

  Использование (из корня репозитория):
    powershell -ExecutionPolicy Bypass -File docker/run.ps1              # собрать и запустить
    powershell -ExecutionPolicy Bypass -File docker/run.ps1 -Port 8080   # если 80 занят на хосте
    powershell -ExecutionPolicy Bypass -File docker/run.ps1 -Mode prod   # прод-сборка внутри контейнера
    powershell -ExecutionPolicy Bypass -File docker/run.ps1 -Rebuild     # пересобрать образ

  Наружу публикуется только порт nginx. Приложение (3021) и MongoDB (27017)
  остаются внутри контейнера.

  Монтирования:
    <repo>                    -> /app                исходники с Windows (живая правка)
    том ipanema-node-modules  -> /app/node_modules   зависимости, установленные в Linux
    том ipanema-mongo-data    -> /data/db            данные MongoDB (не в папке проекта)
#>
param(
  [string]$Name = 'ipanema',
  [int]   $Port = 80,
  [string]$Mode = 'dev',
  [switch]$Rebuild
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

if ($Rebuild) { docker rmi ipanema:local 2>$null | Out-Null }

Write-Host 'Сборка образа ipanema:local ...'
docker build -t ipanema:local -f (Join-Path $root 'docker/Dockerfile') $root
if ($LASTEXITCODE -ne 0) { throw 'Сборка образа не удалась' }

docker rm -f $Name 2>$null | Out-Null

docker run -d `
  --name $Name `
  -p "${Port}:80" `
  -e "MODE=$Mode" `
  -e "CHOKIDAR_USEPOLLING=true" `
  -e "WATCHPACK_POLLING=true" `
  -v "${root}:/app" `
  -v "ipanema-node-modules:/app/node_modules" `
  -v "ipanema-mongo-data:/data/db" `
  ipanema:local
if ($LASTEXITCODE -ne 0) { throw 'Запуск контейнера не удался' }

$url = if ($Port -eq 80) { 'http://localhost' } else { "http://localhost:$Port" }
Write-Host ''
Write-Host "Контейнер '$Name' запущен:  $url"
Write-Host "Поддомен клиента:            $url с Host: <slug>.localhost"
Write-Host "Логи:                        docker logs -f $Name"
Write-Host "Демо-данные:                 создаются автоматически при первом запуске"
Write-Host "Пересеять данные:            docker exec $Name pnpm seed"
Write-Host "Остановить:                  docker rm -f $Name"
