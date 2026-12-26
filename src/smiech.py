# Smejúca sa Škraba (dve fázy) a nápis HA – dokreslené do pôvodnej kresby
from dokresli import *
def cit(n): return cv2.imdecode(np.fromfile(f'obr/{n}.png', np.uint8), -1).astype(np.float32) / 255
def smiech(meno, d):
    s = cit('skraba'); h, w = s.shape[:2]
    def zaplata(cx, cy, rx, ry, ox, oy): # žltá pastelka z iného miesta tela
        m = np.zeros((h, w), np.float32); cv2.ellipse(m, (cx, cy), (rx, ry), 0, 0, 360, 1, -1); m = cv2.GaussianBlur(m, (0, 0), 1.6)[..., None]; z = np.roll(s[..., :3], (-oy, -ox), (0, 1)); s[..., :3] = s[..., :3] * (1 - m) + z * m
    zaplata(164, 78, 27, 23, 96, 45); zaplata(102, 122, 23, 24, 50, 12); zaplata(134, 110, 32, 19, 40, 24)
    p = Papier(w / K, h / K); q = lambda a: np.array(a, float) / K
    y0 = 104; t = np.linspace(0, np.pi, 26); usta = np.vstack([[(70, y0 - 5)], [(108, y0 + 3)], [(150, y0 - 7)], np.c_[110 + 40 * np.cos(t), y0 - 4 + d * np.sin(t) ** .8]])
    M = p.m(q(usta)); p.plocha(M, rgb('8e1f22'), 40, 3, 4, .95, .95)
    J = p.m(q(np.c_[108 + 21 * np.cos(np.linspace(0, 6.3, 30)), y0 + d * .8 + d * .3 * np.sin(np.linspace(0, 6.3, 30))])) * M; p.plocha(J, rgb('f0719a'), 20, 3, 4, .95, .95, False)
    Zb = p.m(q([(74, y0 - 4), (108, y0 + 4), (146, y0 - 6), (141, y0 + 5), (108, y0 + 12), (79, y0 + 6)])) * M; p.c = p.c * (1 - Zb[..., None]) + Zb[..., None] * .99
    for x in (88, 101, 115, 129): p.ciara(q([(x, y0 + 1), (x, y0 + 10)]), w=1.3, roz=.2, tahov=1, alfa=False)
    p.ciara(q(usta), w=3, roz=.5, zavri=True); p.ciara(q([(63, y0 - 11), (69, y0 - 5), (73, y0 - 1)]), w=3, roz=.3); p.ciara(q([(157, y0 - 14), (151, y0 - 7), (147, y0 - 2)]), w=3, roz=.3)
    p.ciara(q([(142, 88), (149, 72), (163, 64), (177, 71), (186, 87)]), w=4, roz=.6) # prižmúrené oko
    a = np.clip(p.a, 0, 1)[:h, :w]; a = np.pad(a, ((0, h - a.shape[0]), (0, w - a.shape[1])))[..., None]; c = np.pad(p.c[:h, :w], ((0, h - p.h), (0, w - p.w), (0, 0)), 'edge')
    k = np.clip((.9 - c.min(2, keepdims=True)) * 3, 0, 1); k = np.maximum(k, np.pad(M, ((0, h - p.h), (0, w - p.w)))[..., None]) * a # biely okraj ťahov vynechaj
    s[..., :3] = s[..., :3] * (1 - k) + c * k; cv2.imencode('.png', (s * 255).clip(0, 255).astype(np.uint8))[1].tofile(f'obr/{meno}.png')
if __name__ == '__main__':
    smiech('smiech1', 42); smiech('smiech2', 25); pismo('HA', 90, ['f5d31c', 'e8862a'], 'ha', 9, 2, 5)
    n = np.full((640, 1900, 3), (210, 190, 120), np.uint8); x = 5
    for f in ('smiech1', 'smiech2', 'ha'): o = cit(f); o = cv2.resize(o, None, fx=1.7, fy=1.7); a = o[..., 3:]; z = n[5:5 + o.shape[0], x:x + o.shape[1]]; z[:] = z * (1 - a) + o[..., :3] * 255 * a; x += o.shape[1] + 5
    cv2.imencode('.png', n)[1].tofile('obr/_nahlad3.png')
