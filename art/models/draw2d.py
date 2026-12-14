"""Redraws a rendered frame as true 2D art from its layers: flat colour, light, surface direction, outline shapes.

usage: draw2d.py passes.npz outdir [style ...]
"""
import sys
import cv2
import numpy as np

P, OUT, WANT = sys.argv[1], sys.argv[2], sys.argv[3:]
D = np.load(P); rgb = lambda n, k='RGB': np.dstack([D[f'{n}_{c}'] for c in k]).astype('f4')
beauty = rgb('Combined'); alb = np.maximum(rgb('DiffCol'), rgb('GlossCol') * .75); nor = rgb('Normal', 'XYZ'); Z = D[[k for k in D if k.startswith(('Depth', 'Z'))][0]].astype('f4'); mat = D['IndexMA_X']; obj = D['IndexOB_X']; emit = rgb('Emit')
H, W = Z.shape; cast = (obj > .5).astype('f4'); Z = np.minimum(Z, 60)
lum = lambda a: a @ np.array([.3, .59, .11], 'f4')
G = lambda a, s: cv2.GaussianBlur(a, (0, 0), s) if s > 0 else a
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
sat = lambda a, k: np.clip(lum(a)[..., None] + (a - lum(a)[..., None]) * k, 0, None)
mixc = lambda a, b, t: a * (1 - t[..., None]) + b * t[..., None]
C3 = lambda *c: np.array(c, 'f4') / 255
rng = np.random.default_rng(3)


def film(x, ev=1.0):
    x = np.clip(x * ev, 0, None); y = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14); return np.clip(y, 0, 1) ** (1 / 2.2)


mistK = step(17, 40, Z)[..., None] * .6; haze = np.array([.018, .036, .048], 'f4')
scene = beauty * (1 - mistK * (Z < 45)[..., None]) + haze * mistK * (Z < 45)[..., None]
full = film(scene, 1.7)
noise = lambda s, k=1: cv2.resize(rng.random((int(H / s) + 2, int(W / s) + 2)).astype('f4'), (W, H), interpolation=cv2.INTER_CUBIC) * k
paper = (.5 * noise(1.6) + .3 * noise(5) + .2 * noise(40))


def kuwahara(a, r, q=8, n=8):
    """Generalised Kuwahara filter: each pixel takes the calmest neighbouring patch, which is what a brush does."""
    y, x = np.mgrid[-r:r + 1, -r:r + 1].astype('f4'); d = np.hypot(x, y); ang = np.arctan2(y, x); num = 0; den = 0; g = np.exp(-d ** 2 / (2 * (r * .55) ** 2)) * (d <= r)
    for k in range(n):
        da = np.angle(np.exp(1j * (ang - 2 * np.pi * k / n))); w = g * np.clip(1.35 - np.abs(da) / (np.pi / n) * .9, 0, 1); w[r, r] = g[r, r]; w = (w / w.sum()).astype('f4'); m = cv2.filter2D(a, -1, w); v = cv2.filter2D(a * a, -1, w) - m * m; s = np.sqrt(np.clip(v, 0, None)).sum(2); al = 1 / (1 + (s * 24) ** q); num = num + m * al[..., None]; den = den + al
    return num / den[..., None]


def lines(outer=2.6, inner=1.3, crease=.55, stones=.8):
    """Pen work: heavy contour round each figure, lighter marks where materials and folds change."""
    def jump(a, r): k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2); return cv2.morphologyEx(a, cv2.MORPH_GRADIENT, k)
    o = (jump(obj.astype('f4'), max(1, round(outer))) > .5).astype('f4'); zc = np.where(cast > 0, Z, 0); oz = ((jump(zc, 1) > .16) & (cast > 0)).astype('f4')
    m = ((jump(mat.astype('f4'), 1) > .5) & (cast > 0)).astype('f4'); n = G(nor, 1.0); e = sum(np.abs(cv2.Sobel(n[..., i], -1, 1, 0)) + np.abs(cv2.Sobel(n[..., i], -1, 0, 1)) for i in range(3)); c = step(1.5, 3.1, e) * cast * crease
    nb = G(nor, 1.6); eb = sum(np.abs(cv2.Sobel(nb[..., i], -1, 1, 0)) + np.abs(cv2.Sobel(nb[..., i], -1, 0, 1)) for i in range(3)); s = step(.75, 1.9, eb) * (1 - cast) * (Z < 22) * (np.mgrid[0:H, 0:W][0] < H * .80) * stones
    k = np.maximum.reduce([G(o, .8), G(oz, .7) * .9, G(m, .55 * inner) * .9, G(c, .6), G(s.astype('f4'), .9)]); return np.clip(k * 1.25, 0, 1)


def bloom(a, k=.5):
    hot = np.clip(scene - .9, 0, 4); return np.clip(a + (G(hot, 7) * .30 + G(hot, 32) * .42 + G(hot, 80) * .30) * k * np.array([1, .72, .45], 'f4'), 0, 1)


def vignette(a, k=.5): y, x = np.mgrid[0:H, 0:W].astype('f4'); d = ((x / W - .5) ** 2 + (y / H - .5) ** 2); return a * (1 - k * d * 1.8)[..., None]


# light alone, without surface colour: what a 2D artist decides before shading
L = lum(scene) / (lum(alb) + .035); Ls = G(np.log2(L + .02), 1.4); flat = cv2.bilateralFilter(np.clip(alb, 0, 1) ** (1 / 2.2), 9, .10, 7); tintL = G(scene / (alb + .06), 14); tintL = tintL / (lum(tintL)[..., None] + 1e-3); glow = step(.6, 2.2, lum(emit))
moon = ((Z >= 44) & (lum(beauty) > .12)).astype('f4')


def s_inkcomic():
    t = np.full((H, W), .11, 'f4'); Lq = Ls + np.where(np.mgrid[0:H, 0:W][1] > W * .575, 1.15, .35) * cast; t = t + .34 * step(-1.5, -1.3, Lq) + .38 * step(-.05, .15, Lq) + .42 * step(1.6, 1.85, Lq); base = sat(flat, 1.15) * .95 + .05; a = base * t[..., None] * (.35 + .65 * np.clip(tintL, .3, 1.9)) * 2.0; a = a + (t < .2)[..., None] * C3(10, 16, 26) * .9
    sky = kuwahara(full, 5); a = mixc(a, sky * np.array([.75, .85, .95], 'f4'), (Z > 24).astype('f4')); a = mixc(a, a * .72, step(17.5, 26, Z) * (1 - cast)); a = mixc(a, np.full_like(a, 1) * C3(255, 232, 170), glow)
    return vignette(bloom(mixc(a, np.zeros_like(a) + C3(7, 6, 9), lines(3.6, 1.6, .9, .9)), .55), .9)


def s_cel():
    t = .46 + .32 * step(-.95, -.65, Ls) + .34 * step(1.05, 1.35, Ls); hi = step(2.6, 2.9, Ls) * cast * .35; a = sat(flat, 1.45) ** .92 * t[..., None] * (.45 + .55 * np.clip(tintL, .35, 1.8)) * 1.45 + hi[..., None] * C3(255, 226, 180)
    bg = kuwahara(sat(full, 1.25), 7) * 1.05; a = mixc(bg, a, G(cast, .6)); k = lines(2.2, 1.0, .5, .18); lc = np.clip(G(a, 2) * .20, 0, 1); a = mixc(a, lc, k); rim = np.clip(cv2.warpAffine(cast, np.float32([[1, 0, 2], [0, 1, 2]]), (W, H)), 0, 1); r = np.clip(cast - rim, 0, 1) * .30; a = a + r[..., None] * np.where((np.mgrid[0:H, 0:W][1] < W * .58)[..., None], C3(255, 190, 120), C3(140, 190, 235)); a = mixc(a, np.ones_like(a) * C3(255, 240, 200), glow)
    return vignette(bloom(a, .75), .55)


def s_oil():
    a = sat(full, 1.22); bg = kuwahara(kuwahara(a, 9), 5); fg = kuwahara(a, 4); a = mixc(bg, fg, G(cast, 1.2)); g = lum(a); e = cv2.Sobel(G(noise(2.2), 1.2), -1, 1, 0) * .9 + cv2.Sobel(G(g, 1), -1, 1, 1) * 2; a = a * (1 + np.clip(e, -.5, .5) * .20)[..., None]; a = np.clip(a * 1.06, 0, 1); return vignette(bloom(a, .55), .7)


def s_storybook():
    a = sat(full, 1.05); bg = kuwahara(a, 8); fg = kuwahara(a, 4); a = mixc(bg, fg, G(cast, 1)); a = np.clip(a * 1.15 + .028, 0, 1); a = mixc(a, a * .16 + C3(16, 10, 8) * .5, lines(2.6, 1.0, .65, .55) * .88); a = a * (.80 + .36 * paper)[..., None]; a = a * np.array([1.06, 1.0, .90], 'f4') + np.array([.012, .010, .020], 'f4'); return vignette(bloom(np.clip(a, 0, 1), .4), .8)


def poster():
    a = cv2.pyrMeanShiftFiltering((np.clip(sat(full, 1.35) * 1.12, 0, 1) * 255).astype('u1'), 16, 26); a = cv2.medianBlur(a, 5); lab = cv2.cvtColor(a, cv2.COLOR_RGB2LAB).reshape(-1, 3).astype('f4'); sub = lab[rng.choice(len(lab), 60000, replace=False)]; fg = lab[cast.reshape(-1) > 0]; sub = np.vstack([sub, fg[rng.choice(len(fg), 40000)]])
    _, _, cen = cv2.kmeans(sub, 26, None, (3, 30, .5), 3, cv2.KMEANS_PP_CENTERS); idx = np.zeros(len(lab), 'i4')
    for i in range(0, len(lab), 200000): idx[i:i + 200000] = ((lab[i:i + 200000, None] - cen[None]) ** 2).sum(2).argmin(1)
    q = cv2.cvtColor(cen[idx].reshape(H, W, 3).clip(0, 255).astype('u1'), cv2.COLOR_LAB2RGB); q = cv2.medianBlur(q, 5).astype('f4') / 255; q = q * (.94 + .12 * paper)[..., None]; return vignette(bloom(q, .5), .5)


def s_pixel():
    w, h = 480, 270; a = cv2.resize(np.clip(sat(full, 1.35) * 1.15, 0, 1), (w, h), interpolation=cv2.INTER_AREA); o = cv2.resize(obj.astype('f4'), (w, h), interpolation=cv2.INTER_NEAREST); fgm = o > 0; dark = cv2.resize(a, None, fx=1, fy=1); ring = (cv2.dilate(o, np.ones((3, 3))) > 0) & ~fgm; a[ring] *= .22; a = np.clip(a + (a - G(a, 1.1)) * .75, 0, 1)
    by = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], 'f4') / 16 - .5; d = np.tile(by, (h // 4 + 1, w // 4 + 1))[:h, :w]; lab = cv2.cvtColor((a * 255).astype('u1'), cv2.COLOR_RGB2LAB).astype('f4'); lab[..., 0] += d * 7; f = lab.reshape(-1, 3); sub = np.vstack([f, np.repeat(f[fgm.reshape(-1)], 3, 0)]); _, _, cen = cv2.kmeans(sub, 40, None, (3, 30, .5), 3, cv2.KMEANS_PP_CENTERS); i = np.concatenate([((f[j:j + 50000, None] - cen[None]) ** 2).sum(2).argmin(1) for j in range(0, len(f), 50000)])
    q = cv2.cvtColor(cen[i].reshape(h, w, 3).clip(0, 255).astype('u1'), cv2.COLOR_LAB2RGB); return cv2.resize(q, (W, H), interpolation=cv2.INTER_NEAREST).astype('f4') / 255


def s_etching():
    """Hand-tinted engraving: ink hatching that follows the light, with colour washed over it."""
    y, x = np.mgrid[0:H, 0:W].astype('f4'); t = np.clip(lum(full) * 1.5 + .05, 0, 1); wob = G(noise(60), 3) * 14; h1 = np.abs(((x * .72 + y * .72 + wob) / 5.2) % 1 - .5) * 2; h2 = np.abs(((x * .80 - y * .60 + wob) / 5.6) % 1 - .5) * 2; ink = np.maximum(step(t * 1.45, t * 1.45 + .35, h1), step(t * 2.6, t * 2.6 + .35, h2) * (t < .42)); wash = kuwahara(sat(full, 1.5), 6) ** .62; a = wash * C3(236, 220, 188) * 1.10; a = mixc(a, a * .10, ink * .78); a = mixc(a, np.zeros_like(a) + C3(14, 11, 12), lines(3.0, 1.3, .8, .7)); return vignette(bloom(np.clip(a * (.86 + .24 * paper)[..., None], 0, 1), .35), .8)


ALL = {k[2:]: f for k, f in list(globals().items()) if k.startswith('s_')}
for name in (WANT or ALL):
    img = np.clip(ALL[name](), 0, 1); cv2.imwrite(f'{OUT}/{name}.png', cv2.cvtColor((img * 255).astype('u1'), cv2.COLOR_RGB2BGR)); print('drew', name, flush=True)
