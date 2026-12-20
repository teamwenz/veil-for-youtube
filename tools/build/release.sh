#!/bin/bash
# Builds the three deliverables from the project folder.
#   yt-veil.zip         Chrome Web Store package: runtime files, LICENSE, notices and privacy policy only
#   yt-veil-safari.zip  Safari kit: YT-Veil-Safari/ = safari/ (build script, Vision handler) + the same runtime
#                       files in yt-veil/, manifest patched for Safari (nativeMessaging, module background page)
#   yt-veil-source.zip  the complete project (private backup; not for GitHub as it is)
# usage: tools/build/release.sh <project dir> <output dir>
set -euo pipefail
SRC=$(cd "$1" && pwd); OUT=$(cd "$2" && pwd)
RUNTIME=(manifest.json background.js content.js content.css settings.js shared.js match.js library.js i18n.js
  semantic.js sem-tokenizer.js theme.js popup.html ui.css
  icons/icon-16.png icons/icon-32.png icons/icon-48.png icons/icon-64.png icons/icon-128.png icons/icon-256.png
  icons/icon-dark-16.png icons/icon-dark-32.png icons/icon-dark-48.png icons/icon-dark-64.png icons/icon-dark-128.png icons/icon-dark-256.png
  icons/off-16.png icons/off-32.png icons/off-48.png icons/off-dark-16.png icons/off-dark-32.png icons/off-dark-48.png
  models/veil-sem models/veil-img vendor LICENSE THIRD-PARTY-NOTICES.md PRIVACY.md)
if grep -q "CONTACT-EMAIL" "$SRC/PRIVACY.md"; then
  echo "warning: PRIVACY.md still says CONTACT-EMAIL; fill in the project e-mail before the build you upload" >&2
fi
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$TMP/ext"
for f in "${RUNTIME[@]}"; do mkdir -p "$TMP/ext/$(dirname "$f")"; cp -r "$SRC/$f" "$TMP/ext/$f"; done
# every file the extension loads must be in the package
python3 - "$TMP/ext" <<'PY'
import json, os, re, sys
d = sys.argv[1]; m = json.load(open(os.path.join(d, 'manifest.json')))
need = set(m['background'].values()) - {'module'} | {m['action']['default_popup']} | set(m['icons'].values())
for cs in m['content_scripts']: need |= set(cs['js']) | set(cs.get('css', []))
html = open(os.path.join(d, m['action']['default_popup'])).read()
need |= set(re.findall(r'(?:src|href)="([^"]+)"', html))
for js in [f for f in os.listdir(d) if f.endswith('.js')]:
    need |= {p.lstrip('./') for p in re.findall(r'(?:import [^"]*|import\()"(\./[^"]+)"', open(os.path.join(d, js)).read())}
missing = sorted(p for p in need if not os.path.exists(os.path.join(d, p)))
if missing: sys.exit('missing in package: %s' % missing)
PY
(cd "$TMP/ext" && rm -f "$OUT/yt-veil.zip" && zip -qr -X "$OUT/yt-veil.zip" . -x '.*')
K="$TMP/kit/YT-Veil-Safari"; mkdir -p "$K"
cp -r "$SRC/safari/." "$K/"; cp -r "$TMP/ext" "$K/yt-veil"; cp -r "$SRC/icons/app" "$K/yt-veil/icons/app"
chmod +x "$K/Build-Safari.command"   # the project folder may not keep the executable bit
python3 - "$K/yt-veil/manifest.json" <<'PY'
import json, sys
p = sys.argv[1]; m = json.load(open(p))
m['permissions'] = sorted(set(m['permissions'] + ['nativeMessaging']))
m['background'] = {'scripts': ['background.js'], 'type': 'module', 'persistent': False}
json.dump(m, open(p, 'w'), indent=2, ensure_ascii=False)
PY
(cd "$TMP/kit" && rm -f "$OUT/yt-veil-safari.zip" && zip -qr -X "$OUT/yt-veil-safari.zip" YT-Veil-Safari -x '*/.*')
(cd "$(dirname "$SRC")" && rm -f "$OUT/yt-veil-source.zip" && zip -qr -X "$OUT/yt-veil-source.zip" "$(basename "$SRC")" -x '*/.*' '*/__pycache__/*')
ls -l "$OUT"/yt-veil*.zip
