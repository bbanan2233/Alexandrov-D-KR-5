#!/usr/bin/env bash
# Run the real commands inside an xterm and take a screenshot of that window.
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p evidence
export LANG=C.UTF-8 LC_ALL=C.UTF-8
if [ "${1:-}" = inside ]; then
  num=$2
  unset CI GITHUB_ACTIONS
  bash .github/scripts/demo.sh "$num" 2>&1 | tee "evidence/$num.txt"
  sleep 0.6
  import -window "$WINDOWID" "evidence/$num.png"
  exit 0
fi
for args in '1 74x11' '2 88x21' '3 90x6' '4 73x23'; do
  read -r num geometry <<< "$args"
  xterm -u8 -fa 'DejaVu Sans Mono' -fs 18 -b 18 -bg '#102236' -fg '#f4f8ff' \
    -geometry "$geometry" +sb -e bash .github/scripts/capture.sh inside "$num"
  test -s "evidence/$num.png"
  cat "evidence/$num.txt"
done
