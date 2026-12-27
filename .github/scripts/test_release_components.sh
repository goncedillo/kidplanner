#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SCRIPT="$SCRIPT_DIR/release_components.sh"
fixture="$(mktemp -d)"
trap 'rm -rf "$fixture"' EXIT

cd "$fixture"
git init -q
git config user.email test@example.invalid
git config user.name Test
mkdir -p docs
printf 'base\n' > docs/base.md
git add -f . && git commit -qm base
base="$(git rev-parse HEAD)"

assert_components() {
  local expected="$1"
  shift
  local output="$fixture/output"
  : > "$output"
  REF=refs/heads/main EVENT_NAME=push BEFORE="$base" AFTER="$SHA" SHA="$SHA" GITHUB_OUTPUT="$output" \
    bash "$SCRIPT" >/dev/null
  local actual
  actual="$(sort "$output" | tr '\n' ' ')"
  if [[ "$actual" != "$expected" ]]; then
    printf 'Expected %s but got %s\n' "$expected" "$actual" >&2
    exit 1
  fi
}

mkdir -p apps/api apps/web infra libs/shared
printf 'api\n' > apps/api/one.ts
git add -f . && git commit -qm 'api only'
SHA="$(git rev-parse HEAD)"
assert_components 'api=true infra=false web=false ' api

base="$SHA"
printf 'web\n' > apps/web/two.tsx
git add -f . && git commit -qm 'web only'
SHA="$(git rev-parse HEAD)"
assert_components 'api=false infra=false web=true ' web

base="$SHA"
printf 'infra docs\n' > infra/README.md
git add -f . && git commit -qm 'infra docs only'
SHA="$(git rev-parse HEAD)"
assert_components 'api=false infra=false web=false ' infra-docs

base="$SHA"
mkdir -p infra/envs/prod
printf 'infra\n' > infra/envs/prod/main.tf
git add -f . && git commit -qm 'nested infra only'
SHA="$(git rev-parse HEAD)"
assert_components 'api=false infra=true web=false ' nested-infra

base="$SHA"
printf 'shared\n' > libs/shared/util.ts
git add -f . && git commit -qm 'shared libs'
SHA="$(git rev-parse HEAD)"
assert_components 'api=true infra=false web=true ' shared

base="$SHA"
printf 'docs\n' > docs/unrelated.md
git add -f . && git commit -qm unrelated
SHA="$(git rev-parse HEAD)"
assert_components 'api=false infra=false web=false ' unrelated

base="$SHA"
printf 'second\n' >> docs/unrelated.md
printf 'api\n' > apps/api/two.ts
git add -f . && git commit -qm 'first change'
printf 'web again\n' > apps/web/two.tsx
git add -f . && git commit -qm 'second change'
SHA="$(git rev-parse HEAD)"
assert_components 'api=true infra=false web=true ' multi-commit

base="$SHA"
printf 'nested tsconfig\n' > apps/web/tsconfig.app.json
git add -f . && git commit -qm 'nested web tsconfig'
SHA="$(git rev-parse HEAD)"
assert_components 'api=false infra=false web=true ' nested-web-tsconfig

base="$SHA"
printf 'ignore\n' > .dockerignore
git add -f . && git commit -qm 'root dockerignore'
SHA="$(git rev-parse HEAD)"
assert_components 'api=true infra=false web=false ' root-dockerignore

base="$SHA"
git rm -q apps/api/one.ts
git commit -qm 'delete api file'
SHA="$(git rev-parse HEAD)"
assert_components 'api=true infra=false web=false ' deleted-api

base="$SHA"
git mv infra/envs/prod/main.tf infra/envs/prod/main.tofu
git commit -qm 'rename infra file'
SHA="$(git rev-parse HEAD)"
assert_components 'api=false infra=true web=false ' renamed-infra

for build_input in package.json pnpm-lock.yaml pnpm-workspace.yaml nx.json tsconfig.json tsconfig.base.json tsconfig.build.json .npmrc; do
  base="$SHA"
  printf '%s\n' "$build_input" > "$build_input"
  git add -f . && git commit -qm "root build input $build_input"
  SHA="$(git rev-parse HEAD)"
  assert_components 'api=true infra=false web=true ' "root-build-$build_input"
done

: > "$fixture/output"
REF=refs/heads/main EVENT_NAME=workflow_dispatch BEFORE= AFTER= SHA="$SHA" GITHUB_OUTPUT="$fixture/output" \
  bash "$SCRIPT" >/dev/null
[[ "$(sort "$fixture/output" | tr '\n' ' ')" == 'api=true infra=true web=true ' ]]

if REF=refs/heads/feature EVENT_NAME=workflow_dispatch BEFORE= AFTER= SHA="$SHA" GITHUB_OUTPUT="$fixture/output" \
  bash "$SCRIPT" >/dev/null 2>&1; then
  echo 'Non-main dispatch unexpectedly passed' >&2
  exit 1
fi

if REF=refs/heads/main EVENT_NAME=push BEFORE=0000000000000000000000000000000000000000 AFTER="$SHA" SHA="$SHA" GITHUB_OUTPUT="$fixture/output" \
  bash "$SCRIPT" >/dev/null 2>&1; then
  echo 'Unavailable push base unexpectedly passed' >&2
  exit 1
fi

printf 'release component fixtures passed\n'
