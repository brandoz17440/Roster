#!/bin/bash
# The archive is built without a signature. This adds a stand-in one that carries the App Group entitlement, so Apple's cloud signing keeps it when it signs for real.
set -eu
A="$1/Products/Applications/Vigilia.app"; E="$(cd "$(dirname "$0")/.." && pwd)/App/Vigilia.entitlements"
codesign -f -s - --generate-entitlement-der --entitlements "$E" "$A/PlugIns/VigiliaWidgets.appex"
codesign -f -s - --generate-entitlement-der --entitlements "$E" "$A"
for p in "$A" "$A/PlugIns/VigiliaWidgets.appex"; do codesign -d --entitlements - --xml "$p" 2>/dev/null | grep -q "group.io.github.brandoz17440.vigilia" || { echo "::error::$p lost its App Group"; exit 1; }; done
echo "App Group entitlement is on the app and the widgets"
