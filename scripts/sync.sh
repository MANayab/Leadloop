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

# Build-only placeholders stay inside this subshell: they are never persisted,
# never affect earlier checks, and never replace values supplied by the user.
(
  if [[ -z "\${BETTER_AUTH_URL+x}" ]]; then
    export BETTER_AUTH_URL="http://localhost:3000"
  fi
  if [[ -z "\${BETTER_AUTH_SECRET+x}" ]]; then
    export BETTER_AUTH_SECRET="leadloop-build-only-placeholder-secret-not-for-runtime-000000000000"
  fi
  if [[ -z "\${DATABASE_URL+x}" ]]; then
    export DATABASE_URL="postgres://user:pass@localhost:5432/placeholder"
  fi

  pnpm build
)

git add -u
if ! git diff --cached --quiet; then
  git commit -m "style: format"
fi

git push -u origin "$branch"
