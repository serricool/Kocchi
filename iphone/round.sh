#!/bin/bash
# Waits for the next command file on the iphone-tests branch, then runs it.
N=$1; export OUT=$GITHUB_WORKSPACE/rounds/$N; mkdir -p "$OUT"; cd "$GITHUB_WORKSPACE/tests"
for i in $(seq 300); do
  git fetch -q --depth 1 origin iphone-tests && git reset -q --hard FETCH_HEAD
  [ -f iphone/cmd/stop ] && { echo "STOP=1" >> "$GITHUB_ENV"; exit 0; }
  [ -f "iphone/cmd/$N.mjs" ] && break; sleep 4
done
[ -f "iphone/cmd/$N.mjs" ] || { echo "STOP=1" >> "$GITHUB_ENV"; exit 0; }
perl -e 'alarm shift; exec @ARGV' 900 node "iphone/cmd/$N.mjs" > "$OUT/log.txt" 2>&1; echo "exit $?" >> "$OUT/log.txt"
cp "$GITHUB_WORKSPACE/out/logs/appium.txt" "$OUT/" 2>/dev/null; tail -40 "$OUT/log.txt"
