#!/usr/bin/env bash
# Deploys the site to Cloudflare Pages by hand (project "quran-arabic" → https://quran-arabic.pages.dev).
# Pushes to main deploy it automatically once the repo secret CLOUDFLARE_API_TOKEN is set (.github/workflows/deploy.yml).
# Once per machine: `npx wrangler@4 login`.
# VITE_PUSH_URL / VITE_PUSH_PUBLIC_KEY are read from the environment for the build.
set -euo pipefail
cd "$(dirname "$0")/.."
# build id shown with problem reports in the admin page: the commit, plus "-dirty" when there are uncommitted changes
export APP_BUILD="$(git rev-parse --short=7 HEAD 2>/dev/null || echo local)$(git diff --quiet HEAD 2>/dev/null || echo -dirty)"
echo "Build id: $APP_BUILD"
npm test
npm run build
WRANGLER_HIDE_BANNER=true npx --yes wrangler@4 pages deploy dist \
  --project-name "${CF_PROJECT:-quran-arabic}" --branch main --commit-dirty=true
