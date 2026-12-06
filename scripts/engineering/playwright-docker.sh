#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname -- "${BASH_SOURCE[0]}")/../.."
checkout=$(pwd -P)
container_root=/opt/concentus
artifact_root=$container_root/browser-artifacts
test_uid=$(id -u)
test_gid=$(id -g)

prepare_output() {
  mkdir -p -- "$1"
  if [[ $(realpath -- "$1") != "$checkout/$1" ]]; then
    printf 'Diretório de saída deve ser físico: %s\n' "$1" >&2
    exit 1
  fi
}

prepare_output test-results/playwright
mounts=(--mount "type=bind,source=$checkout/test-results/playwright,target=$artifact_root")
if [[ -n ${CONCENTUS_VISUAL_CANDIDATES:-} ]]; then
  if [[ -n ${CI:-} || ! $CONCENTUS_VISUAL_CANDIDATES =~ ^artifacts/s02/[a-zA-Z0-9_-]+$ ]]; then
    printf 'Use um novo subdiretório de artifacts/s02 para capturas locais.\n' >&2
    exit 1
  fi
  prepare_output artifacts/s02
  mkdir -- "$CONCENTUS_VISUAL_CANDIDATES"
  mounts+=(--mount "type=bind,source=$checkout/$CONCENTUS_VISUAL_CANDIDATES,target=$container_root/$CONCENTUS_VISUAL_CANDIDATES")
fi

namespace=io.github.kogakleins.concentus
endpoint=${DOCKER_HOST:-$(docker context inspect --format '{{.Endpoints.docker.Host}}')}
if [[ $endpoint != unix://* ]]; then
  printf 'Execute o Playwright com um daemon Docker local.\n' >&2
  exit 1
fi
export DOCKER_HOST="$endpoint"
unset DOCKER_CONTEXT
prepare_output .tmp/docker-runs
run_id=$(node -p "require('node:crypto').randomUUID()")
prefix="concentus-test-$run_id"
lease_dir="$checkout/.tmp/docker-runs/$run_id"
mkdir -m 0700 -- "$lease_dir"
exec {lease_fd}>"$lease_dir/lease"
flock -n "$lease_fd"
docker info --format '{{.ID}}' > "$lease_dir/daemon"
printf 'Execução Playwright Docker: %s\n' "$run_id" >&2

outbox="$lease_dir/outbox"
mkdir -m 0700 -- "$outbox"
mkdir -m 0700 -- "$outbox/identity" "$outbox/platform"
database_container="$prefix-postgres"
database_volume="$prefix-pg-socket"
image="concentus/playwright:test-$run_id"
step_pid=''

run_and_wait() {
  "$@" <&0 &
  step_pid=$!
  local status=0
  wait "$step_pid" || status=$?
  step_pid=''
  return "$status"
}

inspect_resource() {
  local output
  if output=$(docker "$@" 2>&1); then
    printf '%s\n' "$output"
    return 0
  fi
  case ${output,,} in
    *"no such container"*|*"no such volume"*|*"no such image"*|*"no such object"*) return 3 ;;
    *) printf 'Falha ao inspecionar %s.\n' "${@: -1}" >&2; return 1 ;;
  esac
}

cleanup_container() {
  local info owner id running code=0
  info=$(inspect_resource container inspect --format '{{index .Config.Labels "io.github.kogakleins.concentus.run-id"}} {{.Id}} {{.State.Running}}' "$1") || code=$?
  case "$code" in 3) return 0 ;; 0) ;; *) return 1 ;; esac
  read -r owner id running <<< "$info"
  [[ $owner == "$run_id" ]] || return 1
  if [[ $running == true ]]; then docker stop "$id" >/dev/null || return; fi
  docker container rm "$id" >/dev/null
}

cleanup() {
  local original=$?
  trap - EXIT
  trap '' INT TERM HUP
  if [[ -n $step_pid ]]; then
    kill -TERM "$step_pid" 2>/dev/null || :
    wait "$step_pid" 2>/dev/null || :
  fi
  if [[ $(docker info --format '{{.ID}}' 2>/dev/null || :) != $(<"$lease_dir/daemon") ]]; then
    printf 'Daemon original indisponível para limpar a execução %s.\n' "$run_id" >&2
    exit "$original"
  fi
  local status=0 component owner info image_id
  for component in browser seed postgres; do
    cleanup_container "$prefix-$component" || status=1
  done
  local code=0
  owner=$(inspect_resource volume inspect --format '{{index .Labels "io.github.kogakleins.concentus.run-id"}}' "$database_volume") || code=$?
  case $code in
    0) if [[ $owner == "$run_id" ]]; then docker volume rm "$database_volume" >/dev/null || status=1; else status=1; fi ;;
    3) ;;
    *) status=1 ;;
  esac
  code=0
  info=$(inspect_resource image inspect --format '{{index .Config.Labels "io.github.kogakleins.concentus.run-id"}} {{.Id}}' "$image") || code=$?
  case $code in
    0)
      read -r owner image_id <<< "$info"
      if [[ $owner == "$run_id" ]]; then docker image rm --no-prune "$image_id" >/dev/null || status=1; else status=1; fi ;;
    3) ;;
    *) status=1 ;;
  esac
  rm -r -- "$outbox" || status=1
  if [[ $status != 0 ]]; then
    printf 'Limpeza incompleta da execução %s. Consulte pnpm docker:audit.\n' "$run_id" >&2
  fi
  exit "$original"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP

common_labels=(--label "$namespace.environment=test" --label "$namespace.lifecycle=temporary" --label "$namespace.run-id=$run_id")
run_and_wait docker build --platform linux/amd64 --tag "$image" \
  --label "$namespace.run-id=$run_id" \
  --build-arg "TEST_UID=$test_uid" --build-arg "TEST_GID=$test_gid" \
  --file engineering/playwright.Dockerfile . >&2

docker volume create "${common_labels[@]}" --label "$namespace.component=pg-socket" "$database_volume" >/dev/null
docker run --detach --name "$database_container" --network none \
  "${common_labels[@]}" --label "$namespace.component=postgres" \
  --security-opt no-new-privileges \
  --env POSTGRES_USER=concentus_browser --env POSTGRES_DB=concentus_browser \
  --env POSTGRES_PASSWORD=synthetic-browser-db --env POSTGRES_INITDB_ARGS=--auth=scram-sha-256 \
  --mount "type=volume,source=$database_volume,target=/var/run/postgresql" \
  --tmpfs /var/lib/postgresql/data \
  postgres:17.12-bookworm -c "listen_addresses=" >/dev/null
database_ready=false
for (( attempt=0; attempt<45; attempt++ )); do
  if docker exec "$database_container" sh -ec \
    'test "$(cat /proc/1/comm)" = postgres && pg_isready -q -U concentus_browser -d concentus_browser'; then
    database_ready=true
    break
  fi
  sleep 1
done
if [[ $database_ready != true ]]; then
  printf 'PostgreSQL descartável não ficou pronto.\n' >&2
  exit 1
fi

socket_mount="type=volume,source=$database_volume,target=/var/run/postgresql,readonly"
outbox_mount="type=bind,source=$outbox,target=/fixture-outbox"
database_suffix='@localhost/concentus_browser?host=%2Fvar%2Frun%2Fpostgresql'
run_and_wait docker run --name "$prefix-seed" --platform linux/amd64 --network none --cap-drop ALL --security-opt no-new-privileges \
  "${common_labels[@]}" --label "$namespace.component=seed" \
  --user "$test_uid:$test_gid" --mount "$socket_mount" --mount "$outbox_mount" \
  --env "DATABASE_URL=postgresql://concentus_browser:synthetic-browser-db$database_suffix" \
  --env CONCENTUS_LOCAL_IDENTITY=1 --env CONCENTUS_MAIL_OUTBOX=/fixture-outbox/identity \
  --entrypoint sh "$image" -ec 'pnpm db:migrate && pnpm db:seed:demo && umask 077 && pnpm --silent platform:bootstrap 3d5acb71-c8b5-48ba-bd2b-474d342e280f > /fixture-outbox/platform/bootstrap' >&2
docker exec -i --env PGPASSWORD=synthetic-browser-db "$database_container" psql -X -q -v ON_ERROR_STOP=1 \
  -U concentus_browser -d concentus_browser \
  > /dev/null <<'SQL'
CREATE ROLE concentus_browser_api LOGIN PASSWORD 'synthetic-browser-api';
SQL
docker exec -i --env PGPASSWORD=synthetic-browser-db "$database_container" psql -X -q -v ON_ERROR_STOP=1 \
  -U concentus_browser -d concentus_browser -v runtime_role=concentus_browser_api \
  < database/roles/identity-runtime.sql
docker exec -i --env PGPASSWORD=synthetic-browser-db "$database_container" psql -X -q -v ON_ERROR_STOP=1 \
  -U concentus_browser -d concentus_browser -v runtime_role=concentus_browser_api \
  < database/roles/administration-runtime.sql

run_and_wait docker run --name "$prefix-browser" --platform linux/amd64 --init --network none --shm-size=1g --cap-drop ALL \
  "${common_labels[@]}" --label "$namespace.component=browser" \
  --security-opt no-new-privileges --user "$test_uid:$test_gid" \
  --env CI --env CONCENTUS_VISUAL_CANDIDATES \
  --env "CONCENTUS_E2E_DATABASE_URL=postgresql://concentus_browser_api:synthetic-browser-api$database_suffix" \
  --env CONCENTUS_E2E_OUTBOX=/fixture-outbox/identity --env CONCENTUS_E2E_BOOTSTRAP=/fixture-outbox/platform/bootstrap \
  --mount "$socket_mount" --mount "$outbox_mount,readonly" \
  "${mounts[@]}" "$image" --output "$artifact_root/$run_id" "$@"
