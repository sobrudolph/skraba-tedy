// Škraba & Tedy – chytanie do koša v štýle starej hry „Ну, погоди!“
(() => {
'use strict';
const $ = i => document.getElementById(i), cv = $('c'), g = cv.getContext('2d'), I = {}, U = {};
const lim = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), K = 1 / 1.25;
// --- zvuk (všetko sa vyrába v prehliadači) ---
let ac = null, hl, ticho = false;
const uloz = (k, v) => { try { localStorage.setItem('skraba.' + k, v); } catch (e) {} }, nacitaj = k => { try { return localStorage.getItem('skraba.' + k); } catch (e) { return null; } };
const zapni = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); hl = ac.createGain(); hl.gain.value = ticho ? 0 : .5; hl.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); };
const ton = (f, f2, d, v, typ = 'square', o = 0) => { if (!ac || ticho) return; const t = ac.currentTime + o, x = ac.createOscillator(), a = ac.createGain(); x.type = typ; x.frequency.setValueAtTime(f, t); x.frequency.exponentialRampToValueAtTime(f2 || f, t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + .006); a.gain.exponentialRampToValueAtTime(.0001, t + d); x.connect(a).connect(hl); x.start(t); x.stop(t + d + .02); };
const sum = (d, v, f1, f2) => { if (!ac || ticho) return; const t = ac.currentTime, n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), q = b.getChannelData(0); for (let i = 0; i < n; i++) q[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), p = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = b; p.type = 'bandpass'; p.Q.value = 1.4; p.frequency.setValueAtTime(f1, t); p.frequency.exponentialRampToValueAtTime(f2, t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + d * .3); a.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(p).connect(a).connect(hl); s.start(t); };
const Z = { krok: r => ton([620, 740, 490, 555][r], 0, .04, .07, 'triangle'), chyt() { ton(880, 1320, .09, .2, 'triangle'); ton(1320, 1760, .12, .16, 'triangle', .07); }, hod() { ton(300, 720, .12, .1, 'triangle'); sum(.6, .35, 2600, 700); },
  pad() { ton(520, 90, .38, .3, 'sawtooth'); ton(110, 50, .25, .5, 'sine', .36); }, haf() { for (const o of [0, .16]) { ton(420, 190, .1, .22, 'sawtooth', o); ton(210, 120, .1, .25, 'square', o); } }, mnau() { ton(520, 860, .16, .13, 'sawtooth'); ton(860, 430, .32, .13, 'sawtooth', .15); },
  smiech() { for (let i = 0; i < 9; i++) { const f = 760 - (i % 5) * 55; ton(f, f * .68, .085, .17, 'sawtooth', .4 + i * .145 + (i > 4 ? .12 : 0)); ton(f * 1.5, f, .06, .06, 'square', .4 + i * .145 + (i > 4 ? .12 : 0)); } },
  bonus() { [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, 0, .16, .2, 'triangle', i * .09)); }, koniec() { [440, 392, 349, 262].forEach((f, i) => ton(f, f * .97, .28, .22, 'square', i * .24)); }, start() { [392, 523, 659].forEach((f, i) => ton(f, 0, .1, .18, 'triangle', i * .09)); } };
// --- scéna: jednotky, zem = 0, hore kladné; smery 0 ľavo hore, 1 pravo hore, 2 ľavo dole, 3 pravo dole ---
const SX = [-1, 1, -1, 1], KOS = [470, 470, 205, 205], SILL = [640, 640, 370, 370], X0 = 535, X1 = 305, KX = 262, KROKOV = 5;
// miesto na šmýkačke: k = 0 hore … KROKOV dole; Tedy sa postupne rozbieha. Vracia [x, y, sklon]
const rampa = (r, k) => { const f = .06 + .92 * Math.pow(k / KROKOV, 1.25), ya = SILL[r] + 6, yb = KOS[r] - 6, dx = X0 - X1, dy = ya - yb, l = Math.hypot(dx, dy), n = 33; return [SX[r] * (X0 - dx * f - dy / l * n), ya - dy * f + dx / l * n, Math.atan2(dy, dx)]; };
let W, H, D, S, CX, ZY, poz = null, dom = null, vyr;
function velkost() {
  W = innerWidth; H = innerHeight; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; CX = W / 2;
  const gs = lim(H * .23, 64, 130); S = Math.min(H / 960, W / 1150); ZY = H - Math.max(62 * S, (H - 960 * S) * .5);
  document.documentElement.style.setProperty('--g', gs + 'px'); const m = 14;
  document.querySelectorAll('.g').forEach(b => { const r = +b.dataset.r, dr = r > 1, vp = r % 2; b.style.bottom = (dr ? 14 : 14 + gs + 8) + 'px'; b.style[vp ? 'right' : 'left'] = `calc(${m}px + env(safe-area-inset-${vp ? 'right' : 'left'}))`; });
  pozadie(); if (H > W) stoj();
}
// kreslenie obrázka: stred x, spodok/stred y v jednotkách
const px = (c, im, x, y, w, h) => c.drawImage(im, x, y, w, h);
function pozadie() {
  const pl = () => { const q = document.createElement('canvas'); q.width = cv.width; q.height = cv.height; return q; }; poz = pl(); dom = pl(); let c = poz.getContext('2d'), z = Math.max(.6, S * 1.15) * D;
  const dl = (im, y0, y1, s) => { const p = c.createPattern(im, 'repeat'); p.setTransform(new DOMMatrix([s, 0, 0, s, 0, y1 * D % (im.height * s)])); c.fillStyle = p; c.fillRect(0, y0 * D, W * D, (y1 - y0) * D); };
  dl(I.obloha, 0, ZY, z); dl(I.trava, ZY, H, z);
  c.setTransform(S * D, 0, 0, S * D, CX * D, ZY * D);
  px(c, I.slnko, 60, -905, 270, 270); c = dom.getContext('2d'); c.setTransform(S * D, 0, 0, S * D, CX * D, ZY * D);
  for (const e of [-1, 1]) {
    const im = e < 0 ? I.dom1 : I.dom2; c.save(); c.scale(e, 1); px(c, im, 336, -1186, im.width * K, im.height * K); c.restore();
  }
  for (let r = 0; r < 4; r++) { // šmýkačky a ich vzpery
    const e = SX[r], ya = SILL[r] + 6, yb = KOS[r] - 6; c.save(); c.scale(e, 1);
    c.save(); c.translate(372, -(yb + 48)); c.rotate(-.72); px(c, I.stlp, -13, -4, 26, 92); c.restore();
    const dx = X1 - X0, dy = ya - yb, l = Math.hypot(dx, dy); c.translate(X0, -ya); c.rotate(Math.atan2(dy, dx)); c.scale(1, -1); px(c, I.doska, -14, -24, l + 28, 48); c.restore();
  }
  const sw = 410, n = Math.ceil(W / 2 / S / sw) + 1; for (let i = -n; i < n; i++) px(c, I.stebla, i * sw, -40, sw + 1, 56);
}
// --- stav hry ---
let st = 'menu', B = false, sc = 0, tr = 0, pos = 2, ted = [], cas = 0, akum = 0, takt = 0, odHodu = 99, dalsi = 0, volno = 3, pauza = 0, pada = null, chyt = 0, chytTed = 0, smutok = 0, macka = { r: 0, y: 0, hod: 0 }, pes = 0, pesY = 0, pesT = 9, vlaj = null, demo = 0, hviezdy = [];
let smeje = 0; // ako dlho sa už Škraba vysmieva
let ruka = { x: -KX, y: KOS[2] }, naklon = -1;
const rychlost = () => { const eff = Math.floor(sc / 100) * 65 + sc % 100; return Math.max(.066, .15 * Math.exp(-eff / 210)) * (B ? .85 : 1) * (st === 'menu' ? 1.1 : 1); };
const naraz = () => st === 'menu' ? 2 : Math.min(6, 1 + (sc >= 2) + (sc >= 9) + (sc >= 28) + (sc >= 60) + Math.floor(sc / 120) + (B ? 1 : 0));
function vyberSmer() { const m = [0, 1, 2, 3].filter(r => (B || st === 'menu' || r !== volno) && !(r === dalsi && Math.random() < .75)); dalsi = m[Math.random() * m.length | 0]; }
// na mobile celá obrazovka naležato (kde to prehliadač dovolí)
function naSirku() { if (!matchMedia('(pointer:coarse)').matches) return; const d = document.documentElement; try { const p = d.requestFullscreen && !document.fullscreenElement ? d.requestFullscreen() : Promise.resolve(); Promise.resolve(p).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => {}); } catch (e) {} }
function nova(b) { B = b; sc = 0; tr = 0; ted = []; akum = 0; takt = 0; odHodu = 99; pauza = .9; pada = null; chytTed = 0; smutok = 0; pes = 0; pesT = rnd(9, 15); volno = Math.random() * 4 | 0; hviezdy = []; st = 'hra'; document.body.classList.add('hra'); vyberSmer(); vlaj = ['Chytaj Tedyho!', 1.8]; $('menu').classList.add('skry'); $('okno').classList.add('skry'); $('ovl').classList.remove('skry'); $('pa').classList.remove('skry'); Z.start(); }
function domov() { document.body.classList.remove('hra'); st = 'menu'; B = false; sc = 0; tr = 0; ted = []; pada = null; pauza = .5; pes = 0; pesT = 6; vlaj = null; $('okno').classList.add('skry'); $('menu').classList.remove('skry'); $('ovl').classList.add('skry'); $('pa').classList.add('skry'); novaVerzia(); }
function smer(r) { if (st !== 'hra') return; pos = r; }
const kluc = () => B ? 'najB' : 'najA';
function okno(n, s, t, b, f) { $('on').textContent = n; $('os').textContent = s; $('ot').textContent = t; $('o1').textContent = b; $('o1').onclick = f; $('okno').classList.remove('skry'); $('ovl').classList.add('skry'); $('pa').classList.add('skry'); }
function stoj() { if (st !== 'hra') return; st = 'stop'; okno('Pauza', '', 'Tedy zatiaľ počká.', 'Hrať ďalej', () => { st = 'hra'; pauza = Math.max(pauza, .6); $('okno').classList.add('skry'); $('ovl').classList.remove('skry'); $('pa').classList.remove('skry'); }); }
function koniec() {
  st = 'koniec'; Z.koniec(); const b = +(nacitaj(kluc()) || 0), rek = sc > b; if (rek) uloz(kluc(), sc);
  okno(rek ? 'Nový rekord!' : 'Koniec hry', sc, (sc === 1 ? 'chytený Tedy' : sc > 1 && sc < 5 ? 'chytení Tedyovia' : 'chytených Tedyov') + ' · Hra ' + (B ? 'B' : 'A') + (rek ? '' : ' · rekord ' + b), 'Ešte raz', () => nova(B));
}
function chytil(t) {
  ted.splice(ted.indexOf(t), 1); chyt = .3; chytTed = .32; Z.chyt(); if (st === 'menu') return;
  sc++; hviezdy.push({ x: SX[t.r] * KX, y: KOS[t.r] + 60, t: .5 });
  if (sc % 25 === 0 && !B) volno = Math.random() * 4 | 0;
  if (sc === 200 || sc % 500 === 0) { vlaj = [tr ? 'Krížiky sú preč!' : 'Super! ' + sc + ' bodov!', 2.2]; tr = 0; Z.bonus(); } else if (sc % 100 === 0) { vlaj = [sc + ' bodov!', 1.8]; Z.bonus(); }
}
function pustil(t) {
  ted = []; pada = { r: t.r, t: 0, pol: pes > 0 }; smutok = 1.9; pauza = 2.25; if (st === 'menu') return; Z.pad(); Z.smiech();
  tr += pada.pol ? 1 : 2; if (pada.pol) Z.haf(); volno = Math.random() * 4 | 0; vyberSmer();
}
function krok(dt) {
  cas += dt; for (const h of hviezdy) h.t -= dt; hviezdy = hviezdy.filter(h => h.t > 0);
  if (st === 'stop' || H > W) return;
  if (st === 'menu') { const n = ted.filter(t => t.k > 1).sort((a, b) => b.k - a.k)[0]; if (n) pos = n.r; }
  // ruka s košom sa presunie rýchlo, ale plynule
  const k = 1 - Math.exp(-dt * 26), cx = SX[pos] * KX, cy = KOS[pos]; ruka.x += (cx - ruka.x) * k; ruka.y += (cy - ruka.y) * k; naklon += (SX[pos] - naklon) * k;
  chyt = Math.max(0, chyt - dt); chytTed = Math.max(0, chytTed - dt); smutok = Math.max(0, smutok - dt); if (vlaj && (vlaj[1] -= dt) <= 0) vlaj = null;
  pesY += ((pes > 0 ? 1 : 0) - pesY) * (1 - Math.exp(-dt * 9));
  if (pada) { pada.t += dt; if (pada.t > 2.2) { pada = null; if (tr >= 6 && st === 'hra') { koniec(); return; } } }
  // mačka sa presúva k oknu, z ktorého bude hádzať
  macka.hod = Math.max(0, macka.hod - dt);
  const okn = pada ? pada.r : st === 'koniec' ? macka.r : dalsi; smeje = pada ? (macka.r === pada.r && pada.t > .3 ? smeje + dt : 0) : st === 'koniec' ? smeje + dt : 0;
  if (macka.r !== okn && macka.hod <= 0) { macka.y -= dt * 9; if (macka.y <= 0) { macka.y = 0; macka.r = okn; } } else macka.y = Math.min(1, macka.y + dt * 9);
  if (st === 'koniec') return;
  for (const t of ted) if (t.k > KROKOV) { t.e = Math.min(1, t.e + dt * 11); t.okno += dt; if (pos === t.r) { chytil(t); break; } if (t.okno > .13) { pustil(t); break; } }
  if (pauza > 0) { pauza -= dt; return; }
  if ((pesT -= dt) < 0) { pes = pes > 0 ? 0 : 1; pesT = pes ? rnd(5, 9) : rnd(9, 16); if (pes && st === 'hra') Z.haf(); }
  akum += dt; const T = rychlost(); for (const t of ted) if (t.k && t.k <= KROKOV) t.e = Math.min(1, t.e + dt / T / 4);
  while (akum >= T) {
    akum -= T; takt++; odHodu++; const r = takt % 4; let bolo = false;
    for (const t of ted) if (t.r === r && t.k <= KROKOV) { t.k++; t.e = 0; bolo = true; if (t.k > KROKOV) t.okno = 0; }
    if (bolo && st === 'hra') Z.krok(r);
    const min = Math.ceil(.44 / T), chce = 24 / naraz();
    if (r === dalsi && macka.r === r && macka.y > .8 && ted.length < naraz() && odHodu >= Math.max(min, chce * .55) && !ted.some(t => t.r === r && t.k < 2) && (Math.random() < .8 || !ted.length)) {
      ted.push({ r, k: 0, e: 1, okno: 0 }); odHodu = 0; macka.hod = .16; if (st === 'hra') Z.hod(); vyberSmer();
    }
  }
}
// --- kreslenie ---
// sediaci Tedy: trup a nohy sa vystrihnú z tej istej kresby a ohnú v páse
let trup, nohy; const PX = 55.7, PY = 176;
function rozstrihni() {
  const im = I.tedy, cast = f => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const q = c.getContext('2d'); q.beginPath(); f(q); q.clip(); q.drawImage(im, 0, 0); return c; };
  trup = cast(q => { q.rect(0, 0, im.width, PY); q.arc(PX, PY, 29, 0, 7); }); nohy = cast(q => { q.rect(0, PY, im.width, im.height); q.arc(PX, PY, 26, 0, 7); });
}
function smykaSa(r, x, y, sklon, vzad) { // nohami dolu po šmýkačke, telo zaklonené, ruky hore
  const m = .62; g.save(); g.translate(x, -y); if (SX[r] > 0) g.scale(-1, 1); g.scale(m, m);
  g.save(); g.rotate(sklon - 2.007 + chvej(x) * .04); g.drawImage(nohy, -PX, -PY); g.restore();
  g.save(); g.rotate(-vzad + chvej(x + 3) * .06); g.drawImage(trup, -PX, -PY); g.restore(); g.restore();
}
function sviist(r, x, y, sklon, sila) { // ceruzkové čiarky za Tedym
  g.save(); g.translate(x, -y); if (SX[r] > 0) g.scale(-1, 1); g.rotate(sklon); g.strokeStyle = '#3a3a42'; g.lineCap = 'round'; g.lineWidth = 3.5; g.globalAlpha = .55 * sila; g.beginPath();
  for (let i = 0; i < 3; i++) { const a = -40 - (i % 2) * 14 + chvej(i) * 8, l = 22 + 30 * sila; g.moveTo(a, 12 - i * 22); g.lineTo(a - l, 11 - i * 22); } g.stroke(); g.restore();
}
const chvej = n => (Math.sin(vyr * 12.9 + n * 7.3) * .5); // jemné „ručne kreslené“ chvenie
function tedy(x, y, rot, m = 1, sx = 1, sy = 1) { const im = I.tedy, w = im.width * .62 * m, h = im.height * .62 * m; g.save(); g.translate(x, -y); g.rotate(rot + chvej(x) * .04); g.scale(sx, sy); g.drawImage(im, -w * .48, -h * .5, w, h); g.restore(); }
function kresliMacku() {
  const r = macka.r, e = SX[r], y = macka.y; if (y <= 0) return; const sm = smeje > 0, sk = sm ? Math.abs(Math.sin(cas * 13)) : 0, s = sm ? .72 : .6, im = sm ? (sk > .45 ? I.smiech1 : I.smiech2) : I.skraba, w = im.width * s, h = im.height * s, base = SILL[r] - 2;
  g.save(); g.scale(e, 1); g.beginPath(); g.rect(300, -base - 400, 520, 402); g.clip(); g.translate(436, -base + (1 - y) * 230 - sk * 10); g.rotate((sm ? Math.sin(cas * 6.5) * .09 : 0) - macka.hod * 1.6 + chvej(1) * .02);
  const cw = I.chvost.width * s, ch = I.chvost.height * s; g.save(); g.translate(w * .415, -h * .84); g.rotate(Math.sin(cas * 5) * .13); g.drawImage(I.chvost, -cw * .25, -ch * .99, cw, ch); g.restore();
  g.drawImage(im, -w / 2, -h, w, h); g.restore();
  if (sm) for (let i = 0; i < 3; i++) { // HA HA HA letí od okna
    const q = (smeje * .9 + i / 3) % 1; if (smeje * .9 + i / 3 < 1 && q < i / 3) continue; const v = 105 * (.55 + q * .6), a = I.ha; g.save(); g.globalAlpha = Math.min(1, q * 6, (1 - q) * 4); g.translate(e * (330 - q * 95 + (i % 2) * 24), -(base + 75 + q * 150)); g.rotate(Math.sin(i * 2 + cas * 5) * .18); g.drawImage(a, -v / 2, -v * .37, v, v * a.height / a.width); g.restore();
  }
}
function kresliPana() {
  const u = .404, s = u * 2, bob = Math.sin(cas * 4.5) * 2 - (chyt > 0 ? Math.sin(chyt / .3 * Math.PI) * 9 : 0), sm = Math.min(1, smutok * 3), le = naklon * .15 + chvej(3) * .006;
  const P = (x, y) => { const Y = (1553 - y) * u; return [(x - 330) * u + le * Y, Y]; };
  const cast = (n, ox, oy) => g.drawImage(I[n], (ox - 330) * u, -(1553 - oy) * u, I[n].width * s, I[n].height * s);
  const rukaK = (sx, sy, tx, ty, zrk) => { // ruka sa otočí v ramene a natiahne k cieľu
    g.save(); g.translate(sx, -sy); if (zrk) g.scale(-1, 1); const dx = zrk ? -(tx - sx) : tx - sx, dy = -(ty - sy), l = Math.hypot(dx, dy), a0 = Math.atan2(207.5, -127.5), L0 = 243.5 * s; g.rotate(Math.atan2(dy, dx)); g.scale(l / L0, 1.12); g.rotate(-a0); g.drawImage(I.rukaL, -155 * s, -5.5 * s, I.rukaL.width * s, I.rukaL.height * s); g.restore(); };
  const vpravo = ruka.x > 0, rl = P(338, 822), rp = P(396, 822), kx = ruka.x, ky = ruka.y + (chyt > 0 ? -Math.sin(chyt / .3 * Math.PI) * 14 : 0) + bob * .5;
  g.fillStyle = 'rgba(30,60,30,.22)'; g.beginPath(); g.ellipse(0, -6, 100, 13, 0, 0, 7); g.fill();
  const voz = Math.sin(cas * 4.5) * 8; if (vpravo) rukaK(rl[0], rl[1], rl[0] - 118 + voz, rl[1] - 140 - sm * 25); else rukaK(rp[0], rp[1], rp[0] + 118 - voz, rp[1] - 140 - sm * 25, true);
  g.save(); g.transform(1, 0, -le, 1, 0, 0); cast('telo', 152, 795); g.restore();
  const kr = P(352, 806); g.save(); g.translate(kr[0], -kr[1] - bob - 4 + 6); g.rotate(-naklon * .05 + Math.sin(cas * 2.2) * .02 + (sm ? Math.sin(cas * 22) * .05 * sm : 0)); g.drawImage(I.hlava, -352 * u, -(806 - 17) * u, I.hlava.width * s, I.hlava.height * s); g.restore();
  if (vpravo) rukaK(rp[0], rp[1], kx - 34, ky - 38, true); else rukaK(rl[0], rl[1], kx + 34, ky - 38);
  const q = .92, bw = 180 * q, bh = 135 * q, rot = -naklon * .05; g.save(); g.translate(kx, -ky); g.rotate(rot); g.drawImage(I.kosz, -bw / 2, -34 * q, bw, bh); if (chytTed > 0) tedy(0, 18 - (1 - chytTed / .32) * 60, .15, .8); g.drawImage(I.kosp, -bw / 2, -34 * q, bw, bh); g.restore();
}
function kresliPad() {
  if (!pada) return; const t = pada.t, e = SX[pada.r], y0 = KOS[pada.r] + 20, p = .38, x = e * 300;
  if (t < p) tedy(x, 60 + (y0 - 60) * (1 - (t / p) ** 2), e * -t * 9);
  else if (t < .85) { const q = Math.max(0, 1 - (t - p) * 5); tedy(x, 50 - q * 18, e * 1.45, 1, 1, 1 - q * .4); for (let i = 0; i < 3; i++) { const a = cas * 6 + i * 2.1; g.drawImage(I.hviezda, x + Math.cos(a) * 66 - 20, -128 - Math.sin(a) * 16 - 20, 40, 40); } }
  else { const w = t - .85; tedy(x + e * w * (pada.pol ? 130 : 260), 66 + Math.abs(Math.sin(w * 13)) * 16, Math.sin(w * 13) * .16 + .1); }
}
function cislo(n, x, y, h) { for (const c of String(n)) { const im = I['c' + c], w = h * im.width / im.height; g.drawImage(im, x, y, w, h); x += w * .72; } return x; }
function kresli() {
  vyr = Math.floor(cas * 7); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(poz, 0, 0); g.setTransform(S * D, 0, 0, S * D, CX * D, ZY * D);
  const hw = W / 2 / S + 200; for (let i = 0; i < 3; i++) { const x = ((i * 520 + cas * (9 + i * 3)) % (hw * 2)) - hw; g.drawImage(I.oblak, x - 145, -(870 - i * 95), 290, 150); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(dom, 0, 0); g.setTransform(S * D, 0, 0, S * D, CX * D, ZY * D);
  if (!smeje) kresliMacku();
  for (const t of ted) {
    if (t.k > KROKOV) { const f = t.e * t.e * (3 - 2 * t.e), [x, y, u] = rampa(t.r, KROKOV); smykaSa(t.r, x + (SX[t.r] * (KX + 8) - x) * f, y - 6 * f - t.okno * 90, u, .35 - .25 * f); continue; }
    const k = t.k ? t.k - 1 + t.e : 0, [x, y, u] = rampa(t.r, k); if (k > .6) sviist(t.r, x, y, u, Math.min(1, k / 3)); smykaSa(t.r, x, y + Math.abs(Math.sin(k * 7)) * 2.5, u, .3 + .1 * Math.sin(k * 4));
  }
  kresliPana();
  if (pesY > .02) { const w = I.pes.width * .58, h = I.pes.height * .58; g.save(); g.beginPath(); g.rect(-900, -600, 1800, 612); g.clip(); g.translate(-418, 28 + (1 - pesY) * 290); g.rotate(Math.sin(cas * 7) * .03); g.drawImage(I.pes, -w * .42, -h, w, h); g.restore(); }
  g.drawImage(I.krik, -585, -128, 250, 157); g.drawImage(I.krik, 372, -118, 225, 142);
  if (smeje) kresliMacku(); kresliPad(); for (const h of hviezdy) { const q = 1 - h.t / .5; g.globalAlpha = Math.min(1, h.t * 5); for (let i = -1; i < 2; i++) g.drawImage(I.hviezda, h.x + i * 60 * (.5 + q) - 18, -h.y - q * 70 + Math.abs(i) * 22 - 18, 36, 36); g.globalAlpha = 1; }
  // skóre vľavo, krížiky vpravo
  g.setTransform(D, 0, 0, D, 0, 0);
  if (st !== 'menu') {
    const h = lim(Math.min(W, H) * .17, 58, 92); cislo(sc, 8, 2, h); const kw = h * .5;
    for (let i = 0; i < 3; i++) { const x = W - 10 - (3 - i) * (kw + 4), y = 60, z = lim(tr - i * 2, 0, 2); g.globalAlpha = .16; g.drawImage(I.krizik, x, y, kw, kw * .9); g.globalAlpha = z === 1 && Math.sin(cas * 8) < -.2 ? .35 : 1; if (z) g.drawImage(I.krizik, 0, 0, I.krizik.width * z / 2, I.krizik.height, x, y, kw * z / 2, kw * .9); g.globalAlpha = 1; }
  }
  if (vlaj && st === 'hra') { const f = lim(W * .07, 26, 46); g.font = `700 ${f}px 'Segoe Print','Chalkboard SE','Comic Sans MS',casual,cursive`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 8; g.strokeStyle = '#fffdf6'; g.globalAlpha = Math.min(1, vlaj[1] * 3); const y = H * .16; g.strokeText(vlaj[0], CX, y); g.fillStyle = '#d42f28'; g.fillText(vlaj[0], CX, y); g.globalAlpha = 1; }
}
let pred = 0; function slucka(t) { requestAnimationFrame(slucka); const dt = Math.min(.05, (t - pred) / 1000 || 0); pred = t; krok(dt); kresli(); }
// --- ikona na ploche a automatické aktualizácie (len na webovej stránke hry) ---
const WEB = 'serviceWorker' in navigator && /^localhost$|\.github\.io$/.test(location.hostname), PLOCHA = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1; let ponuka = null;
async function novaVerzia() { // ak je na stránke novšia hra, v menu sa sama načíta; rozohratú hru nikdy nepreruší
  if (!WEB || st !== 'menu') return;
  try { const o = await fetch('verzia.txt', { cache: 'no-store' }); if (!o.ok) return; const v = (await o.text()).trim(); if (!v || v === VERZIA || st !== 'menu' || sessionStorage.getItem('skraba.skusena') === v) return; sessionStorage.setItem('skraba.skusena', v); location.reload(); } catch (e) {}
}
function plocha() {
  const ukaz = () => document.querySelectorAll('.napl').forEach(b => b.classList.toggle('skry', PLOCHA || !WEB || !(ponuka || matchMedia('(pointer:coarse)').matches || IOS)));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ponuka = e; ukaz(); }); addEventListener('appinstalled', () => { ponuka = null; document.querySelectorAll('.napl').forEach(b => b.classList.add('skry')); $('ins').classList.add('skry'); });
  document.querySelectorAll('.napl').forEach(b => b.addEventListener('click', async e => { e.stopPropagation(); if (ponuka) { const p = ponuka; ponuka = null; p.prompt(); return; } $('ios').classList.toggle('skry', !IOS); $('andr').classList.toggle('skry', IOS); $('ins').classList.remove('skry'); }));
  $('inz').addEventListener('click', () => $('ins').classList.add('skry')); ukaz();
  if (WEB) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
// --- ovládanie ---
const KL = { KeyQ: 0, KeyP: 1, KeyA: 2, KeyL: 3, Numpad7: 0, Numpad9: 1, Numpad1: 2, Numpad3: 3 };
function ikona() { $('zv').innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 9.500h4l5-4.500v14l-5-4.500H4z"/>${ticho ? '<path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/>' : '<path d="M16.500 9c1.500 2 1.500 4 0 6M19 6.500c3 3.500 3 7.500 0 11"/>'}</svg>`; }
function ovladanie() {
  const bl = (r, on) => { const b = document.querySelector(`.g[data-r="${r}"]`); b.classList.toggle('on', on); };
  document.querySelectorAll('.g').forEach(b => { const r = +b.dataset.r; b.style.backgroundImage = `url(${U.gombik})`; b.addEventListener('pointerdown', e => { e.preventDefault(); zapni(); smer(r); bl(r, true); }); for (const u of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(u, () => bl(r, false)); });
  cv.addEventListener('pointerdown', e => { zapni(); smer((e.clientX > CX ? 1 : 0) + (e.clientY > ZY - 400 * S ? 2 : 0)); });
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; let r = KL[e.code];
    if (st === 'hra') { if (e.code === 'ArrowLeft') r = pos & 2; else if (e.code === 'ArrowRight') r = pos | 1; else if (e.code === 'ArrowUp') r = pos & 1; else if (e.code === 'ArrowDown') r = pos | 2; if (r !== undefined) { e.preventDefault(); zapni(); smer(r); bl(r, true); setTimeout(() => bl(r, false), 110); } }
    if (e.code === 'Escape' || e.code === 'Space' && st === 'hra') { e.preventDefault(); if (st === 'hra') stoj(); else if (st === 'stop') $('o1').click(); }
    else if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') { zapni(); if (st === 'menu') nova(false); else if (st !== 'hra') $('o1').click(); }
  });
  const kl = (id, f) => $(id).addEventListener('click', e => { zapni(); f(); e.currentTarget.blur(); }); kl('ga', () => { Z.mnau(); naSirku(); nova(false); }); kl('gb', () => { Z.mnau(); naSirku(); nova(true); }); kl('o2', domov); kl('pa', stoj); kl('zv', () => { ticho = !ticho; uloz('ticho', ticho ? 1 : 0); if (hl) hl.gain.value = ticho ? 0 : .5; ikona(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stoj(); if (ac) ac.suspend(); } else { if (ac) ac.resume(); novaVerzia(); } }); addEventListener('resize', velkost); $('otoc').addEventListener('click', () => { zapni(); naSirku(); }); addEventListener('contextmenu', e => e.preventDefault());
}
(async () => {
  ticho = nacitaj('ticho') === '1'; await Promise.all(Object.keys(OBR).map(k => new Promise((ok, zle) => { U[k] = 'data:image/webp;base64,' + OBR[k]; const im = new Image(); im.onload = ok; im.onerror = () => zle(new Error(k)); im.src = U[k]; I[k] = im; })));
  $('logo').style.backgroundImage = `url(${U.oblak})`; $('l1').src = U.logo1; $('l2').src = U.logo2; document.querySelectorAll('.t.A').forEach(b => b.style.backgroundImage = `url(${U.tlacA})`); document.querySelectorAll('.t.B').forEach(b => b.style.backgroundImage = `url(${U.tlacB})`);
  rozstrihni(); ikona(); ovladanie(); plocha(); velkost(); domov(); window.HRA = { krok, kresli, smer, nova, domov, get s() { return { st, sc, tr, pos, ted, pada, pauza, pes, volno, B, T: rychlost(), dalsi }; }, set sc(v) { sc = v; }, set tr(v) { tr = v; }, pes(v) { pes = v; pesT = 5; } }; requestAnimationFrame(slucka);
})();
})();
