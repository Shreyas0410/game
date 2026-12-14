"""Packs rendered layers into one sheet per character: lit picture, flat colour, and drawing data (shape, line, light).

Stage 1 (Blender's Python, reads EXR):  sheet.py load <frames dir>
Stage 2 (Python with OpenCV):           sheet.py pack <frames dir> <out dir>
"""
import glob, json, os, sys
import numpy as np

mode, SRC = sys.argv[1], sys.argv[2]
if mode == 'load':
    import OpenImageIO as oiio
    for p in glob.glob(f'{SRC}/**/*.exr', recursive=True):
        q = p[:-4] + '.npz'
        if os.path.exists(q) and os.path.getmtime(q) > os.path.getmtime(p): continue
        i = oiio.ImageInput.open(p); s = i.spec(); a = np.asarray(i.read_image('float')).reshape(s.height, s.width, s.nchannels); i.close()
        np.savez(q, **{n.split('.', 1)[-1].replace('.', '_').replace(' ', ''): a[..., k].astype('float16' if 'Depth' not in n else 'float32') for k, n in enumerate(s.channelnames) if 'Noisy' not in n})
    raise SystemExit

import cv2
OUT = sys.argv[3]; ONLY = sys.argv[4:]
lum = lambda a: a @ np.array([.3, .59, .11], 'f4'); G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def film(x, ev): x = np.clip(x * ev, 0, None); return np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2)


def layers(p, ev=1.2, crease=.6, scene=False):
    D = np.load(p); g = lambda n, k='RGB': np.dstack([D[f'{n}_{c}'] for c in k]).astype('f4'); lit, alb, nor = g('Combined'), np.maximum(g('DiffCol'), g('GlossCol') * .75), g('Normal', 'XYZ'); a = D['Combined_A'].astype('f4'); Z = np.minimum(D['Depth_Z'], 60).astype('f4'); mat = D['IndexMA_X'].astype('f4')
    un = np.maximum(a, 1e-3)[..., None]; lit = np.where(a[..., None] > .02, lit / un, 0); k3 = np.ones((3, 3), 'u1'); solid = (a > .5).astype('u1'); inner = cv2.erode(solid, k3)
    jump = lambda x: cv2.morphologyEx(x, cv2.MORPH_GRADIENT, k3); sob = lambda n: sum(np.abs(cv2.Sobel(n[..., i], -1, 1, 0)) + np.abs(cv2.Sobel(n[..., i], -1, 0, 1)) for i in range(3))
    if scene: line = step(.75, 1.9, sob(G(nor, 1.4))) * .9
    else: line = np.maximum.reduce([step(1.7, 3.4, sob(G(nor, .8))) * crease, (jump(mat) > .5) * .75, (jump(Z) > .13) * 1.0]) * inner
    line = np.clip(G(line.astype('f4'), .5) * 1.25, 0, 1); L = np.log2(lum(lit) / (lum(alb) + .035) + .02); L = np.clip((G(L.astype('f4'), .8) + 4) / 8, 0, 1)
    out = [film(lit, ev), np.clip(alb, 0, 1) ** (1 / 2.2), np.dstack([a, line, L])]
    for i in (0, 1):  # bleed colour past the edge so scaling never shows a fringe
        c, m = out[i].copy(), (a > .6).astype('f4')
        for s in (1.5, 4, 10): w = G(m, s); f = np.dstack([G(c[..., j] * m, s) for j in range(3)]) / np.maximum(w, 1e-4)[..., None]; hole = (m < .5) & (w > 1e-3); c[hole] = f[hole]; m = np.maximum(m, (w > 1e-3).astype('f4'))
        out[i] = c
    return [np.clip(x, 0, 1).astype('f4') for x in out]


if __name__ == '__main__' and mode == 'pack':
    os.makedirs(OUT, exist_ok=True); index = {}
    for d in sorted(glob.glob(f'{SRC}/*/')):
        who = os.path.basename(os.path.normpath(d))
        if ONLY and who not in ONLY: continue
        fr = []
        for p in sorted(glob.glob(d + '*.npz')):
            act, i = os.path.basename(p)[:-4].rsplit('_', 1); A = layers(p); ys, xs = np.where(A[2][..., 0] > .04); h, w = A[0].shape[:2]; x0, x1, y0, y1 = max(0, xs.min() - 3), min(w, xs.max() + 4), max(0, ys.min() - 3), min(h, ys.max() + 4); fr.append((act, int(i), x0, y0, [a[y0:y1, x0:x1] for a in A]))
        fr.sort(key=lambda f: -f[4][0].shape[0]); W = 2048 if len(fr) > 8 else 1024; x = y = row = 0; rects = []
        for act, i, x0, y0, A in fr:
            h, w = A[0].shape[:2]
            if x + w + 2 > W: x = 0; y += row + 2; row = 0
            rects.append((x, y)); x += w + 2; row = max(row, h)
        H = y + row + 2; sheet = np.zeros((H * 3, W, 3), 'f4'); info = {'w': W, 'h': H, 'f': {}}
        for (act, i, x0, y0, A), (x, y) in zip(fr, rects):
            h, w = A[0].shape[:2]
            for k in range(3): sheet[k * H + y:k * H + y + h, x:x + w] = A[k]
            info['f'].setdefault(act, {})[i] = [x, y, w, h, int(x0), int(y0)]
        info['f'] = {a: [v[i] for i in sorted(v)] for a, v in info['f'].items()}; cv2.imwrite(f'{OUT}/{who}.webp', cv2.cvtColor((sheet * 255 + .5).astype('u1'), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 88]); index[who] = info; print(who, W, H * 3, os.path.getsize(f'{OUT}/{who}.webp') // 1024, 'KB', flush=True)
    p = f'{OUT}/cast.json'; old = json.load(open(p)) if os.path.exists(p) else {}; old.update(index); json.dump(old, open(p, 'w'), separators=(',', ':'))

if mode == 'field':  # sheet.py field <field dir> <out dir>
    os.makedirs(OUT, exist_ok=True)
    for n in ('near', 'far'):
        if not os.path.exists(f'{SRC}/{n}.npz'): continue
        A = layers(f'{SRC}/{n}.npz', ev=1.7, scene=True)
        if n == 'far': D = np.load(f'{SRC}/{n}.npz'); A[1] = A[0].copy(); A[2][..., 1] = 0; A[2][..., 2] = .5
        for k, t in enumerate(('lit', 'alb', 'data')): cv2.imwrite(f'{OUT}/{n}_{t}.webp', cv2.cvtColor((A[k] * 255 + .5).astype('u1'), cv2.COLOR_RGB2BGR), [cv2.IMWRITE_WEBP_QUALITY, 86])
        print(n, A[0].shape, flush=True)
