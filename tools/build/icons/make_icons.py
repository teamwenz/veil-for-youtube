# Writes every Veil icon file from render_icon.py:
#   icons/icon-{16..256}.png       light theme (A)  — also the manifest default and the store icon
#   icons/icon-dark-{16..256}.png  dark theme (B)
#   icons/off-*.png, off-dark-*.png paused (grey, dimmed like a disabled toolbar button)
#   icons/store-128.png            96 px artwork in a 128 px canvas (Chrome Web Store)
#   icons/app/…                    the Safari app icon (macOS template: 824 px tile, 100 px margin, original shadow)
import sys, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from render_icon import render, SRC_APP

DST = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'icons')
SIZES = [16, 32, 48, 64, 128, 256]

def down(img, s):
    a = np.array(img).astype(np.float32)
    # premultiplied alpha, so the edges don't get dark fringes when shrinking
    rgb, al = a[..., :3] * (a[..., 3:] / 255), a[..., 3:]
    n = a.shape[0]
    while n // 2 >= s * 2:                      # halve in steps, then the last step with area averaging
        n //= 2; rgb = cv2.resize(rgb, (n, n), interpolation=cv2.INTER_AREA); al = cv2.resize(al, (n, n), interpolation=cv2.INTER_AREA)[..., None]
    rgb = cv2.resize(rgb, (s, s), interpolation=cv2.INTER_AREA); al = cv2.resize(al, (s, s), interpolation=cv2.INTER_AREA)[..., None]
    out = np.dstack([rgb / np.maximum(al / 255, 1e-6), al])
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')

def grey(img, dark):
    a = np.array(img).astype(np.float32)
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    g = lum * 0.9 + 20 if dark else lum * 0.55 + 100     # dark: dark tile, light V; light: mid-grey tile, white V
    al = a[..., 3] * 0.55                                 # dimmed, like a disabled toolbar button
    return Image.fromarray(np.dstack([g, g, g, al]).clip(0, 255).astype(np.uint8), 'RGBA')

def main():
    A, B = render('A', 1024), render('B', 1024)
    for s in SIZES:
        down(A, s).save(f'{DST}/icon-{s}.png')
        down(B, s).save(f'{DST}/icon-dark-{s}.png')
    for s in (16, 32, 48):
        grey(down(A, s), False).save(f'{DST}/off-{s}.png')
        grey(down(B, s), True).save(f'{DST}/off-dark-{s}.png')
    store = Image.new('RGBA', (128, 128), (0, 0, 0, 0)); store.alpha_composite(down(A, 96), (16, 16)); store.save(f'{DST}/store-128.png')
    # Safari app icon: the new tile over the original macOS template (its shadow stays)
    orig = np.array(Image.open(SRC_APP).convert('RGBA')).astype(np.float32)
    crop = orig[100:924, 100:924]
    cov = np.clip((crop[..., 3] - 120) / 135, 0, 1)
    tile = np.array(render('A', 824, alpha=cov)).astype(np.float32)
    out = orig.copy()
    c = cov[..., None]
    out[100:924, 100:924, :3] = tile[..., :3] * c + crop[..., :3] * (1 - c)
    app = Image.fromarray(out.clip(0, 255).astype(np.uint8), 'RGBA')
    os.makedirs(f'{DST}/app/AppIcon.iconset', exist_ok=True)
    app.save(f'{DST}/app/icon-1024.png'); down(app, 512).save(f'{DST}/app/icon-512.png')
    for s in (16, 32, 128, 256, 512):
        down(app, s).save(f'{DST}/app/AppIcon.iconset/icon_{s}x{s}.png')
        down(app, s * 2).save(f'{DST}/app/AppIcon.iconset/icon_{s}x{s}@2x.png')
    app.save(f'{DST}/app/AppIcon.icns', sizes=[(16, 16), (32, 32), (64, 64), (128, 128), (256, 256), (512, 512), (1024, 1024)])
    print('written to', DST)

if __name__ == '__main__':
    main()
