#!/bin/bash
# Boots a French iPhone 16e, serves the app locally and starts Appium.
set -eo pipefail
W=$GITHUB_WORKSPACE; OUT=$W/out; mkdir -p "$OUT/logs"
DEVICE=${DEVICE:-iPhone-16e}
xcrun simctl list runtimes devicetypes > "$OUT/logs/simctl.txt"
RT=$(xcrun simctl list runtimes -j | jq -r '[.runtimes[]|select(.platform=="iOS" and .isAvailable)]|map(select(.supportedDeviceTypes[]?.identifier|endswith("'"$DEVICE"'")))|sort_by(.version|split(".")|map(tonumber))|((map(select(.version|startswith("27.0")))|.[0])//.[-1]).identifier')
echo "runtime $RT"
UDID=$(xcrun simctl create Kocchi "com.apple.CoreSimulator.SimDeviceType.$DEVICE" "$RT")
echo "UDID=$UDID" >> "$GITHUB_ENV"; echo "$UDID" > "$OUT/logs/udid.txt"
( cd "$RUNNER_TEMP" && mkdir -p ap && cd ap && export APPIUM_HOME=$RUNNER_TEMP/ah
  npm i --no-fund --no-audit appium@4.1.0 > "$OUT/logs/npm.txt" 2>&1
  npx appium driver install --source=npm appium-xcuitest-driver@13.16.0 >> "$OUT/logs/npm.txt" 2>&1 ) &
NPM=$!
# French from the very first start: written before the phone boots, which saves a second one.
P=$HOME/Library/Developer/CoreSimulator/Devices/$UDID/data/Library/Preferences; mkdir -p "$P"
plutil -create xml1 "$P/.GlobalPreferences.plist"
plutil -insert AppleLanguages -json '["fr-FR"]' "$P/.GlobalPreferences.plist"
plutil -insert AppleLocale -string fr_FR "$P/.GlobalPreferences.plist"
time xcrun simctl bootstatus "$UDID" -b | tail -2
xcrun simctl status_bar "$UDID" override --time 9:41 --batteryState discharging --batteryLevel 80 --wifiBars 3 --cellularBars 4
xcrun simctl location "$UDID" set 48.8566,2.3522
for b in com.apple.mobilesafari com.apple.webapp com.apple.SafariViewService; do xcrun simctl privacy "$UDID" grant location "$b" || true; done
wait $NPM
cd "$W"
nohup node tests/iphone/server.mjs "$W/app" > "$OUT/logs/server.txt" 2>&1 &
cd "$RUNNER_TEMP/ap"
APPIUM_HOME=$RUNNER_TEMP/ah nohup npx appium --log-level info:info --log-no-colors > "$OUT/logs/appium.txt" 2>&1 &
for i in $(seq 40); do curl -sf localhost:4723/status > /dev/null && break; sleep 1; done
curl -s localhost:4723/status; curl -sI localhost:8123/Kocchi/ | head -1
