# Rysuje ikony Planownika (PNG) do wskazanego folderu. Używane przy publikacji (GitHub Actions).
import sys, os
from PIL import Image, ImageDraw

def icon(size, maskable, path):
    S = 2048
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    bg = (11, 31, 75, 255); white = (255, 255, 255, 255); acc = (224, 17, 95, 255)
    if maskable:
        d.rectangle([0, 0, S, S], fill=bg); m = 0.20
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=bg); m = 0.17
    o = S * m; w = S - 2 * o; lw = int(S * 0.045)
    X = lambda f: o + w * f
    def seg(a, b, col=white, width=lw):
        (x1, y1), (x2, y2) = a, b
        d.rectangle([min(x1, x2) - width / 2, min(y1, y2) - width / 2, max(x1, x2) + width / 2, max(y1, y2) + width / 2], fill=col)
    P = [(X(0), X(0)), (X(1), X(0)), (X(1), X(0.62)), (X(0.58), X(0.62)), (X(0.58), X(1)), (X(0), X(1))]
    for i in range(len(P)):
        seg(P[i], P[(i + 1) % len(P)])
    seg((X(0), X(0.45)), (X(0.30), X(0.45))); seg((X(0.42), X(0)), (X(0.42), X(0.25)))
    d.rectangle([X(0.62), X(0) - lw * 0.8, X(0.88), X(0) + lw * 0.8], fill=(106, 168, 255, 255))
    r = w * 0.24; hx, hy = X(0.58) - lw / 2 - r, X(1)
    d.rectangle([hx, hy - lw / 2 - 1, X(0.58) - lw / 2, hy + lw / 2 + 1], fill=bg)
    aw = int(lw * 0.7)
    d.arc([hx - r, hy - r, hx + r, hy + r], start=270, end=360, fill=acc, width=aw)
    seg((hx, hy), (hx, hy - r), acc, aw)
    im.resize((size, size), Image.LANCZOS).save(path)

out = sys.argv[1] if len(sys.argv) > 1 else 'icons'
os.makedirs(out, exist_ok=True)
icon(192, False, os.path.join(out, 'icon-192.png'))
icon(512, False, os.path.join(out, 'icon-512.png'))
icon(180, True, os.path.join(out, 'icon-180.png'))
icon(512, True, os.path.join(out, 'icon-maskable-512.png'))
