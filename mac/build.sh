#!/bin/sh
set -eu
base=$(cd "$(dirname "$0")/.." && pwd)
dest=${1:?"Ausgabeordner angeben"}
app="$dest/Pixelwarte.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
clang -arch arm64 -arch x86_64 -fobjc-arc -mmacosx-version-min=12.0 \
  -framework Cocoa -framework WebKit -framework ApplicationServices \
  "$base/mac/Pixelwarte.m" "$base/mac/SessionEvents.m" "$base/mac/ContextMetrics.m" "$base/mac/CodexQuestions.m" \
  -o "$app/Contents/MacOS/Pixelwarte"
cp "$base/mac/Info.plist" "$app/Contents/Info.plist"
ditto "$base/resources" "$app/Contents/Resources"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
