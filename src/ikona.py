# Ikona na plochu z pôvodných kresieb: Škraba a Tedy
from vystrihni import *
def vyrez(n, S, sat, tma, zavri, prah, hr=None):
    r = nacitaj(n); f = farby(r, sat, tma); m = maska(r, np.full(r.shape[:2], 255, np.uint8) if hr is None else poly(r.shape, hr), zavri, prah, 9)
    o = np.dstack([f, cv2.GaussianBlur(m, (0, 0), .8).astype(np.float32) / 255]); return cv2.resize(o, None, fx=S, fy=S, interpolation=cv2.INTER_AREA)
def daj(B, o, x, y):
    h, w = o.shape[:2]; y0, x0 = max(0, y), max(0, x); y1, x1 = min(B.shape[0], y + h), min(B.shape[1], x + w); q = o[y0 - y:y1 - y, x0 - x:x1 - x]; a = q[..., 3:]; B[y0:y1, x0:x1] = B[y0:y1, x0:x1] * (1 - a) + q[..., :3] * a
def ikona(meno, px, mensi=1.0):
    N = 1024; g = lambda n: cv2.imdecode(np.fromfile(f'obr/{n}.png', np.uint8), 1).astype(np.float32) / 255; dl = lambda im: np.tile(cv2.resize(im, None, fx=1.6, fy=1.6), (2, 2, 1))[:N, :N]
    B = dl(g('obloha')) * (.93, .9, .82); B[800:] = dl(g('trava'))[800:]; s = cv2.imdecode(np.fromfile('obr/stebla.png', np.uint8), -1).astype(np.float32) / 255; s = cv2.resize(s, None, fx=2, fy=2); daj(B, s, 0, 690)
    c = vyrez(1, .98 * mensi, 1.45, 1.12, 11, .13, [(0, 760), (240, 780), (240, 600), (420, 600), (640, 640), (1000, 700), (1250, 800), (1260, 1100), (1140, 1470), (760, 1599), (340, 1520), (120, 1100), (60, 950)])
    t = vyrez(3, .5 * mensi, 1.6, 1.4, 13, .16, [(366, 206), (330, 238), (300, 292), (284, 340), (282, 400), (300, 480), (400, 660), (430, 760), (380, 1000), (250, 1250), (250, 1380), (380, 1400), (400, 1470), (560, 1470), (700, 1150), (700, 1030), (780, 950), (1230, 720), (1288, 600), (1240, 530), (1100, 540), (1120, 480), (1240, 480), (1220, 320), (1060, 320), (790, 190), (790, 110), (570, 110), (600, 230), (600, 480), (550, 550), (500, 440), (440, 230), (400, 200)])
    k = lambda x, y: (int(512 + (x - 512) * mensi), int(512 + (y - 512) * mensi)); daj(B, c, *k(60, -590)); daj(B, t, *k(330, 300))
    cv2.imencode('.png', cv2.resize(B * 255, (px, px), interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])[1].tofile(f'../ikony/{meno}.png')
if __name__ == '__main__':
    os.makedirs('../ikony', exist_ok=True); ikona('ikona-180', 180); ikona('ikona-192', 192); ikona('ikona-512', 512); ikona('ikona-maska-512', 512, .8)
