# Veil icon: Wenz's V (his own curves, v-curves.svg, 20 Dec 2026) with clean procedural volume: a rounded bevel lit
# from the top left, a soft cast shadow on the tile, and the tile's own glow and rim.
#   A (light theme): YouTube's red → magenta tile (45°, magenta top right, as YouTube's gradient), white V
#   B (dark theme):  YouTube's near-black tile, red → magenta V
# Colours: YouTube red #FF0033, the magenta of YouTube's gradient #FF2791 (rgb 255, 39, 145), near-black #212121 →
# #0F0F0F (YouTube's dark background).
import numpy as np, cv2, sys, re
from PIL import Image

import os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC_V = os.path.join(HERE, 'v-curves.svg')               # the V: Wenz's two strokes as cubic Bézier paths
SRC_APP = os.path.join(HERE, 'v-source-1024.png')        # the original violet icon: the macOS template (tile shape, shadow)
SRC_256 = os.path.join(HERE, 'tile-source-256.png')      # the Chrome tile's shape
RED, MAG = np.array([255, 0, 51.]), np.array([255, 39, 145.])
# where the V sits on the tile (as Wenz placed his V on the icon): its height, and the centre of its box
V_HEIGHT, V_CX, V_CY = 0.790, 0.4875, 0.490

def v_paths():
    # the outlines as polylines: each path's cubic segments (absolute M / C / Z, as the SVG has them), finely sampled
    svg = open(SRC_V).read()
    out = []
    for d in re.findall(r'<path[^>]*\sd="([^"]+)"', svg):
        tok = re.findall(r'[MCZmcz]|-?\d*\.?\d+(?:[eE][-+]?\d+)?', d)
        i, cmd, cur, pts = 0, None, None, []
        t = np.linspace(0, 1, 64)[:, None]
        while i < len(tok):
            if tok[i] in 'MCZmcz':
                cmd = tok[i]; i += 1
                if cmd in 'Zz': break
                if cmd not in 'MC': raise ValueError('v-curves.svg: only absolute M, C and Z are read, found ' + cmd)
                continue
            if cmd == 'M':
                cur = np.array([float(tok[i]), float(tok[i + 1])]); pts.append(cur[None]); i += 2; cmd = 'C'
            else:
                P1, P2, P3 = (np.array([float(tok[i + j]), float(tok[i + j + 1])]) for j in (0, 2, 4)); i += 6
                pts.append(((1 - t) ** 3 * cur + 3 * (1 - t) ** 2 * t * P1 + 3 * (1 - t) * t ** 2 * P2 + t ** 3 * P3)[1:])
                cur = P3
        out.append(np.vstack(pts))
    return out

def v_mask(n=1024, ss=4):
    paths = v_paths()
    P = np.vstack(paths); x0, y0 = P.min(0); x1, y1 = P.max(0)
    k = V_HEIGHT * n / (y1 - y0)
    ox, oy = V_CX * n - (x0 + x1) / 2 * k, V_CY * n - (y0 + y1) / 2 * k
    N = n * ss; img = np.zeros((N, N), np.uint8)
    polys = [np.round(((p * k + [ox, oy]) * ss) * 16).astype(np.int32) for p in paths]   # 4 bits of sub-pixel precision
    cv2.fillPoly(img, polys, 255, lineType=cv2.LINE_AA, shift=4)
    return cv2.resize(img.astype(np.float32) / 255, (n, n), interpolation=cv2.INTER_AREA)

def tile_alpha_chrome(n=1024):
    a = np.array(Image.open(SRC_256).convert('RGBA'))[..., 3].astype(np.float32) / 255
    a = cv2.resize(a, (n, n), interpolation=cv2.INTER_CUBIC)
    a = cv2.GaussianBlur(a, (0, 0), n / 1500)
    return np.clip((a - 0.5) * 3 + 0.5, 0, 1)

def grad45(n, c0, c1):
    # 0 at bottom left → 1 at top right (YouTube: 45°, magenta on the right)
    yy, xx = np.mgrid[0:n, 0:n] / (n - 1)
    g = np.clip((xx + (1 - yy)) / 2, 0, 1)[..., None]
    return c0 * (1 - g) + c1 * g

def shade_v(m, n):
    # height: the outline blurred (a pillow bevel, smooth everywhere); normal from its gradient
    w = n * 0.012
    h = cv2.GaussianBlur(m.astype(np.float32), (0, 0), w)
    h = np.clip(h * 2.0, 0, 1)
    gy, gx = np.gradient(h * w * 2.2)
    N = np.dstack([-gx, -gy, np.ones_like(h)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
    L = np.array([-0.55, -0.7, 0.55]); L /= np.linalg.norm(L)        # light from the top left
    diff = np.clip((N * L).sum(2), 0, 1)
    H = L + np.array([0, 0, 1.]); H /= np.linalg.norm(H)
    spec = np.clip((N * H).sum(2), 0, 1) ** 28
    # along the stroke: lighter at the top, a touch darker toward the bottom tip
    yy = np.mgrid[0:n, 0:n][0] / (n - 1)
    along = 1.06 - 0.16 * yy
    return diff, spec, along

def soft(a, r):
    return cv2.GaussianBlur(a.astype(np.float32), (0, 0), r)

def render(kind, n=1024, alpha=None):
    m = v_mask(n)
    A = tile_alpha_chrome(n) if alpha is None else alpha
    yy, xx = np.mgrid[0:n, 0:n] / (n - 1)
    if kind == 'A':
        tile = grad45(n, RED, MAG)
        glow = np.exp(-(((xx - 0.5) / 0.55) ** 2 + ((yy - 0.05) / 0.45) ** 2))[..., None]   # soft light from the top
        tile = tile * (0.92 + 0.12 * glow) + 255 * 0.05 * glow
        vb = np.array([255, 255, 255.]); vshade = np.array([255, 196, 220.])        # white body, pink in the shade
    else:
        c0, c1 = np.array([42., 42., 42.]), np.array([15., 15., 15.])
        g = np.clip((xx * 0.35 + yy * 0.65), 0, 1)[..., None]                       # lighter top left → darker bottom right
        tile = c0 * (1 - g) + c1 * g
        glow = np.exp(-(((xx - 0.45) / 0.6) ** 2 + ((yy - 0.0) / 0.5) ** 2))[..., None]
        tile = tile + 18 * glow
    # the V's cast shadow on the tile (down and to the right)
    sh = np.roll(np.roll(soft(m, n * 0.012), int(n * 0.012), 0), int(n * 0.006), 1)
    tile = tile * (1 - (0.30 if kind == 'A' else 0.55) * sh[..., None])
    diff, spec, along = shade_v(m, n)
    if kind == 'A':
        ys, xs = np.where(m > 0.5); y0, y1 = ys.min(), ys.max()
        fall = np.clip(1.1 - 0.45 * (yy * (n - 1) - y0) / (y1 - y0), 0, 1)                       # pinker toward the tips
        t = np.clip((0.3 + 0.95 * diff) * (0.72 + 0.28 * fall), 0, 1)[..., None]
        v = vshade * (1 - t) + vb * t
        v = v + (255 - v) * spec[..., None] * 0.9
    else:
        # red → magenta across the V itself (its own box), so both colours really show
        ys, xs = np.where(m > 0.5); x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
        g = np.clip(((xx * (n - 1) - x0) / (x1 - x0) + (1 - (yy * (n - 1) - y0) / (y1 - y0))) / 2, 0, 1)[..., None]
        base = RED * (1 - g) + MAG * g
        fall = np.clip(1.14 - 0.34 * (yy * (n - 1) - y0) / (y1 - y0), 0.78, 1.14)[..., None]   # lit top, deeper tips
        v = base * (0.48 + 0.66 * diff[..., None]) * fall
        v = v + (255 - v) * (spec[..., None] * 1.0)
    out = tile * (1 - m[..., None]) + v * m[..., None]
    # rim: a hairline of light along the tile's top edge, a darker one at the bottom (volume)
    e = soft(A, n / 600) - soft(A, n / 160)
    rim = np.clip(e, 0, 1)[..., None]
    top = (1 - yy)[..., None]
    out = out + rim * (top * (60 if kind == 'B' else 40)) - rim * ((1 - top) * 25)
    rgba = np.dstack([np.clip(out, 0, 255), A * 255]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')

def grey(img, dark):
    a = np.array(img).astype(np.float32)
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2])[..., None]
    if dark:   # paused, dark theme: dark tile, the V in light grey
        g = lum * 0.55 + 40 * (lum > 70)
    else:      # paused, light theme: grey tile, white V
        g = 120 + lum * 0.45
    out = np.dstack([np.repeat(np.clip(g, 0, 255), 3, 2), a[..., 3]]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def sizes(img, prefix, out_dir, sz):
    for s in sz:
        r = img.resize((s, s), Image.LANCZOS)
        r.save(f'{out_dir}/{prefix}-{s}.png')

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else 'icon-preview'
    import os; os.makedirs(out, exist_ok=True)
    a, b = render('A'), render('B')
    a.save(f'{out}/A-1024.png'); b.save(f'{out}/B-1024.png')
    print('ok')
