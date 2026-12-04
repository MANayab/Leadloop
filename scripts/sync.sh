#!/usr/bin/env bash
set -Eeuo pipefail

fail() {
  printf 'sync: %s\n' "$*" >&2
  exit 1
}

branch="$(git branch --show-current)"
[ -n "$branch" ] || fail "detached HEAD is not supported."

case "$branch" in
  main|master)
    fail "refusing to run on protected branch '$branch'. Switch to a feature branch."
    ;;
esac

git fetch origin
git pull --ff-only origin "$branch"

if [ -f next-env.d.ts ] && git ls-files --error-unmatch next-env.d.ts >/dev/null 2>&1; then
  git restore -- next-env.d.ts
fi

[ -z "$(git status --porcelain)" ] || fail "working tree is not clean after sync; inspect changes before continuing."

pnpm install --frozen-lockfile
pnpm exec prettier --write .
pnpm lint
pnpm typecheck
pnpm test
pnpm build

git add -u
if ! git diff --cached --quiet; then
  git commit -m "style: format"
fi

git push -u origin "$branch"
