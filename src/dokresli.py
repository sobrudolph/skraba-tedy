# Dokreslí pastelkami všetko, čo na kresbách nie je: domy, dosky, kôš, trávu, písmo...
import cv2, numpy as np, os
from PIL import Image, ImageDraw, ImageFont
os.chdir(os.path.dirname(os.path.abspath(__file__))); K = 1.25 # bodov na jednotku
R = np.random.default_rng(7); CR = (.13, .13, .15); FONT = 'C:/Windows/Fonts/comicbd.ttf'
rgb = lambda h: tuple(int(h[i:i + 2], 16) / 255 for i in (4, 2, 0)) # BGR
def sum_(h, w, s, per=False):
    n = R.random((h, w)).astype(np.float32); n = np.tile(n, (3, 3))[h - 40:2 * h + 40, w - 40:2 * w + 40] if per else cv2.copyMakeBorder(n, 40, 40, 40, 40, cv2.BORDER_REFLECT)
    n = cv2.GaussianBlur(n, (0, 0), s)[40:-40, 40:-40]; return (n - n.mean()) / (n.std() + 1e-6)
class Papier:
    def __init__(s, w, h, per=False):
        s.w, s.h, s.per = int(w * K), int(h * K), per; s.c = np.ones((s.h, s.w, 3), np.float32) * (.985, .99, .995); s.a = np.zeros((s.h, s.w), np.float32); s.z = sum_(s.h, s.w, .75, per) * .75 + sum_(s.h, s.w, 1.8, per) * .5
    def vrstva(s, A, farba, tlak=.8): # zrno papiera: pastelka chytí len vyvýšeniny
        g = .5 + .5 * np.clip((s.z + tlak * 2.1 - .2) / 1.9, 0, 1); A = np.clip(A * g, 0, 1)[..., None]; s.c = s.c * (1 - A) + np.array(farba, np.float32) * A; return A[..., 0]
    def m(s, pts): m = np.zeros((s.h, s.w), np.uint8); cv2.fillPoly(m, [(np.array(pts) * K * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m.astype(np.float32) / 255
    def plocha(s, tvar, farba, uhol=60, hust=5.2, hrub=6, tlak=.75, sila=.8, pap=True, presah=1.5, vrstiev=2):
        M = s.m(tvar) if not isinstance(tvar, np.ndarray) or tvar.ndim == 2 and tvar.shape[1] == 2 else tvar
        if pap: s.a = np.maximum(s.a, M)
        C = cv2.GaussianBlur(cv2.dilate(M, np.ones((3, 3))), (0, 0), presah); D = np.hypot(s.w, s.h); N = 1 - np.zeros_like(M)
        for v in range(vrstiev):
            L = np.zeros((s.h, s.w), np.uint8); u = np.radians(uhol + v * 9); d = np.array([np.cos(u), -np.sin(u)]); n = np.array([d[1], -d[0]]); st = np.array([s.w, s.h]) / 2; q = -D / 2
            while q < D / 2:
                q += hust * K * (.55 + .9 * R.random()); a = -D / 2
                while a < D / 2:
                    le = D * (.12 + .3 * R.random()); b = a + le; t = np.linspace(a, b, 9); oh = (R.random() - .5) * 10 * np.sin(np.linspace(0, np.pi, 9)); P = st + np.outer(t, d) + np.outer(q + oh + (R.random() - .5) * 3, n); a = b - 6 + 10 * R.random()
                    for ox in ((-2 * s.w, -s.w, 0, s.w, 2 * s.w) if s.per else (0,)):
                        for oy in ((-2 * s.h, -s.h, 0, s.h, 2 * s.h) if s.per else (0,)):
                            if s.per and (P[:, 0].max() + ox < -20 or P[:, 0].min() + ox > s.w + 20 or P[:, 1].max() + oy < -20 or P[:, 1].min() + oy > s.h + 20): continue
                            cv2.polylines(L, [((P + (ox, oy)) * 16).astype(np.int32)], False, int(150 + 105 * R.random()), max(1, int(hrub * K * (.6 + .6 * R.random()))), cv2.LINE_AA, 4)
            N *= 1 - cv2.GaussianBlur(L, (0, 0), .7).astype(np.float32) / 255 * sila * (.8 if v else 1)
        s.vrstva((1 - N) * C, farba, tlak)
    def ciara(s, pts, farba=CR, w=4.2, roz=1.3, tahov=2, sila=.85, alfa=True, zavri=False):
        p = np.array(pts, float); p = np.vstack([p, p[:1]]) if zavri else p; seg = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; n = max(4, int(seg[-1] / 9)); t = np.linspace(0, seg[-1], n); q = np.c_[np.interp(t, seg, p[:, 0]), np.interp(t, seg, p[:, 1])]; N = np.ones((s.h, s.w), np.float32)
        for _ in range(tahov):
            w1 = np.convolve(R.normal(0, 1, n + 8), np.ones(5) / 5, 'same')[4:-4]; w2 = np.convolve(R.normal(0, 1, n + 8), np.ones(5) / 5, 'same')[4:-4]; Q = (q + np.c_[w1, w2] * roz * 1.8) * K; L = np.zeros((s.h, s.w), np.uint8)
            for i in range(n - 1): cv2.line(L, tuple((Q[i] * 16).astype(int)), tuple((Q[i + 1] * 16).astype(int)), int(190 + 65 * R.random()), max(1, int(round(w * K * (.62 + .25 * np.sin(i * .35 + _))))), cv2.LINE_AA, 4)
            N *= 1 - cv2.GaussianBlur(L, (0, 0), .6).astype(np.float32) / 255 * sila
        s.vrstva(1 - N, farba, .95)
        if alfa: s.a = np.maximum(s.a, np.clip(cv2.GaussianBlur((1 - N), (0, 0), 1.6) * 3.2, 0, 1))
    def uloz(s, meno, format='png', okraj=2):
        a = cv2.dilate(s.a, np.ones((okraj * 2 + 1,) * 2)) if okraj else s.a; o = np.dstack([s.c, np.clip(a, 0, 1)]) * 255; cv2.imencode('.png', o.clip(0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 1])[1].tofile(f'obr/{meno}.png'); print(meno, s.w, s.h)
def obl(cx, cy, rx, ry, a0=0, a1=360, n=40, sum=0): t = np.radians(np.linspace(a0, a1, n)); return np.c_[cx + rx * np.cos(t) * (1 + sum * np.sin(t * 5)), cy + ry * np.sin(t) * (1 + sum * np.cos(t * 4))]
def chumac(cx, cy, rx, ry, n, v): t = np.linspace(0, 2 * np.pi, n * 12, endpoint=False); k = 1 + v * np.abs(np.sin(t * n / 2)); return np.c_[cx + rx * np.cos(t) * k, cy + ry * np.sin(t) * k]
def dom(meno, stena, strecha, okenice):
    W, H = 470, 1190; p = Papier(W, H); y0 = 190; S = [(14, y0), (W - 14, y0 + 4), (W - 12, H - 3), (12, H - 3)]; p.plocha(S, rgb(stena), 72, 7, 8, .55, .62)
    for _ in range(26): # zopár tehál
        x, y = 30 + R.random() * 380, y0 + 40 + R.random() * 900; p.ciara([(x, y), (x + 34, y), (x + 34, y + 15), (x, y + 15)], rgb(okenice), 2, .8, 1, .5, False, True)
    p.ciara(S, zavri=True, w=5); T = [(2, y0 + 6), (110, 20), (W - 100, 14), (W - 2, y0 + 8)]; p.plocha(T, rgb(strecha), 25, 5, 7, .8)
    for i in range(1, 5): yy = 14 + i * 36; d = (1 - i / 5) * 100; p.ciara([(d + 8 + j * (W - 2 * d - 16) / 14, yy + 6 * abs(np.sin(j * 1.57))) for j in range(15)], w=2.4, roz=.8, tahov=1, sila=.6)
    p.ciara(T, zavri=True, w=5)
    for y in (300, 570): # okná, kde číha Škraba (výšky 640 a 370 nad zemou = spodok okna)
        y1 = H - (640 if y == 300 else 370); y2 = y1 - 235; O = [(44, y1), (44, y2 + 50), (72, y2 + 14), (155, y2), (238, y2 + 14), (268, y2 + 50), (268, y1)]; p.plocha(O, rgb('4a4358'), 50, 4.5, 6, .85, .8); p.ciara(O, zavri=True, w=5)
        for a, b in ((274, 330),): Q = [(a, y2 + 30), (b, y2 + 30), (b, y1), (a, y1)]; p.plocha(Q, rgb(okenice), 80, 4.6, 6); p.ciara(Q, zavri=True, w=4); [p.ciara([(a + 7, k), (b - 7, k + 2)], w=2.4, tahov=1) for k in range(int(y2) + 52, int(y1) - 8, 24)]
    O = [(356, H - 250), (356, H - 390), (436, H - 390), (436, H - 250)]; p.plocha(O, rgb('fbe58a'), 50, 4.5, 6, .85, .8); p.ciara(O, zavri=True, w=5); p.ciara([(396, H - 250), (396, H - 390)], w=4); p.ciara([(356, H - 320), (436, H - 320)], w=4); D = [(310, H - 4), (310, H - 200), (420, H - 200), (420, H - 4)]; p.plocha(D, rgb('b06a35'), 88, 5, 6); p.ciara(D, zavri=True, w=5); p.ciara(obl(402, H - 98, 5, 5), w=5, zavri=True); p.uloz(meno)
def pismo(txt, vel, farby, meno, obrys=9, medzera=0, skok=0):
    f = ImageFont.truetype(FONT, int(vel * K)); sir = [f.getlength(c) + medzera * K for c in txt]; w = int(sum(sir) + 50 * K); h = int(vel * 1.55 * K); p = Papier(w / K, h / K); x = 25 * K
    for i, c in enumerate(txt):
        if c != ' ':
            im = Image.new('L', (p.w, p.h)); ImageDraw.Draw(im).text((x, (skok * (i % 2) + .02 * vel) * K), c, 255, f); im = im.rotate((R.random() - .5) * (9 if skok else 3), center=(x + sir[i] / 2, h / 2)); M = np.array(im).astype(np.float32) / 255
            O = cv2.dilate(M, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(obrys * K) | 1,) * 2)); p.a = np.maximum(p.a, O); p.vrstva(O, CR, 1.0); p.c = p.c * (1 - M[..., None]) + M[..., None] * .99; p.plocha(M, rgb(farby[i % len(farby)]), 62, 4.4, 6, .85, .85, presah=.7)
        x += sir[i]
    p.uloz(meno)
if __name__ == '__main__':
    dom('dom1', '8cc7e8', 'cf5a45', '3f86b5'); dom('dom2', 'b5dc93', 'a8633c', '4f9a54')
    p = Papier(500, 70); D = [(6, 16), (494, 12), (494, 44), (6, 48)]; p.plocha(D, rgb('c98a4b'), 4, 4.6, 6, .8); [p.ciara([(20 + R.random() * 200, y), (260 + R.random() * 210, y + 2)], rgb('7a4a22'), 2, 1.5, 1, .7) for y in (22, 28, 35, 40)]; p.ciara(D, zavri=True, w=5); [p.ciara(obl(x, 30, 3, 3), w=4, zavri=True) for x in (22, 250, 478)]; p.uloz('doska')
    p = Papier(60, 300); D = [(16, 4), (42, 4), (44, 296), (14, 296)]; p.plocha(D, rgb('b07840'), 86, 4.6, 6, .8); p.ciara(D, zavri=True, w=4.5); p.uloz('stlp')
    # kôš: zadný okraj a predok zvlášť, aby Tedy sedel vnútri
    B = np.vstack([obl(90, 34, 80, 20, 180, 0, 24) * (1, 1), [(150, 112)], obl(90, 112, 58, 12, 0, 180, 14), [(32, 112)]]); E = obl(90, 34, 80, 20)
    p = Papier(180, 135); p.plocha(E, rgb('8a5a2b'), 10, 4, 5, .9); p.ciara(E, zavri=True, w=5); p.uloz('kosz')
    p = Papier(180, 135); F = np.vstack([obl(90, 34, 80, 20, 180, 0, 24), [(150, 112)], obl(90, 112, 58, 12, 0, 180, 14)]); F = np.vstack([np.c_[np.linspace(10, 170, 24), 34 + 20 * np.sin(np.linspace(0, np.pi, 24))], obl(90, 110, 60, 14, 0, 180, 14)]); p.plocha(F, rgb('e0a548'), 15, 4.6, 6, .8)
    for j in range(5): y = 50 + j * 14; hw = 77 - j * 4; p.ciara([(90 + hw * k / 9, y + 14 * (1 - (k / 9) ** 2) + (4 if (k + j) % 2 else -4)) for k in range(-9, 10)], rgb('8a5520'), 3, .6, 1, .8, False)
    p.ciara(F, zavri=True, w=5); p.ciara(np.c_[np.linspace(10, 170, 24), 38 + 20 * np.sin(np.linspace(0, np.pi, 24))], rgb('8a5520'), 6, 1, 2, .8); p.uloz('kosp')
    p = Papier(270, 170); C = np.vstack([chumac(135, 105, 112, 72, 13, .1)]); C[:, 1] = np.minimum(C[:, 1], 164); p.plocha(C, rgb('4fa04a'), 50, 4.8, 6, .75); [p.ciara(obl(50 + R.random() * 170, 60 + R.random() * 80, 14, 11, 20, 300, 14), rgb('2c6b33'), 3, 1, 1, .8, False) for _ in range(13)]
    for x, y, c in ((70, 80, 'e4483f'), (150, 60, 'f2c230'), (205, 100, 'e4483f'), (110, 125, 'f2c230')): p.plocha(chumac(x, y, 11, 11, 5, .3), rgb(c), 40, 3, 5, .95, .95, False); p.ciara(chumac(x, y, 11, 11, 5, .3), w=2.4, tahov=1, alfa=False, zavri=True)
    p.ciara(C, zavri=True, w=4.5); p.uloz('krik')
    p = Papier(290, 150); C = chumac(145, 80, 112, 48, 10, .16); p.a = np.maximum(p.a, p.m(C)); p.plocha(C - (0, -8), rgb('bfe0f2'), 20, 9, 7, .4, .6, False); p.ciara(C, zavri=True, w=4); p.uloz('oblak')
    p = Papier(300, 300); C = obl(150, 150, 78, 78, sum=.01); p.plocha(C, rgb('fbd21f'), 40, 4.6, 6, .85, .9); p.ciara(C, rgb('e08a1a'), 5, zavri=True)
    for i in range(14): t = i / 14 * 6.283; a, b = 92, 122 + 20 * (i % 2); p.ciara([(150 + a * np.cos(t), 150 + a * np.sin(t)), (150 + b * np.cos(t), 150 + b * np.sin(t))], rgb('f2a51e'), 8, 1.5)
    p.uloz('slnko')
    # opakovateľné dlaždice: papier, obloha, tráva, zem
    p = Papier(410, 410, True); p.c = np.repeat(np.clip(.972 + p.z * .008 + sum_(p.h, p.w, 9, True) * .004, 0, 1)[..., None], 3, 2) * (.965, .985, 1); p.a[:] = 1; p.uloz('papier', okraj=0)
    p = Papier(410, 410, True); p.plocha(np.ones((p.h, p.w), np.float32), rgb('8fd0f0'), 14, 9, 9, .45, .55, vrstiev=1); p.uloz('obloha', okraj=0)
    p = Papier(410, 410, True); p.plocha(np.ones((p.h, p.w), np.float32), rgb('86c95a'), 68, 6, 8, .6, .75); p.plocha(np.ones((p.h, p.w), np.float32), rgb('4f9a3c'), 80, 34, 5, .6, .6, vrstiev=1); p.uloz('trava', okraj=0)
    p = Papier(410, 56, True)
    for i in range(170): x = R.random() * 410; h = 14 + R.random() * 30; b = (R.random() - .5) * 16; c = rgb(['4f9a3c', '86c95a', '2f7a34'][i % 3]); [p.ciara([(x + o, 56), (x + o + b * .3, 56 - h * .6), (x + o + b, 56 - h)], c, 4, .4, 1, .9) for o in (-410, 0, 410) if -20 < x + o < 430]
    p.uloz('steblá'.replace('á', 'a'), okraj=0)
    # tlačidlo ako na starej hre: červený gombík so šípkou (šikmo hore vľavo)
    p = Papier(230, 230); p.plocha(obl(122, 122, 98, 98), rgb('55504f'), 30, 4.4, 6, .9, .9); C = obl(118, 116, 84, 84, sum=.006); p.c = p.c * (1 - p.m(C)[..., None]) + p.m(C)[..., None]; p.plocha(C, rgb('e2362f'), 50, 4.4, 7, .85, .9); p.ciara(C, zavri=True, w=5)
    S = [(84, 82), (134, 88), (118, 102), (152, 136), (138, 150), (104, 116), (90, 132)]; M = p.m(S); p.c = p.c * (1 - M[..., None]) + M[..., None]; p.ciara(S, zavri=True, w=4.5); p.uloz('gombik')
    p = Papier(110, 100); [p.ciara(q, rgb('e2231a'), 11, 2, 2, .95) for q in ([(16, 14), (94, 86)], [(94, 12), (14, 88)])]; p.uloz('krizik')
    for n, c in (('tlacA', 'e2453a'), ('tlacB', '3f8fd0')):
        p = Papier(330, 96); q = [(14, 24), (26, 10), (306, 8), (318, 22), (320, 74), (306, 88), (24, 88), (12, 76)]; p.plocha(q, rgb(c), 24, 4.4, 7, .85, .9); p.ciara(q, zavri=True, w=5); p.uloz(n)
    # hviezdičky pri páde
    p = Papier(90, 90); t = np.radians(np.arange(10) * 36 - 90); C = np.c_[45 + np.cos(t) * np.where(np.arange(10) % 2, 17, 38), 45 + np.sin(t) * np.where(np.arange(10) % 2, 17, 38)]; p.plocha(C, rgb('fbd21f'), 40, 4, 6, .9, .9); p.ciara(C, zavri=True, w=4); p.uloz('hviezda')
    for d in '0123456789': pismo(d, 110, ['e2362f'], 'c' + d, 9)
    pismo('Škraba', 190, ['f5d31c', 'f5d31c', 'e8862a'], 'logo1', 12, 6, 8); pismo('& Tedy', 190, ['4aa3d8', '4aa3d8', 'b5563a', 'b5563a', 'b5563a', 'b5563a'], 'logo2', 12, 6, 8)
    bg = np.full((1500, 2000, 3), (215, 225, 230), np.uint8); x = y = 10; rad = 0
    for n in 'dom1 dom2 doska stlp kosz kosp krik oblak slnko gombik krizik hviezda c0 c5 c8 logo1 logo2 obloha trava stebla'.split():
        o = cv2.imdecode(np.fromfile(f'obr/{n}.png', np.uint8), -1); o = cv2.resize(o, None, fx=.62, fy=.62, interpolation=cv2.INTER_AREA); h, w = o.shape[:2]
        if x + w > 1990: x = 10; y += rad + 10; rad = 0
        z = bg[y:y + h, x:x + w]; hh = z.shape[0]; a = o[:hh, :, 3:] / 255; z[:] = z * (1 - a) + o[:hh, :, :3] * a; x += w + 10; rad = max(rad, h)
    cv2.imencode('.png', bg)[1].tofile('obr/_nahlad2.png')
