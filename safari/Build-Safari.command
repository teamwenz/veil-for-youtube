#!/bin/bash
# Builds the Veil for YouTube Safari app with Xcode's converter and opens it in Xcode.
# Usage: double-click, or ./Build-Safari.command [bundle.identifier]
cd "$(dirname "$0")" || exit 1
BUNDLE="${1:-com.ytveil.app}"
OUT="$PWD/xcode-project"

if ! xcrun --find safari-web-extension-converter >/dev/null 2>&1; then
  echo "Xcode is required (App Store, free). Install it, open it once, then run this again."
  echo "Then run: sudo xcode-select -s /Applications/Xcode.app"
  read -n 1 -s -r -p "Press any key to close"; exit 1
fi

rm -rf "$OUT"
xcrun safari-web-extension-converter ./yt-veil \
  --project-location "$OUT" --app-name "Veil for YouTube" --bundle-identifier "$BUNDLE" \
  --macos-only --copy-resources --no-open --no-prompt --force || { read -n 1 -s -r -p "Converter failed. Press any key"; exit 1; }

PBX=$(find "$OUT" -name project.pbxproj | head -1)

# Thumbnail analysis: replace the converter's template handler with Veil's Apple Vision handler.
HANDLER=$(find "$OUT" -name SafariWebExtensionHandler.swift | head -1)
if [ -n "$HANDLER" ] && [ -f native/SafariWebExtensionHandler.swift ]; then
  cp native/SafariWebExtensionHandler.swift "$HANDLER"
  echo "Apple Vision handler installed."
fi

# Make the app ID and the extension ID match (the extension's must start with the app's).
/usr/bin/python3 - "$PBX" "$BUNDLE" << 'PY'
import re, sys
p, b = sys.argv[1], sys.argv[2]
s = open(p).read()
s = re.sub(r"PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);",
           lambda m: "PRODUCT_BUNDLE_IDENTIFIER = %s;" % (b + ".Extension" if m.group(1).strip('"').endswith(".Extension") or "xtension" in m.group(1) else b), s)
open(p, "w").write(s)
PY

# Put the Veil icon into the app's icon set.
SET=$(find "$OUT" -name AppIcon.appiconset -type d | head -1)
if [ -n "$SET" ] && [ -f yt-veil/icons/app/icon-1024.png ]; then
  /usr/bin/python3 - "$SET" << 'PY'
import json, subprocess, sys, os
d = sys.argv[1]
c = json.load(open(os.path.join(d, "Contents.json")))
for im in c.get("images", []):
    f = im.get("filename")
    if not f: continue
    w, _ = im["size"].split("x"); px = int(float(w) * int(im.get("scale", "1x")[0]))
    subprocess.run(["sips", "-z", str(px), str(px), "yt-veil/icons/app/icon-1024.png", "--out", os.path.join(d, f)],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
PY
fi

PROJ=$(find "$OUT" -name "*.xcodeproj" -maxdepth 3 | head -1)
echo "Done: $PROJ"
open "$PROJ"
echo "In Xcode: choose the 'Veil for YouTube' scheme, press Run (Cmd+R). See SAFARI.md for the Safari side."
