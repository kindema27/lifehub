"""Builds the exercise illustrations (public/exercises/*.webp + src/anim/art.json).

Sources (CC BY-SA 4.0), cloned next to the project:
  everkinetic/data       -> ../ext/everkinetic  (dist/png/<id>-relaxation.png, <id>-tension.png)
  bryllim/workout-guide  -> ../ext/workout-guide (packages/workout-guide/assets/<slug>/frame-N.png)

Changes made to the drawings:
  - the positions of an exercise are aligned on each other (the still parts stay still);
  - every line is redrawn with the same thickness (skeleton + fixed stroke), in one ink colour;
  - in-between positions are generated with optical flow when the motion can be followed,
    so the figure moves instead of fading; otherwise the app crossfades the positions;
  - cropped, scaled to 300 px and placed side by side in one image.

Usage: python3 scripts/build_exercise_art.py ../ext [key ...]
Needs: pip install opencv-python-headless scikit-image pillow numpy
"""
import json, os, sys
import numpy as np
import cv2
from PIL import Image, ImageOps
from skimage.morphology import skeletonize, remove_small_objects

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', 'ext')
ONLY = set(sys.argv[2:])
OUT = os.path.join(ROOT, 'public', 'exercises')
WORK = 520        # working size (px)
SIZE = 300        # output frame size (px)
STROKE = 1.9      # line radius at working size
TWEENS = 5        # in-between frames per transition
INK = (44, 47, 74)
MAP = json.load(open(os.path.join(ROOT, 'scripts', 'exercise_art_map.json')))


def alpha_of(src, ref, frame):
    if src == 'ek':
        g = Image.open(os.path.join(EXT, 'everkinetic', 'dist', 'png', f'{ref}-{frame}.png')).convert('L')
        return np.asarray(ImageOps.invert(g), dtype=np.float32) / 255
    im = Image.open(os.path.join(EXT, 'workout-guide', 'packages', 'workout-guide', 'assets', ref, f'frame-{frame}.png')).convert('RGBA')
    a = np.asarray(im, dtype=np.float32) / 255
    return a[..., 3] * (0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2])


def norm(a):
    v = a[a > 0.05]
    p = np.percentile(v, 75) if v.size else 1
    return np.clip(a / max(p, 0.2), 0, 1)


def to_canvas(a, scale, size):
    """Scale an image and centre it on a square canvas."""
    h, w = a.shape
    r = cv2.resize(a, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    c = np.zeros((size, size), np.float32)
    oy, ox = (size - r.shape[0]) // 2, (size - r.shape[1]) // 2
    c[max(0, oy):oy + r.shape[0], max(0, ox):ox + r.shape[1]] = r[max(0, -oy):size - oy, max(0, -ox):size - ox]
    return c


def register(a, b):
    """Move b so that its still parts lie on a (translation from phase correlation, refined by ECC)."""
    A = cv2.GaussianBlur(a, (0, 0), 10)
    B = cv2.GaussianBlur(b, (0, 0), 10)
    (dx, dy), _ = cv2.phaseCorrelate(A.astype(np.float64), B.astype(np.float64))
    M0 = np.array([[1, 0, dx], [0, 1, dy]], np.float32)
    A = cv2.GaussianBlur(a, (0, 0), 4)
    B = cv2.GaussianBlur(b, (0, 0), 4)
    best = M0
    for mode in (cv2.MOTION_AFFINE, cv2.MOTION_TRANSLATION):
        try:
            _, M = cv2.findTransformECC(A, B, M0.copy(), mode, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 300, 1e-6), None, 5)
        except cv2.error:
            continue
        if mode == cv2.MOTION_AFFINE:
            sx, sy = np.hypot(M[0, 0], M[1, 0]), np.hypot(M[0, 1], M[1, 1])
            rot = np.degrees(np.arctan2(M[1, 0], M[0, 0]))
            if not (0.85 < sx < 1.18 and 0.85 < sy < 1.18 and abs(rot) < 5 and abs(sx - sy) < 0.06):
                continue
        best = M
        break
    return cv2.warpAffine(b, best, (b.shape[1], b.shape[0]), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP)


def flow(a, b):
    A = np.clip(cv2.GaussianBlur(a, (0, 0), 5) * 765, 0, 255).astype(np.uint8)
    B = np.clip(cv2.GaussianBlur(b, (0, 0), 5) * 765, 0, 255).astype(np.uint8)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    return dis.calc(A, B, None)


def warp(img, fl, t):
    h, w = img.shape
    gx, gy = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(img, gx - t * fl[..., 0], gy - t * fl[..., 1], cv2.INTER_LINEAR)


def chamfer(a, b):
    ma, mb = a > 0.42, b > 0.42
    if not ma.any() or not mb.any():
        return 99.0
    d = cv2.distanceTransform((~mb).astype(np.uint8), cv2.DIST_L2, 5)
    return float(d[ma].mean())


def stroke(a):
    """Same line thickness everywhere: skeleton of the drawing, redrawn with a fixed radius."""
    m = cv2.GaussianBlur(a, (0, 0), 1.0) > 0.38
    m = remove_small_objects(m, max_size=14) if 'max_size' in remove_small_objects.__code__.co_varnames else remove_small_objects(m, 14)
    sk = skeletonize(m)
    sk = remove_small_objects(sk, max_size=6, connectivity=2) if 'max_size' in remove_small_objects.__code__.co_varnames else remove_small_objects(sk, 6, connectivity=2)
    d = cv2.distanceTransform((~sk).astype(np.uint8), cv2.DIST_L2, 5)
    return np.clip(STROKE + 0.5 - d, 0, 1)


def tweens(a, b, n):
    fab, fba = flow(a, b), flow(b, a)
    # can the flow explain the motion? (a carried onto b should lie on b's lines)
    ok = chamfer(warp(a, -fba, 1.0), b) < 2.2 and chamfer(warp(b, -fab, 1.0), a) < 2.2
    if not ok:
        return []
    out = []
    for i in range(1, n + 1):
        t = i / (n + 1)
        # one whole drawing per frame (no double lines): a carried forward, then b carried back
        out.append(warp(a, fab, t) if t <= 0.5 else warp(b, fba, 1 - t))
    return out


def build(key, spec):
    parts = spec.split(':')
    src, ref = parts[0], parts[1]
    frames = ['relaxation', 'tension'] if src == 'ek' else (parts[2].split('-') if len(parts) > 2 else ['1', '2', '3'])
    raw = [norm(alpha_of(src, ref, f)) for f in frames]
    # common scale: the biggest drawing fits the working canvas with room to move
    big = max(max(a.shape) for a in raw)
    scale = WORK * 0.92 / big
    keys = [to_canvas(a, scale, WORK) for a in raw]
    for k in range(1, len(keys)):
        keys[k] = register(keys[k - 1], keys[k])
    seq, key_idx, smooth = [], [], []
    for k, a in enumerate(keys):
        key_idx.append(len(seq))
        seq.append(a)
        if k < len(keys) - 1:
            tw = tweens(a, keys[k + 1], TWEENS)
            smooth.append(bool(tw))
            seq += tw
    lines = [stroke(a) for a in seq]
    # crop to the union of all positions, square, with a margin
    union = np.max(np.stack(lines), 0) > 0.05
    ys, xs = np.where(union)
    cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2
    side = int(max(ys.max() - ys.min(), xs.max() - xs.min()) * 1.08) + 8
    x0, y0 = int(cx - side / 2), int(cy - side / 2)
    sheet = Image.new('RGBA', (SIZE * len(lines), SIZE), INK + (0,))
    for i, l in enumerate(lines):
        pad = np.zeros((side, side), np.float32)
        sx0, sy0 = max(0, x0), max(0, y0)
        sx1, sy1 = min(WORK, x0 + side), min(WORK, y0 + side)
        pad[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = l[sy0:sy1, sx0:sx1]
        small = cv2.resize(pad, (SIZE, SIZE), interpolation=cv2.INTER_AREA)
        alpha = Image.fromarray(np.clip(small * 255 * 1.15, 0, 255).astype(np.uint8))
        ink = Image.new('RGBA', (SIZE, SIZE), INK + (0,))
        ink.putalpha(alpha)
        sheet.paste(ink, (i * SIZE, 0))
    sheet.save(os.path.join(OUT, f'{key}.webp'), 'WEBP', quality=88, method=5)
    return {'n': len(lines), 'keys': key_idx, 'smooth': smooth, 'src': src, 'ref': ref}


def main():
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(ROOT, 'src', 'anim', 'art.json')
    out = json.load(open(path)) if ONLY and os.path.exists(path) else {}
    for key, spec in MAP.items():
        if ONLY and key not in ONLY:
            continue
        out[key] = build(key, spec)
        print(key, out[key]['n'], out[key]['smooth'], flush=True)
    with open(path, 'w') as f:
        json.dump(out, f, indent=0, sort_keys=True)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT) if f.endswith('.webp'))
    print(len(out), 'illustrations,', round(total / 1024), 'KB')


main()
