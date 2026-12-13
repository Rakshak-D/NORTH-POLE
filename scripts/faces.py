"""Build public/cast.webp and public/desk.webp from the original painted art.

Adds two poses to each painted character, eyes closed and mouth moving, by
repainting small areas of the same artwork. Needs Pillow and numpy:
    python scripts/faces.py cast.png desk.png
The two source PNGs live in Git history at the m3-recovery tag.
"""
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

cast = Image.open(sys.argv[1]).convert("RGBA")
K = 4  # supersample hand-drawn strokes

# box: the strip each character occupies. eyes: centre, half size, tilt.
people = {
    "Bramble": dict(box=(0, 538), eyes=[(237, 460, 33, 19, 8), (372, 439, 31, 20, -18)], glasses=True),
    "Merry": dict(box=(540, 1070), eyes=[(756, 458, 33, 25, 6), (890, 434, 32, 25, -14)]),
    "Pip": dict(box=(1073, 1607), eyes=[(1287, 435, 33, 18, -6), (1412, 402, 32, 19, -14)]),
    "Santa": dict(box=(1608, 2172), eyes=[(1823, 355, 28, 17, 10), (1951, 379, 28, 16, 12)]),
}


def oval(size, c, rx, ry, tilt, blur):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).ellipse([c[0] - rx, c[1] - ry, c[0] + rx, c[1] + ry], fill=255)
    return m.rotate(-tilt, center=c, resample=Image.BICUBIC).filter(ImageFilter.GaussianBlur(blur))


def stroke(img, points, width, color):
    big = Image.new("RGBA", (img.width * K, img.height * K) if img.width < 700 else img.size, (0, 0, 0, 0))
    k = big.width // img.width
    d = ImageDraw.Draw(big)
    n = len(points)
    for i, (x, y) in enumerate(points):
        r = width * k * (0.45 + 0.55 * np.sin(np.pi * i / (n - 1))) / 2
        d.ellipse([x * k - r, y * k - r, x * k + r, y * k + r], fill=color)
    img.alpha_composite(big.resize(img.size, Image.LANCZOS))


def curve(a, b, c, n=160):
    t = np.linspace(0, 1, n)[:, None]
    a, b, c = map(np.array, (a, b, c))
    return [tuple(p) for p in (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t**2 * c]


def blink(img, eyes, glasses=False):
    src = np.asarray(img.convert("RGB")).astype(float)
    out = img.copy()
    for cx, cy, rx, ry, tilt in eyes:
        # Skin from the lid just above the eye, keeping the painted grain.
        a = np.deg2rad(tilt)
        up = (cx + np.sin(a) * (ry + 9), cy - np.cos(a) * (ry + 9))
        x, y = int(up[0]), int(up[1])
        tone = np.median(src[y - 3 : y + 4, x - 12 : x + 13].reshape(-1, 3), axis=0)
        below = (int(cx - np.sin(a) * (ry + 12)), int(cy + np.cos(a) * (ry + 12)))
        low = np.median(src[below[1] - 3 : below[1] + 4, below[0] - 10 : below[0] + 11].reshape(-1, 3), axis=0)
        tone = np.maximum(tone, low * 0.9)
        rng = np.random.default_rng(int(cx))
        h, w = src.shape[:2]
        yy = np.clip((np.arange(h) - (cy - ry)) / (2 * ry), 0, 1)[:, None, None]
        paint = tone * (1 - yy) + low * yy + rng.normal(0, 5, (h, w, 1))
        lid = Image.fromarray(np.clip(paint, 0, 255).astype("uint8")).convert("RGBA")
        mask = oval(img.size, (cx, cy), rx + 5, ry + 5, tilt, 2.2)
        alpha = out.getchannel("A")
        out = Image.composite(lid, out, mask)
        out.putalpha(alpha)
        dx, dy = np.cos(a) * rx, np.sin(a) * rx
        sag = (cx - np.sin(a) * ry * 1.25, cy + np.cos(a) * ry * 1.25)
        stroke(out, curve((cx - dx, cy - dy + 2), sag, (cx + dx, cy + dy + 2)), 5.5, (52, 32, 26, 255))
    if glasses:
        r, g, b = src[..., 0], src[..., 1], src[..., 2]
        gold = (b < 95) & (r > 105) & (r - b > 62)
        band = np.zeros(gold.shape, bool)
        band[445:540, 170:440] = True
        m = Image.fromarray(((gold & band) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7))
        alpha = out.getchannel("A")
        out = Image.composite(img, out, m)
        out.putalpha(alpha)
    return out


def jaw(img, centre, rx, lip, low, chin, shift):
    """Slide the lower lip by `shift`, easing to nothing at the lip line and chin."""
    a = np.asarray(img).astype(float)
    h, w = a.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(float)
    lift = np.interp(ys, [lip, low, chin], [0, 1, 0], left=0, right=0)
    lift = lift * lift * (3 - 2 * lift)
    side = np.clip(1 - ((xs - centre) / rx) ** 2, 0, 1) ** 0.7
    sy = np.clip(ys - shift * lift * side, 0, h - 1.001)
    y0 = sy.astype(int)
    f = (sy - y0)[..., None]
    x0 = xs.astype(int)
    return Image.fromarray((a[y0, x0] * (1 - f) + a[y0 + 1, x0] * f).astype("uint8"), "RGBA")


def open_mouth(img, left, dip, right, depth, lip):
    """Give a closed smile a small speaking mouth below its existing lip line."""
    top, low = curve(left, dip, right), curve(left, (dip[0], dip[1] + depth), right)
    size = (img.width * 2, img.height * 2)
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in top + low[::-1]], fill=255)
    m = m.resize(img.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    alpha = img.getchannel("A")
    out = Image.composite(Image.new("RGBA", img.size, (92, 24, 26, 255)), img, m)
    tongue = oval(img.size, (dip[0] + 2, dip[1] + depth * 0.46), 20, 8, -8, 2)
    tongue = Image.fromarray(np.minimum(np.asarray(tongue), np.asarray(m)))
    out = Image.composite(Image.new("RGBA", img.size, (186, 74, 70, 255)), out, tongue)
    out.putalpha(alpha)
    stroke(out, low, 6.5, lip)
    stroke(out, top, 2.6, (84, 34, 28, 255))
    return out


def talk(name, img):
    if name == "Bramble":
        return open_mouth(img, (270, 541), (316, 553), (364, 526), 46, (196, 112, 88, 255))
    if name == "Merry":
        return open_mouth(img, (782, 529), (838, 546), (886, 511), 54, (184, 84, 70, 255))
    if name == "Pip":
        return jaw(img, 1366, 92, 462, 532, 590, -19)
    return jaw(img, 1872, 62, 462, 500, 545, -14)


CELL = (400, 420)
sheet = Image.new("RGBA", (CELL[0] * 4, CELL[1] * 3))
for col, (name, p) in enumerate(people.items()):
    strip = np.asarray(cast).copy()
    strip[:, : p["box"][0]] = 0
    strip[:, p["box"][1] :] = 0
    # Drop the faint halo and stray specks left by the original cut-out.
    solid = Image.fromarray(((strip[..., 3] > 110) * 255).astype("uint8"))
    body = solid.filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1))
    strip[..., 3] = np.minimum(strip[..., 3], np.asarray(body))
    whole = Image.fromarray(strip)
    mid = sum(p["box"]) // 2
    for row, frame in enumerate([whole, blink(whole, p["eyes"], p.get("glasses")), talk(name, whole)]):
        cell = frame.crop((mid - 283, 50, mid + 283, 644)).resize(CELL, Image.LANCZOS)
        sheet.alpha_composite(cell, (col * CELL[0], row * CELL[1]))
sheet.save("public/cast.webp", quality=88, alpha_quality=92, method=6)
Image.open(sys.argv[2]).convert("RGB").save("public/desk.webp", quality=84, method=6)
