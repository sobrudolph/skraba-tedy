# Vystrihne postavy z naskenovaných kresieb (../kresby) do priečinka obr
import cv2, numpy as np, os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
def nacitaj(n):
    im = cv2.imdecode(np.fromfile(f'../kresby/{n}.jpg', np.uint8), 1).astype(np.float32); h, w = im.shape[:2]
    biele = im.min(2) > 250                                     # vymazané miesta fotky
    s = cv2.GaussianBlur(im, (0, 0), 2); sat = s.max(2) - s.min(2); jas = s.mean(2)
    papier = ((sat < 22) & (jas > np.percentile(jas[~biele], 55) - 14) & ~biele).astype(np.float32); papier = cv2.erode(papier, np.ones((9, 9)))
    m = cv2.resize(papier, (w // 8, h // 8), interpolation=cv2.INTER_AREA); c = cv2.resize(im * papier[..., None], (w // 8, h // 8), interpolation=cv2.INTER_AREA)
    bg = cv2.GaussianBlur(c, (0, 0), 14) + 1e-3 * cv2.GaussianBlur(c, (0, 0), 60); bw = cv2.GaussianBlur(m, (0, 0), 14) + 1e-3 * cv2.GaussianBlur(m, (0, 0), 60)
    bg = cv2.resize(bg / (bw[..., None] + 1e-6), (w, h)); r = np.clip(im / np.maximum(bg, 60), 0, 1.06) / 1.0
    r[biele] = 1; return r
def farby(r, sat=1.3, tma=1.12):
    r = np.clip((r - .06) / .9, 0, 1) ** tma; g = r.mean(2, keepdims=True); return np.clip(g + (r - g) * sat, 0, 1)
def poly(shape, pts): m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255); return m
def maska(r, hr, zavri=9, prah=.13, okraj=3, male=.012, pridaj=None):
    s = cv2.GaussianBlur(r, (0, 0), 1.6); ink = (((1 - s.min(2)) > prah) * 255).astype(np.uint8) & hr
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n)); m = cv2.copyMakeBorder(ink, 30, 30, 30, 30, cv2.BORDER_CONSTANT); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, k(zavri))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); f = np.zeros_like(m); big = max(cv2.contourArea(c) for c in cs)
    for c in cs:
        if cv2.contourArea(c) > big * male: cv2.drawContours(f, [c], -1, 255, -1)
    if pridaj is not None: f[30:-30, 30:-30] |= pridaj
    return cv2.dilate(f, k(okraj * 2 + 1))[30:-30, 30:-30]
def uloz(meno, rgb, m, sc, box=None):
    a = cv2.GaussianBlur(m, (0, 0), .8).astype(np.float32) / 255; ys, xs = np.where(a > .02); x0, y0, x1, y1 = box or (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    o = np.dstack([rgb * 255, a * 255])[y0:y1, x0:x1]; o = cv2.resize(o, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8)
    cv2.imencode('.png', o)[1].tofile(f'obr/{meno}.png'); print(meno, 'x0,y0', x0, y0, 'px', o.shape[1], o.shape[0], 'sc', sc)
def ciara(rgb, m, pts, w=5): # ceruzková čiara po reze
    t = np.zeros(m.shape, np.uint8); cv2.polylines(t, [np.array(pts, np.int32)], False, 255, w, cv2.LINE_AA); n = np.random.default_rng(3).random(m.shape).astype(np.float32); t = t.astype(np.float32) / 255 * (.55 + .45 * cv2.GaussianBlur(n, (0, 0), 1)); return rgb * (1 - t[..., None] * .85) + t[..., None] * .85 * .18
if __name__ == '__main__':
    # pán Fazuľka
    r = nacitaj(2); f = farby(r, 1.9, 1.3); S = .5
    hr = poly(r.shape, [(0, 230), (170, 100), (400, 0), (700, 60), (840, 120), (873, 300), (850, 420), (700, 520), (640, 700), (500, 790), (470, 860), (530, 1000), (530, 1130), (562, 1215), (535, 1268), (520, 1290), (470, 1300), (430, 1300), (430, 1599), (120, 1599), (150, 1340), (0, 1340)])
    dl = poly(r.shape, [(104, 1130), (100, 1160), (80, 1215), (45, 1250), (27, 1285), (35, 1312), (60, 1306), (85, 1318), (105, 1298), (118, 1286), (119, 1250), (108, 1205), (125, 1160), (135, 1140)]) | poly(r.shape, [(480, 1145), (482, 1190), (464, 1226), (470, 1236), (482, 1230), (480, 1268), (500, 1283), (512, 1272), (533, 1274), (543, 1240), (543, 1200), (530, 1160), (512, 1140)])
    m = maska(r, hr, male=.0012, pridaj=dl); y = np.arange(r.shape[0])[:, None]
    lin = [(338, 800), (322, 850), (296, 905), (252, 985), (212, 1035), (196, 1080), (180, 1116), (160, 1140), (140, 1200), (135, 1330)]
    rin = [(392, 798), (404, 860), (424, 940), (440, 1020), (452, 1110), (464, 1160), (440, 1240), (450, 1310)]
    L = poly(r.shape, lin + [(0, 1340), (0, 1060), (230, 800)]); R = poly(r.shape, rin + [(600, 1310), (600, 1000), (480, 798)]); H = np.where(y < 806, 255, 0).astype(np.uint8) * np.ones_like(m)
    uloz('hlava', f, m & H, S); mL = m & L & ~H; mR = m & R & ~H; uloz('rukaL', ciara(f, m, lin[:7]), mL, S); uloz('rukaP', ciara(f, m, rin[:5]), mR, S)
    k5 = np.ones((5, 5), np.uint8); B = m & ~cv2.erode(L, k5) & ~cv2.erode(R, k5) & np.where(y > 796, 255, 0).astype(np.uint8); fb = ciara(ciara(f, m, lin[:7]), m, rin[:5])
    d = 34; mb, tel = B.copy(), fb.copy(); mb[1497:] = 0; sh = B[1497:]; q = mb[1497 - d:1600 - d]; on = sh > 0; q[on] = sh[on]; tt = tel[1497 - d:1600 - d]; tt[on] = fb[1497:][on]; uloz('telo', tel, mb, S)
    # Škraba
    r = nacitaj(1); f = farby(r, 1.45); S = .3
    hr = poly(r.shape, [(0, 760), (240, 780), (240, 600), (420, 600), (640, 640), (1000, 700), (1000, 0), (1526, 0), (1526, 330), (1200, 330), (1250, 800), (1260, 1100), (1140, 1470), (760, 1599), (340, 1520), (120, 1100), (60, 950)])
    m = maska(r, hr, 11); T = poly(r.shape, [(990, 0), (1526, 0), (1526, 330), (1185, 330), (1185, 700), (1172, 757), (1122, 757), (1000, 560)])
    uloz('chvost', f, m & T, S); uloz('skraba', f, m & ~T, S)
    # Tedy
    r = nacitaj(3); f = farby(cv2.GaussianBlur(r, (0, 0), 3) * .55 + r * .45, 1.6, 1.45); S = .19
    hr = poly(r.shape, [(366, 206), (330, 238), (300, 292), (284, 340), (282, 400), (300, 480), (400, 660), (430, 760), (380, 1000), (250, 1250), (250, 1380), (380, 1400), (400, 1470), (560, 1470), (700, 1150), (700, 1030), (780, 950), (1230, 720), (1288, 600), (1240, 530), (1100, 540), (1120, 480), (1240, 480), (1220, 320), (1060, 320), (790, 190), (790, 110), (570, 110), (600, 230), (600, 480), (550, 550), (500, 440), (440, 230), (400, 200)])
    m = maska(r, hr, 13, .16); uloz('tedy', f, m, S)
    HH = poly(r.shape, [(570, 100), (1240, 300), (1240, 480), (1000, 520), (800, 625), (680, 660), (640, 560), (610, 300)]); uloz('tedyhlava', f, m & HH, .13)
    # pes
    r = nacitaj(4); f = farby(r, 2.0, 1.3); hr = np.full(r.shape[:2], 255, np.uint8); hr[:200, :440] &= poly(r.shape, [(330, 90), (240, 190), (240, 210), (440, 210), (440, 160)])[:200, :440]; hr[600:960, :430] = 0
    m = maska(r, hr, 11, .15); m[:, :56] = 0; uloz('pes', f, m, .3)
    # náhľad
    bg = np.full((900, 1500, 3), (210, 190, 120), np.uint8); x = 10; yy = 10; rad = 0
    for n in 'hlava telo rukaL rukaP skraba chvost tedy tedyhlava pes'.split():
        o = cv2.imdecode(np.fromfile(f'obr/{n}.png', np.uint8), -1); h, w = o.shape[:2]
        if x + w > 1490: x = 10; yy += rad + 10; rad = 0
        a = o[..., 3:] / 255; z = bg[yy:yy + h, x:x + w]; hh = z.shape[0]; z[:] = z * (1 - a[:hh]) + o[:hh, :, :3] * a[:hh]; x += w + 10; rad = max(rad, h)
    cv2.imencode('.png', bg)[1].tofile('obr/_nahlad1.png')
