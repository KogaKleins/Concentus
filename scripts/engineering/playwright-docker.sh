#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname -- "${BASH_SOURCE[0]}")/../.."
checkout=$(pwd -P)
container_root=/opt/concentus

prepare_output() {
  mkdir -p -- "$1"
  if [[ $(realpath -- "$1") != "$checkout/$1" ]]; then
    printf 'Diretório de saída deve ser físico: %s\n' "$1" >&2
    exit 1
  fi
}

prepare_output test-results/playwright
mounts=(--mount "type=bind,source=$checkout/test-results/playwright,target=$container_root/test-results/playwright")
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
  --file engineering/playwright.Dockerfile . >&2
image=$(<"$build_state/image-id")

docker run --rm --init --network none --shm-size=1g --cap-drop ALL \
  --security-opt no-new-privileges --user "$(id -u):$(id -g)" \
  --env CI --env CONCENTUS_VISUAL_CANDIDATES \
  "${mounts[@]}" "$image" "$@"
