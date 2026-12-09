"""Builds the exercise illustrations (public/exercises/*.webp + src/anim/art.json).

Sources (CC BY-SA 4.0), cloned next to the project:
  everkinetic/data  -> ../ext/everkinetic  (dist/png/<id>-relaxation.png, <id>-tension.png)
  bryllim/workout-guide -> ../ext/workout-guide (packages/workout-guide/assets/<slug>/frame-N.png)
Changes: recoloured to one ink colour, cropped to the drawing, scaled, frames put side by side.
Usage: python3 scripts/build_exercise_art.py ../ext
"""
import json, os, sys
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'ext')
OUT = os.path.join(ROOT, 'public', 'exercises')
SIZE = 300
INK = (44, 47, 74)

# key -> "ek:<id>" or "wg:<slug>[:frames]" (frames: order of the frames to show, e.g. 3-1-2)
MAP = json.load(open(os.path.join(ROOT, 'scripts', 'exercise_art_map.json')))


def alpha_of(src, ref, frame):
    if src == 'ek':
        g = Image.open(os.path.join(EXT, 'everkinetic', 'dist', 'png', f'{ref}-{frame}.png')).convert('L')
        return ImageOps.invert(g)  # black lines on white -> lines opaque
    im = Image.open(os.path.join(EXT, 'workout-guide', 'packages', 'workout-guide', 'assets', ref, f'frame-{frame}.png')).convert('RGBA')
    lum = im.convert('L')
    a = im.split()[3]
    return Image.composite(lum, Image.new('L', im.size, 0), a)  # white lines on transparent


def normalize(a):
    """Same line strength for every frame (some frames are drawn fainter)."""
    hist = a.histogram()
    total = sum(hist[16:])
    if not total:
        return a
    acc, p = 0, 255
    for v in range(255, 15, -1):
        acc += hist[v]
        if acc >= total * 0.25:
            p = v
            break
    k = 235 / max(p, 40)
    return a.point(lambda v: 0 if v < 14 else min(255, int(v * k)))


def build(key, spec):
    parts = spec.split(':')
    src, ref = parts[0], parts[1]
    if src == 'ek':
        frames = ['relaxation', 'tension']
    else:
        order = parts[2].split('-') if len(parts) > 2 else ['1', '2', '3']
        frames = order
    alphas = [normalize(alpha_of(src, ref, f)) for f in frames]
    w = max(a.size[0] for a in alphas)
    h = max(a.size[1] for a in alphas)
    alphas = [a if a.size == (w, h) else a.crop((0, 0, w, h)) for a in alphas]
    # union of the drawings, so every frame keeps the same framing
    box = None
    for a in alphas:
        b = a.point(lambda v: 255 if v > 30 else 0).getbbox()
        if b:
            box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    pad = int(max(box[2] - box[0], box[3] - box[1]) * 0.05)
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad))
    bw, bh = box[2] - box[0], box[3] - box[1]
    side = max(bw, bh)
    sheet = Image.new('RGBA', (SIZE * len(alphas), SIZE), (0, 0, 0, 0))
    for i, a in enumerate(alphas):
        sq = Image.new('L', (side, side), 0)
        sq.paste(a.crop(box), ((side - bw) // 2, (side - bh) // 2))
        sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
        ink = Image.new('RGBA', (SIZE, SIZE), INK + (0,))
        ink.putalpha(sq)
        sheet.paste(ink, (i * SIZE, 0))
    sheet.save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=86, method=6)
    return {'n': len(alphas), 'src': src, 'ref': ref}


def main():
    os.makedirs(OUT, exist_ok=True)
    out = {}
    for key, spec in MAP.items():
        out[key] = build(key, spec)
    with open(os.path.join(ROOT, 'src', 'anim', 'art.json'), 'w') as f:
        json.dump(out, f, indent=0, sort_keys=True)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(len(out), 'illustrations,', round(total / 1024), 'KB')


main()
