#!/usr/bin/env bash
# Four short, repeatable terminal demonstrations, used by CI for the report.
set -euo pipefail
export NO_COLOR=1
unset FORCE_COLOR
cd "$(dirname "$0")/../.."
case "${1:?Use a number from 1 to 4}" in
  1)
    cd practice-13
    echo '$ npm run --silent transaction'
    npm run --silent transaction
    ;;
  2)
    cd practice-13
    echo '$ npm run --silent test:db'
    npm run --silent test:db
    ;;
  3)
    cd practice-14
    echo '$ docker ps   # project: kr5'
    docker ps --filter label=com.docker.compose.project=kr5 \
      --format 'table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}'
    test "$(docker compose ps --status running -q | wc -l)" -eq 2
    ;;
  4)
    cd practice-14
    url=http://localhost:5505/api/health
    echo '$ curl -i http://localhost:5505/api/health'
    headers=$(mktemp)
    trap 'rm -f "$headers"' EXIT
    answer=$(curl --fail --silent --show-error --dump-header "$headers" "$url")
    grep -iE '^HTTP/|^X-Request-Id:' "$headers" | tr -d '\r'
    echo "$answer" | jq -e 'select(.status=="ok" and .database=="connected" and .memoryMiB>0 and .uptimeSec>=0)'
    id=$(awk 'tolower($1)=="x-request-id:" {print $2}' "$headers" | tr -d '\r')
    test -n "$id"
    echo '$ docker compose logs api   # matching requestId'
    docker compose logs --no-log-prefix --no-color api | jq -es --arg id "$id" \
      'map(select(.requestId==$id and .path=="/api/health" and .method=="GET" and .status==200)) | first'
    ;;
  *) exit 2 ;;
esac
