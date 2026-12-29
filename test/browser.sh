#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p test-output
echo 'invalid PDF' > test-output/broken.pdf
playwright-cli -s=seepage open about:blank >/dev/null
trap 'playwright-cli -s=seepage close >/dev/null' EXIT
playwright-cli -s=seepage --raw run-code "$(sed "s@REPLACE_FILE_URL@file://$(pwd)/docs/index.html@" test/browser.js)" | tee test-output/result.txt
grep -q 'Browser checks passed' test-output/result.txt
grep -q 'Page matches' test-output/data.txt
grep -q 'No link on number' test-output/data.txt
grep -q 'Different page' test-output/data.txt
