#!/bin/bash
# Re-renders public/og-image.png from scripts/og-image.html + og-image.css. Run `npm run build` first.
# Needs the playwright devDependency and its Chromium: npx playwright install --only-shell chromium
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
source scripts/browser-libs.sh
node scripts/render-og.cjs
