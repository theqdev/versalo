#!/bin/bash
# Checks the built page against the brief (headline, meta, 390px, form, dataLayer). Run `npm run build` first.
# Needs the playwright devDependency and its Chromium: npx playwright install --only-shell chromium
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
source scripts/browser-libs.sh
node scripts/check.cjs
