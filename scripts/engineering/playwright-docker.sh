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
trap 'if [[ -f $build_state/image-id ]]; then rm -- "$build_state/image-id"; fi; rmdir -- "$build_state"' EXIT
docker build --platform linux/amd64 --iidfile "$build_state/image-id" \
  --build-arg "TEST_UID=$test_uid" --build-arg "TEST_GID=$test_gid" \
  --file engineering/playwright.Dockerfile . >&2
image=$(<"$build_state/image-id")

docker run --rm --init --network none --shm-size=1g --cap-drop ALL \
  --security-opt no-new-privileges --user "$test_uid:$test_gid" \
  --env CI --env CONCENTUS_VISUAL_CANDIDATES \
  "${mounts[@]}" "$image" --output "$artifact_root/run" "$@"
