"""Erzeugt das Wappen der App (logo.png): 3D-Prägung (Licht von oben links) und leicht nach rechts geneigt.
Quelle: transparente 6000-px-PNG aus dem Logopaket des Vereins (nicht im Repo, liegt beim Nutzer).
Aufruf: python3 -I docs/wappen/wappen-3d.py <PBC_Gelnhausen_transparent_6000px.png> <ziel.png>
Den Schatten macht die Seite selbst per CSS (filter: drop-shadow …)."""
import sys, math
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
N = 1536
im = Image.open(src).convert('RGBA'); im = im.crop(im.getbbox())
w, h = im.size; s = max(w, h)
sq = Image.new('RGBA', (s, s), (0, 0, 0, 0)); sq.paste(im, ((s - w) // 2, (s - h) // 2), im)
sq = sq.resize((N, N), Image.LANCZOS)

# 1) Prägung: Kanten oben links heller, unten rechts dunkler, leichter Verlauf von oben nach unten
a = np.asarray(sq).astype(float) / 255; rgb, al = a[..., :3], a[..., 3]
def blur(x, r): return np.asarray(Image.fromarray((np.clip(x, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float) / 255
sh = lambda x, d: np.roll(np.roll(x, d, 0), d, 1)
L = blur((0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2]) * al, 3)
A = blur(al, 5)
hi = np.clip(L - sh(L, 6), 0, 1) + np.clip(A - sh(A, 10), 0, 1)
lo = np.clip(sh(L, 6) - L, 0, 1) + np.clip(sh(A, 10) - A, 0, 1)
o = rgb + 0.72 * hi[..., None] * (1 - rgb) - 0.78 * lo[..., None] * rgb
o = o * (0.9 + 0.18 * np.linspace(1, 0, N)[:, None, None])
img = Image.fromarray((np.dstack([np.clip(o, 0, 1), al]) * 255).astype('uint8'), 'RGBA')

# 2) Neigung nach rechts (Perspektive um die senkrechte Achse, 20°): rechte Seite geht nach hinten
def coeffs(pa, pb):
    m = []
    for p1, p2 in zip(pa, pb):
        m.append([p1[0], p1[1], 1, 0, 0, 0, -p2[0] * p1[0], -p2[0] * p1[1]])
        m.append([0, 0, 0, p1[0], p1[1], 1, -p2[1] * p1[0], -p2[1] * p1[1]])
    return np.linalg.solve(np.array(m, float), np.array(pb, float).reshape(8)).tolist()
t = math.radians(20); D = 1.4 * N; x = N / 2 * math.cos(t); z = N / 2 * math.sin(t)
sl, sr = D / (D - z), D / (D + z); k = 1 / sl; c = N / 2
dst = [(c - x * sl * k, c - c * sl * k), (c + x * sr * k, c - c * sr * k), (c + x * sr * k, c + c * sr * k), (c - x * sl * k, c + c * sl * k)]
img = img.transform((N, N), Image.PERSPECTIVE, coeffs(dst, [(0, 0), (N, 0), (N, N), (0, N)]), Image.BICUBIC)

# 3) wieder auf volle Größe zuschneiden, quadratisch, 768 px
img = img.crop(img.getbbox()); w, h = img.size; s = max(w, h)
sq = Image.new('RGBA', (s, s), (0, 0, 0, 0)); sq.paste(img, ((s - w) // 2, (s - h) // 2), img)
sq.resize((768, 768), Image.LANCZOS).save(out, optimize=True)
