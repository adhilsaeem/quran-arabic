#!/usr/bin/env bash
# Deploys the site to Cloudflare Pages and Vercel by hand (pushes to main deploy all three hosts automatically).
#   scripts/deploy.sh              both
#   scripts/deploy.sh cloudflare   only Cloudflare Pages  (project "quran-arabic" → https://quran-arabic.pages.dev)
#   scripts/deploy.sh vercel       only Vercel            (project "quran-arabic")
# Once per machine: `npx wrangler@4 login` and `npx vercel login`; the first Vercel run links the folder (.vercel/).
# VITE_PUSH_URL / VITE_PUSH_PUBLIC_KEY are read from the environment for the Cloudflare build (Vercel: project env vars).
set -euo pipefail
cd "$(dirname "$0")/.."
target="${1:-both}"
if [[ $target == both || $target == cloudflare ]]; then
  npm test
  npm run build
  WRANGLER_HIDE_BANNER=true npx --yes wrangler@4 pages deploy dist \
    --project-name "${CF_PROJECT:-quran-arabic}" --branch main --commit-dirty=true
fi
if [[ $target == both || $target == vercel ]]; then
  # Vercel builds in the cloud from the uploaded source (vercel.json); .vercelignore keeps secrets and push/ out.
  npx --yes vercel@latest deploy --prod --yes
fi
