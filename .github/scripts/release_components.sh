#!/usr/bin/env bash
set -euo pipefail

# D-49: select affected production components from the complete push range.
if [[ "$REF" != "refs/heads/main" ]]; then
  echo '::error::Production releases only run from main.'
  exit 1
fi

if [[ "$EVENT_NAME" == "workflow_dispatch" ]]; then
  {
    echo 'api=true'
    echo 'web=true'
    echo 'infra=true'
  } >> "$GITHUB_OUTPUT"
  exit 0
fi

if [[ "$EVENT_NAME" != "push" || -z "${BEFORE:-}" || -z "${AFTER:-}" ]]; then
  echo '::error::The push range could not be determined.'
  exit 1
fi

if [[ "$BEFORE" =~ ^0+$ ]] || ! git cat-file -e "${BEFORE}^{commit}"; then
  echo '::error::The push base commit is unavailable; refusing to report no changes.'
  exit 1
fi
if ! git cat-file -e "${AFTER}^{commit}" || [[ "$AFTER" != "$SHA" ]]; then
  echo '::error::The push tip does not match the checked-out release SHA.'
  exit 1
fi

api=false
web=false
infra=false
while IFS= read -r path; do
  case "$path" in
    apps/api/*|libs/*) api=true ;;
    apps/web/*) web=true ;;
    infra/*.md|infra/**/*.md) ;;
    infra/*) infra=true ;;
    package.json|pnpm-lock.yaml|pnpm-workspace.yaml|nx.json|tsconfig.json|tsconfig.*.json|.npmrc)
      api=true
      web=true
      ;;
    .dockerignore) api=true ;;
  esac
  if [[ "$path" == libs/* ]]; then
    web=true
  fi
done < <(git diff --name-only --diff-filter=ACDMRTUXB "$BEFORE" "$AFTER")

{
  echo "api=$api"
  echo "web=$web"
  echo "infra=$infra"
} >> "$GITHUB_OUTPUT"
printf 'Selected release components: api=%s web=%s infra=%s\n' "$api" "$web" "$infra"
