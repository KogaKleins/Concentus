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

build_state=$(mktemp -d)
database_fixture="concentus-browser-${build_state##*.}"
outbox="$build_state/outbox"
database_container=''
database_volume=''
cleanup() {
  local status=0
  if [[ -n $database_container ]]; then
    docker stop "$database_container" >/dev/null || status=1
  fi
  if [[ -n $database_volume ]]; then
    docker volume rm "$database_volume" >/dev/null || status=1
  fi
  if [[ -f $build_state/image-id ]]; then
    rm -- "$build_state/image-id"
  fi
  if [[ -d $outbox ]]; then
    rm -r -- "$outbox"
  fi
  rmdir -- "$build_state"
  return "$status"
}
trap cleanup EXIT
docker build --platform linux/amd64 --iidfile "$build_state/image-id" \
  --build-arg "TEST_UID=$test_uid" --build-arg "TEST_GID=$test_gid" \
  --file engineering/playwright.Dockerfile . >&2
image=$(<"$build_state/image-id")

database_volume=$(docker volume create "$database_fixture")
database_container=$(docker run --detach --rm --network none \
  --security-opt no-new-privileges \
  --env POSTGRES_USER=concentus_browser --env POSTGRES_DB=concentus_browser \
  --env POSTGRES_PASSWORD=synthetic-browser-db --env POSTGRES_INITDB_ARGS=--auth=scram-sha-256 \
  --mount "type=volume,source=$database_volume,target=/var/run/postgresql" \
  --tmpfs /var/lib/postgresql/data \
  postgres:17.12-bookworm -c "listen_addresses=")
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

mkdir -m 0700 -- "$outbox"
socket_mount="type=volume,source=$database_volume,target=/var/run/postgresql,readonly"
outbox_mount="type=bind,source=$outbox,target=/identity-outbox"
database_suffix='@localhost/concentus_browser?host=%2Fvar%2Frun%2Fpostgresql'
docker run --rm --network none --cap-drop ALL --security-opt no-new-privileges \
  --user "$test_uid:$test_gid" --mount "$socket_mount" --mount "$outbox_mount" \
  --env "DATABASE_URL=postgresql://concentus_browser:synthetic-browser-db$database_suffix" \
  --env CONCENTUS_LOCAL_IDENTITY=1 --env CONCENTUS_MAIL_OUTBOX=/identity-outbox \
  --entrypoint sh "$image" -ec 'pnpm db:migrate && pnpm db:seed:demo' >&2
docker exec -i --env PGPASSWORD=synthetic-browser-db "$database_container" psql -X -q -v ON_ERROR_STOP=1 \
  -U concentus_browser -d concentus_browser \
  > /dev/null <<'SQL'
CREATE ROLE concentus_browser_api LOGIN PASSWORD 'synthetic-browser-api';
SQL
docker exec -i --env PGPASSWORD=synthetic-browser-db "$database_container" psql -X -q -v ON_ERROR_STOP=1 \
  -U concentus_browser -d concentus_browser -v runtime_role=concentus_browser_api \
  < database/roles/identity-runtime.sql

docker run --rm --init --network none --shm-size=1g --cap-drop ALL \
  --security-opt no-new-privileges --user "$test_uid:$test_gid" \
  --env CI --env CONCENTUS_VISUAL_CANDIDATES \
  --env "CONCENTUS_E2E_DATABASE_URL=postgresql://concentus_browser_api:synthetic-browser-api$database_suffix" \
  --env CONCENTUS_E2E_OUTBOX=/identity-outbox \
  --mount "$socket_mount" --mount "$outbox_mount,readonly" \
  "${mounts[@]}" "$image" --output "$artifact_root/run" "$@"
