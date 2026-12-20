# Icons

`make_icons.py` writes every icon file in `icons/` from `render_icon.py`: the light-theme icon (`icon-*`, YouTube's
red → magenta tile with a white V), the dark-theme icon (`icon-dark-*`, YouTube's near-black tile with a red →
magenta V), the grey paused versions (`off-*`, `off-dark-*`), `store-128.png` and the Safari app icon in `icons/app/`.

The V is Wenz's own drawing, `v-curves.svg` (two closed paths of cubic Bézier curves; only absolute `M`, `C` and `Z`
are read). `render_icon.py` places it on the tile at 79 % of the tile's height, its box centred at 48.75 % / 49 %
(`V_HEIGHT`, `V_CX`, `V_CY`), as Wenz placed his V on the icon. The tile's shape comes from the original violet icon,
kept as `tile-source-256.png` (Chrome icon) and `v-source-1024.png` (the macOS template with its shadow); the V's
volume, its shadow and the tile's light are drawn by `render_icon.py`. To change the V, replace `v-curves.svg`
and run the line below.

    python3 tools/build/icons/make_icons.py icons
