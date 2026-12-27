#!/bin/bash
# Waits for the next command file on the iphone-tests branch, then runs it.
# NN.mjs: a plain test. NN.key + NN.enc: a test and an app that are not public yet, readable only by this Mac; its pictures leave locked too.
main() {
N=$1; export OUT=$GITHUB_WORKSPACE/rounds/$N; mkdir -p "$OUT"; cd "$GITHUB_WORKSPACE/tests"
K=$RUNNER_TEMP/mac.pem; [ -f "$K" ] || openssl genrsa -out "$K" 3072 2>/dev/null
for i in $(seq 900); do
  git fetch -q --depth 1 origin iphone-tests && git reset -q --hard FETCH_HEAD
  [ -f iphone/cmd/stop ] && { echo "STOP=1" >> "$GITHUB_ENV"; exit 0; }
  [ -f "iphone/cmd/$N.mjs" ] || [ -f "iphone/cmd/$N.enc" ] && break; sleep 4
done
if [ -f "iphone/cmd/$N.enc" ]; then
  P=$RUNNER_TEMP/p$N; mkdir -p "$P/out"; OPUB=$OUT; export OUT=$P/out
  openssl rsautl -decrypt -inkey "$K" -in "iphone/cmd/$N.key" -out "$P/k" 2>/dev/null
  openssl enc -d -aes-256-cbc -pbkdf2 -pass "file:$P/k" -in "iphone/cmd/$N.enc" | tar xz -C "$P"
  [ -d "$P/app" ] && { rsync -a --delete --exclude .git "$P/app/" "$GITHUB_WORKSPACE/app/"; }
  cp "$P/test.mjs" "iphone/private.mjs"
  perl -e 'alarm shift; exec @ARGV' 1500 node iphone/private.mjs > "$OUT/log.txt" 2>&1; echo "exit $?" >> "$OUT/log.txt"; rm -f iphone/private.mjs
  tar cz -C "$P/out" . | openssl enc -aes-256-cbc -pbkdf2 -pass "file:$P/k" -out "$OPUB/out.enc"; echo "private round done"; exit 0
fi
[ -f "iphone/cmd/$N.mjs" ] || { echo "STOP=1" >> "$GITHUB_ENV"; exit 0; }
perl -e 'alarm shift; exec @ARGV' 900 node "iphone/cmd/$N.mjs" > "$OUT/log.txt" 2>&1; echo "exit $?" >> "$OUT/log.txt"
openssl rsa -in "$K" -pubout -out "$OUT/mac.pub" 2>/dev/null
cp "$GITHUB_WORKSPACE/out/logs/appium.txt" "$OUT/" 2>/dev/null; tail -40 "$OUT/log.txt"
}
main "$@"; exit
