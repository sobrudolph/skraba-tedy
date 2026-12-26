// 2D plošinovka: pohľad zboku, ulica s balkónmi, markízami, lešením a jamami.
// Životy, metre a fazuľky sú spoločné s 3D hrou (objekt G), tu je len svet zboku.
import * as T from 'three';
import { part as P, bakeGeo, meshOf, toonMat, flatMat, lineMat, G as Q } from './toon.js';
import { FAZ, roofGeo, ROOF } from './ulica.js';
import { pplCount } from './postavy.js';

const { PI, random, max, min, abs, sin } = Math, pick = a => a[random() * a.length | 0], K = '#1d1b1c';
const clamp = (v, a, b) => max(a, min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const SIR = 5.6, VYS = 11, M = .72, GRAV = 34, SKOK = 14.4, POL = .4; // šírka a výška domu, mierka postáv, fyzika
const VPRAVO = -PI / 2 - .6, VLAVO = PI / 2 + .6;

export function makePlosina(h) { // h: spojenie s hlavnou hrou
  const { tex, pan, skraba, pes, voditko, Z, take, vrat, povedz, padni, koniec, hlaska, pridaj, drz } = h;
  const scene = new T.Scene(); scene.background = new T.Color('#9adcf6');
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60), svetlo = new T.DirectionalLight('#fff6e0', .9); svetlo.position.set(-4, 7, 8); scene.add(svetlo, new T.AmbientLight('#ffffff', 2.45));
  const facMat = new T.MeshBasicMaterial({ map: tex }), fac = [0, 1, 2, 3].map(i => { const g = new T.PlaneGeometry(SIR, VYS), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setX(k, (i + .004 + u.getX(k) * .992) / 4); return g; });
  let D, W = 20, H = 11, stlp = false;

  /* ---------- pozadie ---------- */
  const dialka = new T.Group(), mraky = new T.Group(); scene.add(dialka, mraky);
  { const q = []; for (let i = 0; i < 24; i++) { const w = 2.4 + random() * 2, v = 6 + random() * 5, x = i * 3; q.push(P(Q.box, pick(['#b9e0ea', '#a8d3e2', '#c6e4d6']), [x, v / 2 - 1, 0], [0, 0, 0], [w, v + 2, .1], false), P(roofGeo, '#93bdd0', [x, v, 0], [0, 0, 0], [w + .4, 1.6, .1], false)); }
    for (const x of [0, 72]) { const m = new T.Mesh(bakeGeo(q).fill, flatMat); m.position.set(x, 0, -9); dialka.add(m); } }
  for (let i = 0; i < 8; i++) { const o = meshOf(bakeGeo([0, 1, 2].map(k => P(Q.lowball, '#fff', [(k - 1) * 1.3, k % 2 ? .4 : 0, 0], [0, 0, 0], [1.2, .75 + (k % 2) * .4, .3])))); o.position.set(i * 7, 8 + (i * 3.7) % 9, -12); mraky.add(o); }

  /* ---------- opakované diely ---------- */
  const bednaA = bakeGeo([P(Q.box, '#f0c820', [0, 0, 0], [0, 0, 0], [1.1, 1.1, .9]), P(Q.ball, '#b5452c', [.02, .16, .46], [0, 0, -.5], [.2, .24, .05], false), P(Q.ball, '#b5452c', [.02, -.17, .46], [0, 0, .5], [.2, .24, .05], false)]);
  const bednaB = bakeGeo([P(Q.box, '#b9a98c', [0, 0, 0], [0, 0, 0], [1.1, 1.1, .9])]);
  const pradlo = bakeGeo([...[-1.5, 1.5].map(x => P(Q.cyl, '#8a5a35', [x, 1.35, 0], [0, 0, 0], [.09, 2.7, .09])), P(Q.cyl, '#f4f1e4', [0, 2.5, 0], [0, 0, PI / 2], [.03, 3, .03]), ...[['#e0523f', .7], ['#fff', .85], ['#4aa3c7', .7]].map(([c, w], i) => P(Q.box, c, [-.95 + i * .95, 1.87, 0], [0, 0, (i - 1) * .05], [w, 1.2, .08]))]);
  const debna = bakeGeo([P(Q.box, '#d3a467', [0, .6, 0], [0, 0, 0], [1.2, 1.2, 1]), P(Q.box, '#f3e3b8', [0, .6, .5], [0, 0, 0], [.2, 1.2, .04], false), P(Q.box, '#b9884f', [0, 1.02, .5], [0, 0, 0], [1.2, .06, .03], false)]);
  const terc = new T.Mesh(new T.BoxGeometry(1.5, .14, .1), new T.MeshBasicMaterial({ color: '#e0352b' })); terc.position.z = 1.2; scene.add(terc);
  const NF = 220, fz = [[FAZ.fill, toonMat], [FAZ.line, lineMat]].map(([a, m]) => { const q = new T.InstancedMesh(a, m, NF); q.frustumCulled = false; scene.add(q); return q; });

  /* ---------- stavanie ulice ---------- */
  const plosina = (k, x0, x1, y, o = {}) => { const s = { x0, x1, y0: y - .2, y1: y, jedno: 1, v: 0, ...o }; k.sol.push(s); return s; };
  const fazulky = (k, x, y, n, krok = 1.05, obluk = 0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) * 2 - 1 : 0; k.faz.push({ x: x + (i - (n - 1) / 2) * krok, y: y + obluk * (1 - t * t) }); } };
  function vec(k, kind, x, o = {}) { // osoba, auto, zábrana...
    const e = Object.assign(take(kind), { x, y: 0, v: 0, hit: 0, said: 0, ph: random() * 6, let: 0, odlet: 0, mier: .8 }, o); e.obal = new T.Group(); e.obal.scale.setScalar(e.mier); e.obal.add(e.root);
    e.root.position.set(0, 0, 0); e.root.rotation.set(0, o.ry || 0, 0); e.root.visible = true; if (e.ped) e.m.fall(0); e.obal.position.set(x, 0, o.z || 0); scene.add(e.obal); k.ents.push(e); return e;
  }
  function auto(k, x, v) {
    const van = !v && random() < .3, e = vec(k, van ? 'dodavka' : 'auto', x, { v, ry: PI / 2, z: v ? .9 : -1.2, mier: .85 }), w = van ? 2 : 1.7;
    e.sol = { x0: x - w, x1: x + w, y0: 0, y1: van ? 2.35 : 1.38, v, w, e }; k.sol.push(e.sol); return e;
  }
  function kus(sirka) {
    const k = { x0: D.kon, x1: D.kon + sirka, root: new T.Group(), sol: [], ents: [], faz: [], gee: [] }; D.kon = k.x1; scene.add(k.root); D.kusy.push(k); return k;
  }
  function hotovo(k, casti) { const b = bakeGeo(casti); k.gee.push(b.fill); k.root.add(new T.Mesh(b.fill, toonMat)); if (b.line) { k.gee.push(b.line); k.root.add(new T.Mesh(b.line, lineMat)); } }
  function jama(sirka) {
    const k = kus(sirka), x = (k.x0 + k.x1) / 2; k.jama = 1;
    hotovo(k, [P(Q.box, '#7a573c', [x, -6.3, -3], [0, 0, 0], [sirka, 12, .1], false), P(Q.box, '#5fb0d8', [x, -7.6, -1.5], [0, 0, 0], [sirka, 10, .1], false), P(Q.box, '#bfe6f5', [x, -2.65, -1.4], [0, 0, 0], [sirka, .12, .1], false),
      ...[k.x0, k.x1].map(q => P(Q.box, K, [q, -6, 1.02], [0, 0, 0], [.1, 12, .05], false))]);
    fazulky(k, x, 2, 4, 1.05, 1.1); D.odJamy = 0;
  }
  function dom(prazdny) {
    let i; do i = random() * 4 | 0; while (i === D.dom); D.dom = i; const k = kus(SIR), x0 = k.x0, x = x0 + SIR / 2, q = [];
    const m = new T.Mesh(fac[i], facMat); m.position.set(x, VYS / 2, -4); k.root.add(m);
    q.push(P(roofGeo, pick(ROOF), [x, VYS, -4.4], [0, 0, 0], [SIR + .5, 2.2 + random() * 1.4, .5]), P(Q.box, '#a5563f', [x + 1.5, VYS + 1.8, -4.9], [0, 0, 0], [.7, 2, .4]), ...[x0, k.x1].map(a => P(Q.box, K, [a, VYS / 2, -3.95], [0, 0, 0], [.1, VYS, .05], false)));
    // chodník a zem pod ním
    q.push(P(Q.box, '#d9cdb4', [x, -.22, -1.5], [0, 0, 0], [SIR, .44, 5]), P(Q.box, '#b98a5e', [x, -6.45, -1.5], [0, 0, 0], [SIR, 12, 4.9], false));
    for (let n = 0; n < 5; n++) q.push(P(Q.lowball, pick(['#a37549', '#cfa274', '#8f8a86']), [x0 + .7 + random() * 4.2, -1.1 - random() * 6, .96], [0, 0, random()], [.22 + random() * .25, .16 + random() * .12, .05], false));
    if (random() < .3) q.push(P(Q.cyl, '#7d9aa8', [x, -1.5, .9], [0, 0, PI / 2], [.24, SIR, .1], false), P(Q.cyl, '#5f7f8e', [x + 1, -1.5, .95], [0, 0, PI / 2], [.32, .3, .1], false));
    const t = clamp(h.G.spolu / 1800, 0, 1), po = D.odJamy === 0; let co = 'nic';
    if (!prazdny) {
      D.odPsa++; const r = random();
      if (D.odPsa > 22 && !po) { co = 'pes'; D.odPsa = 0; }
      else if (po) co = r < .3 ? 'debna' : 'nic';
      else co = r < .24 + t * .06 ? 'clovek' : r < .4 ? 'auto' : r < .5 ? 'debna' : r < .7 + t * .1 ? 'zabrana' : r < .84 + t * .06 && i > 1 ? 'pradlo' : 'nic';
      if (co === D.co && co !== 'nic') co = 'nic';
    }
    D.co = co; D.odJamy++;
    // plošiny presne tam, kde sú na dome nakreslené
    if (i === 3) for (const y of [4.02, 7.33]) for (const [a, b] of [[.1, .43], [.567, .906]]) { plosina(k, x0 + a * SIR, x0 + b * SIR, y); q.push(P(Q.box, '#e9dfce', [x0 + (a + b) / 2 * SIR, y - .12, -3.4], [0, 0, 0], [(b - a) * SIR, .24, .9])); if (random() < .75) fazulky(k, x0 + (a + b) / 2 * SIR, y + .8, 2, 1.05); }
    if (i === 2) { const g = new T.Group(); g.position.set(x, 3.72, -3.2); const bb = bakeGeo([...Array(8)].map((_, n) => P(Q.box, n % 2 ? '#fff' : '#e0523f', [-2.1 + n * .6, -.12, 0], [0, 0, 0], [.6, .26, .9]))); k.gee.push(bb.fill, bb.line); g.add(new T.Mesh(bb.fill, toonMat), new T.Mesh(bb.line, lineMat)); k.root.add(g); plosina(k, x0 + .07 * SIR, x0 + .93 * SIR, 3.72, { pruzi: g }); fazulky(k, x, 6.4, 3, 1.05, .8); }
    if (i === 1 && !prazdny && random() < .7) { const dve = random() < .6; for (const y of dve ? [2.75, 5.5] : [2.75]) { plosina(k, x - 2.2, x + 2.2, y); q.push(P(Q.box, '#c99a5b', [x, y - .11, -2.4], [0, 0, 0], [4.4, .22, 1.2])); fazulky(k, x, y + .8, 4, 1.05); } for (const a of [-2, 2]) q.push(P(Q.cyl, '#8d9498', [x + a, dve ? 3.2 : 1.9, -2.6], [0, 0, 0], [.07, dve ? 6.4 : 3.8, .07])); }
    if (i === 0 && !prazdny && !['auto', 'debna', 'pradlo'].includes(co)) { const n = random() < .5 ? 3 : 2, z = random() * n | 0; for (let b = 0; b < n; b++) { const bx = x + (b - (n - 1) / 2) * 1.1, plna = b === z || random() < .25, g = new T.Group(); g.position.set(bx, 4.4, 0); g.add(new T.Mesh((plna ? bednaA : bednaB).fill, toonMat), new T.Mesh(bednaA.line, lineMat)); k.root.add(g); k.sol.push({ x0: bx - .55, x1: bx + .55, y0: 3.85, y1: 4.95, v: 0, bedna: g, plna }); } }
    // čo stojí na chodníku
    if (co === 'clovek') { vec(k, 'clovek' + (random() * pplCount | 0), x + .8, { v: -1.3, stred: x, dosah: 1.9 }); if (t > .5 && random() < .4) vec(k, 'clovek' + (random() * pplCount | 0), x - .8, { v: 1.1, stred: x, dosah: 1.9 }); }
    else if (co === 'auto') { auto(k, x, 0); fazulky(k, x, 2.6, 3); }
    else if (co === 'zabrana') { const d = pick(['zabrana', 'kuzele', 'hydrant', 'kos']); vec(k, d, x); fazulky(k, x, 1.7, 5, 1.05, 1.1); }
    else if (co === 'debna') { const s = random() < .5; for (const [a, b] of s ? [[0, 0], [1.2, 0], [1.2, 1.2]] : [[0, 0]]) { const o = meshOf(debna); o.position.set(x - .6 + a, b, 0); k.root.add(o); k.sol.push({ x0: x - 1.2 + a, x1: x + a, y0: b, y1: b + 1.2, v: 0 }); } fazulky(k, x, s ? 3.4 : 2.1, 3); }
    else if (co === 'pradlo') { const o = meshOf(pradlo); o.position.set(x, 0, 0); k.root.add(o); k.pradlo = { x0: x - 1.4, x1: x + 1.4, y0: 1.22, y1: 2.45 }; fazulky(k, x, .5, 4); }
    else if (co === 'pes') vec(k, 'pomocnik', x, { ry: VPRAVO, mier: .75 });
    else if (random() < .6) fazulky(k, x, .9, 4);
    hotovo(k, q); return k;
  }
  function dalsi() {
    const t = clamp(h.G.spolu / 1800, 0, 1);
    if (D.chysta) { D.chysta = 0; jama(2.6 + random() * (1.1 + t * 1.3)); return; } // pred jamou je vždy voľný rozbeh
    if (D.kusy.length > 3 && D.odJamy > 1 && random() < .28 + t * .2) { dom(true); D.chysta = 1; } else dom(D.kon < 12);
  }
  function zrusKus(k) { scene.remove(k.root); for (const g of k.gee) g.dispose(); for (const e of k.ents) if (!e.vDave) uvolni(e); }
  function uvolni(e) { e.obal.removeFromParent(); vrat(e); }

  /* ---------- otázky na svet ---------- */
  const zemJe = x => !D.kusy.some(k => k.jama && x > k.x0 && x < k.x1);
  const vsetky = function* () { for (const k of D.kusy) yield* k.sol; };
  function nadvih(x, bezVeci) { // o koľko musí Škraba alebo auto nadskočiť
    let y = 0; for (const k of D.kusy) {
      if (k.jama && x > k.x0 - 1.2 && x < k.x1 + 1.2) { const t = (x - k.x0 + 1.2) / (k.x1 - k.x0 + 2.4); y = max(y, 1.7 * 4 * t * (1 - t)); }
      if (!bezVeci) for (const e of k.ents) if (!e.sol && !e.dog && !e.hit && !(e.let > 0)) { const d = abs(e.x - x); if (d < 2) y = max(y, (e.ped ? 2.1 : 1.1) * min(1, 2 - d)); }
    } return y;
  }
  const mozeTah = () => D.zem && D.y === 0 && !D.kusy.some(k => (k.jama && k.x1 > D.x - 1.5 && k.x0 < D.x + 4) || k.ents.some(e => !e.hit && abs(e.x - D.x - 1) < 3.5) || k.pradlo && abs((k.pradlo.x0 + k.pradlo.x1) / 2 - D.x) < 4 || k.sol.some(s => !s.jedno && !s.bedna && s.x1 > D.x - 1 && s.x0 < D.x + 3.5));

  /* ---------- ovládanie ---------- */
  function skoc() { D.buf = .13; } function dole() {
    if (h.G.fall > 0) return; if (!D.zem) { D.vy = min(D.vy, -15); D.chceS = 1; return; }
    if (D.na?.jedno && D.y > .5) { D.prepad = D.na; D.y -= .05; D.zem = false; D.na = null; return; } D.sl = .7; Z.smyk();
  }
  function odraz(v) { D.vy = v; D.zem = false; D.na = null; D.coy = 0; D.buf = 0; D.sl = 0; }
  function ublizi(e, vJame) { if (h.G.fall > 0 || h.G.safe > 0 && !vJame || h.G.tah) return; const v = e?.v; padni(e); if (e?.sol) { e.v = v; e.hit = 0; } D.vx = 0; D.sl = 0; D.vJame = vJame; if (!vJame) D.vy = 0; }

  /* ---------- krok ---------- */
  function hrac(dt) {
    const G = h.G; D.na && (D.x += D.na.v * dt);
    if (G.fall > 0) {
      G.fall -= dt; if (D.vJame) { D.y -= 9 * dt; if (G.fall < 1) { D.vJame = 0; D.x = D.bezp; D.y = 0; D.vy = 0; D.zem = true; D.na = null; } } else if (!D.zem) pad(dt, 0);
      if (G.fall <= 0) { if (G.zivoty <= 0) return koniec(); G.safe = 2.4; } return;
    }
    const tah = !!G.tah, smer = tah ? 0 : (drz.R ? 1 : 0) - (drz.L ? 1 : 0), rych = min(8.2 + G.spolu / 700, 10.8) * (G.boost > 0 ? 1.3 : 1); if (smer) D.smer = smer;
    let kryt = false; for (const k of D.kusy) if (k.pradlo && D.x + POL > k.pradlo.x0 && D.x - POL < k.pradlo.x1) kryt = true;
    if (D.sl > 0) { D.sl -= dt; if (D.sl <= 0 && kryt && D.zem) D.sl = .06; } // pod prádlom sa nezdvihne
    D.vx = damp(D.vx, D.sl > 0 ? D.smer * max(rych * .95, 7) : smer * rych, D.zem ? 11 : 6.5, dt); if (tah) D.vx = 0;
    if (D.buf > 0) { D.buf -= dt; if (D.coy > 0 && !(kryt && D.sl > 0)) { odraz(SKOK); Z.skok(); D.drzi = 1; } } D.coy = D.zem ? .1 : D.coy - dt;
    if (D.drzi && !drz.U && D.vy > 5) { D.vy *= .5; D.drzi = 0; } if (D.vy <= 0) D.drzi = 0;
    pad(dt, D.vx * dt);
    const d = D.x - D.naj; if (d > 0) { D.naj = D.x; G.spolu += d; G.bez += d; G.naj = max(G.naj, G.bez); }
    if (D.y < -2.6 && !D.vJame) { G.safe = 0; Z.rana(); const j = D.kusy.find(k => k.jama && D.x > k.x0 && D.x < k.x1); if (j) D.bezp = j.x0 - 3.4; ublizi(null, 1); }
    if (D.zem && !D.na && zemJe(D.x - 1.1) && zemJe(D.x + 3.2)) D.bezp = D.x;
  }
  function pad(dt, dx) { // pohyb a narážanie
    const vys = D.sl > 0 ? 1 : 2.25, y = D.y; let x = max(D.x + dx, D.kusy[0].x0 + 1);
    for (const s of vsetky()) if (!s.jedno && !s.bedna && s !== D.na && y + .06 < s.y1 && y + vys > s.y0 && x + POL > s.x0 && x - POL < s.x1) {
      if (y > s.y1 - .35 && D.vy <= 0) { D.y = s.y1; D.na = s; D.zem = true; D.vy = 0; continue; } // na hranu ešte vylezie
      if (abs(s.v) > 1 && h.G.boost <= 0) ublizi(s.e); x = D.x < (s.x0 + s.x1) / 2 ? min(x, s.x0 - POL) : max(x, s.x1 + POL); D.vx = 0;
    }
    if (D.y < -.4) for (const k of D.kusy) if (k.jama && x > k.x0 - 1 && x < k.x1 + 1) x = clamp(x, k.x0 + POL, k.x1 - POL);
    D.x = x; const bolo = D.zem;
    if (D.na && (x + POL < D.na.x0 || x - POL > D.na.x1)) { D.na = null; D.zem = false; } if (D.na) { D.y = D.na.y1; return; }
    if (D.zem && zemJe(x)) { D.y = 0; return; } D.zem = false;
    const pred = D.y; D.vy = max(D.vy - GRAV * dt, -24); D.y += D.vy * dt; if (D.prepad && D.y < D.prepad.y0 - .3) D.prepad = null;
    let dop = null;
    if (D.vy <= 0) {
      for (const s of vsetky()) if (s !== D.prepad && x + POL * .8 > s.x0 && x - POL * .8 < s.x1 && pred >= s.y1 - .12 && D.y <= s.y1 && (!dop || s.y1 > dop.y1)) dop = s;
      if (dop?.pruzi) { D.y = dop.y1; odraz(drz.U ? 19.5 : 16.5); D.pruz = { g: dop.pruzi, t: .4 }; Z.skok(); Z.tuk(); return; }
      if (dop) { D.y = dop.y1; D.na = dop; } else if (D.y <= 0 && pred > -.5 && zemJe(x)) { D.y = 0; dop = 1; }
      if (dop) { D.zem = true; D.vy = 0; D.prepad = null; if (!bolo) Z.krok(); if (D.chceS) { D.chceS = 0; if (D.y === 0) { D.sl = .6; Z.smyk(); } } }
    } else for (const s of vsetky()) if (!s.jedno && x + POL * .7 > s.x0 && x - POL * .7 < s.x1 && pred + vys <= s.y0 + .1 && D.y + vys >= s.y0) {
      D.y = s.y0 - vys; D.vy = -2; Z.tuk(); if (s.bedna) { s.puk = .2; if (s.plna) { s.plna = 0; s.bedna.children[0].geometry = bednaB.fill; pridaj(5); Z.bonus(); D.vyskoc.push(...[-1, 0, 1].map(q => ({ x: (s.x0 + s.x1) / 2, y: s.y1, vx: q * 2, vy: 9, t: .6 }))); } } break;
    }
  }
  function veci(dt, cas) {
    const G = h.G, vys = D.sl > 0 ? 1 : 2.25, moze = G.fall <= 0 && !G.tah;
    for (const k of D.kusy) {
      const p = k.pradlo; if (p && moze && D.x + POL * .7 > p.x0 && D.x - POL * .7 < p.x1 && D.y + vys > p.y0 && D.y < p.y1 - .3 && G.boost <= 0) ublizi(null);
      for (const s of k.sol) if (s.puk > 0) { s.puk -= dt; s.bedna.position.y = 4.4 + max(0, sin(s.puk / .2 * PI)) * .3; }
      for (const e of k.ents) {
        if (e.vDave) continue;
        if (e.odlet) { e.odlet += dt; e.obal.position.x += 9 * dt; e.obal.position.y += (9 - e.odlet * 24) * dt; e.obal.rotation.z -= 9 * dt; if (e.odlet > 1.4) e.obal.visible = false; continue; }
        if (e.let > 0) { e.let -= dt; const t = max(0, e.let / .9); e.obal.position.set(e.x + (e.ox - e.x) * t, 4 * t * (1 - t) * 2.6 + e.oy * t, 0); e.obal.rotation.z += 9 * dt; if (e.let <= 0) { e.obal.position.y = 0; e.obal.rotation.z = 0; terc.visible = false; Z.rana(); } continue; }
        if (e.sol && e.v) { // idúce auto: jamy preskočí, pred prekážkou zastane
          e.x += e.v * dt; if (!e.said && e.x - D.x < 13) { e.said = 1; Z.trub(); }
          let hop = nadvih(e.x, true); for (const s of vsetky()) if (s !== e.sol && !s.jedno && !s.bedna && !s.v) { const d = max(s.x0 - e.x, e.x - s.x1) - e.sol.w, q = clamp(1 - d / 1.8, 0, 1); hop = max(hop, (s.y1 + .15) * q * (2 - q)); } // debny aj stojace autá kreslene preskočí
          for (const o of D.kusy) for (const q of o.ents) if (q !== e && !q.sol && !q.dog && !q.ped && !q.hit && !q.let && abs(q.x - e.x) < 2) { q.hit = 1; q.odlet = .01; Z.rana(); }
          e.y = hop; Object.assign(e.sol, { x0: e.x - e.sol.w, x1: e.x + e.sol.w, y0: e.y, y1: e.y + 1.38, v: e.v }); e.obal.position.set(e.x, e.y, .9); continue;
        }
        if (e.sol) continue;
        if (e.dog) { e.m.pose(0, cas, 0, max(0, sin(cas * 9))); e.obal.position.y = abs(sin(cas * 6)) * .2; }
        if (e.ped) {
          if (e.said > 0) e.said -= dt; if (e.hit) { e.hit = min(e.hit + dt, 9); e.m.fall(max(0, 1 - (e.hit - 1.6) * 2)); } else { e.x += e.v * dt; if (abs(e.x - e.stred) > e.dosah) { e.v = -e.v; e.x = e.stred + Math.sign(e.x - e.stred) * e.dosah; } e.ph += dt * 6; e.m.pose(e.ph, e.said > 0, cas); }
          e.root.rotation.y = e.v < 0 ? VLAVO : VPRAVO; e.obal.position.x = e.x; if (!e.said && !e.hit && abs(e.x - D.x) < 3) { e.said = 1.6; Z.hromzi(.7); povedz(e.root, pick(h.HROM), 2.5); }
        }
        if (!moze || e.hit) continue; const w = e.ped ? .3 : e.dog ? 1 : e.hw * .72, v = e.ped ? 1.85 : e.dog ? 1.8 : e.h * .72; if (abs(e.x - D.x) > w + POL * .8 || D.y > v || D.y + vys < 0) continue;
        if (e.dog) { e.hit = 1; e.obal.visible = false; G.boost = 8; Z.bonus(); Z.haf(1); hlaska('Pes ťahá! Všetko rozráža!'); }
        else if (e.ped && D.vy < 0 && D.y > .5) { D.y = v; odraz(drz.U ? 15 : 11.5); e.hit = 1; doDavu(e); pridaj(3); Z.tuk(); }
        else if (G.boost > 0) { if (!e.ped) { e.hit = 1; e.odlet = .01; Z.rana(); } }
        else if (G.safe <= 0) ublizi(e);
      }
      for (const f of k.faz) if (!f.z && G.fall <= 0 && abs(f.x - D.x) < .85 && f.y > D.y - .4 && f.y < D.y + vys + .4) { f.z = 1; Z.fazula(G.seria++); G.serT = 1; if (!G.tah) pridaj(1); }
    }
    if (G.serT > 0) G.serT -= dt; else G.seria = 0;
    if (D.pruz) { D.pruz.t -= dt; D.pruz.g.scale.y = 1 + sin(D.pruz.t * 30) * max(0, D.pruz.t) * 3; if (D.pruz.t <= 0) { D.pruz.g.scale.y = 1; D.pruz = null; } }
  }
  // komu Fazuľka skočí na hlavu, ten sa pridá do nahnevaného davu za ním
  function doDavu(e) { const G = h.G; Z.hromzi(1); povedz(e.root, pick(h.HROM), 2.4, 1.5); if (G.dav.length >= 6) return; e.vDave = 1; e.hit = 0; e.m.fall(0); e.back = 1.7 + G.dav.length * 1.05; G.dav.push(e); if (G.dav.length % 2 === 0) hlaska('Dav hromží! Fazuľky ×' + h.nas()); }
  function dav(dt, cas) {
    const st = D.stopa, l = st[st.length - 1]; if (h.G.fall <= 0 && (!l || Math.hypot(l.x - D.x, l.y - D.y) > .3)) { st.push({ x: D.x, y: max(D.y, 0) }); if (st.length > 60) st.shift(); }
    for (const e of h.G.dav) { const q = st[max(0, st.length - 1 - (e.back / .3 | 0))], p = e.obal.position, dx = q.x - p.x; p.x = damp(p.x, q.x, 8, dt); p.y = damp(p.y, q.y, 10, dt); p.z = -.3 - e.back * .05; if (abs(dx) > .05) e.root.rotation.y = dx < 0 ? VLAVO : VPRAVO; e.m.pose(abs(dx) > .1 ? cas * 14 + e.back * 3 : 0, true, cas + e.back); }
  }
  function macka(dt, cas) { // vždy v obraze, nikdy ju nechytí
    const G = h.G, roz = stlp ? [3.2, 5.2] : [4, 7.5]; let c = D.x + (G.tah ? 1.35 : clamp(D.cx - D.x, ...roz)); if (!G.tah && D.vx > 2) c = D.x + roz[1]; if (abs(D.vx) < 2 && !G.tah) for (const k of D.kusy) if (k.jama && c > k.x0 - .8 && c < k.x1 + .8) c = k.x1 + .9;
    const pr = D.cx; D.cx = damp(D.cx, c, 5, dt); if (!G.tah) D.cx = max(D.cx, D.x + 2.5); const v = (D.cx - pr) / dt; D.cv = damp(D.cv, v, 9, dt);
    let y = G.tah ? 0 : nadvih(D.cx); if (!G.tah) for (const s of vsetky()) if (!s.bedna && D.cx > s.x0 - .9 && D.cx < s.x1 + .9 && s.y1 <= max(D.y + 1, 2.5)) y = max(y, s.y1);
    y = max(y, D.y - 4.5); D.cy = damp(D.cy, y, 11, dt); D.cPh += abs(D.cv) * dt * 1.5; const beh = clamp(abs(D.cv) / 6, 0, 1), stoji = beh < .15; D.cr = damp(D.cr, stoji || D.cv < -.5 || G.tah ? VLAVO : VPRAVO, 9, dt);
    skraba.root.position.set(D.cx + (G.tah ? sin(cas * 21) * .1 : 0), D.cy + (stoji ? abs(sin(cas * 6)) * .14 : 0), -.4); skraba.root.rotation.set(0, D.cr, 0); skraba.pose(D.cPh, cas, max(beh, .06), stoji ? 0 : (cas % 4.2 < 1.4 ? 1 : 0));
    if (random() < dt * .13) Z.mnau(); if (G.fall > 0 && G.fall < 1.1 && !G.smiech) { G.smiech = 1; povedz(skraba.root, pick(['Mňau-ha-ha!', 'Nechytíš ma!', 'Tedy je môj!']), 2.6, 1.4); Z.mnau(); } if (G.fall <= 0) G.smiech = 0;
    // hádže veci pod nohy
    if ((D.hodT -= dt) < 0 && G.fall <= 0 && !G.tah && G.safe <= 0 && D.vx > 4 && D.zem) {
      const x = D.x + D.vx * 1.15, k = D.kusy.find(k => x > k.x0 && x < k.x1); D.hodT = .4;
      if (k && !k.jama && !k.pradlo && zemJe(x + 5) && zemJe(x + 3) && zemJe(x - 2.5) && !D.kusy.some(q => q.ents.some(e => abs(e.x - x) < 3) || q.sol.some(s => !s.jedno && !s.bedna && s.x1 > x - 2.5 && s.x0 < x + 2.5))) {
        D.hodT = max(4, 8 - G.spolu / 700) + random() * 3; vec(k, pick(['supka', 'supka', 'kos']), x, { let: .9, ox: D.cx, oy: D.cy + 1 }); terc.position.x = x; terc.visible = true; Z.hod(); povedz(skraba.root, pick(['Chytaj!', 'Na, tu máš!', 'Hopsa!', 'Šmyk-šmyk!']), 2.6, 1.2);
      }
    }
    if (terc.visible) terc.scale.x = .8 + abs(sin(cas * 14)) * .4;
    // občas ide oproti auto, dá sa naň vyskočiť
    if (D.vx > 3 && (D.autoT -= dt) < 0 && !G.tah && G.fall <= 0) { const x = D.x + W * .7 + 8, k = D.kusy.find(k => x > k.x0 && x < k.x1); if (k && !k.jama) { D.autoT = 11 + random() * 8; D.auto = auto(k, x, -5.5 - random() * 2); } }
  }
  const ruka = new T.Vector3(), krk = new T.Vector3();
  function kresli(dt, cas) {
    const G = h.G, r = pan.root; D.ph += abs(D.vx) * dt * 1.15; if (D.zem && D.sl <= 0 && abs(D.vx) > 2 && (D.kr -= dt) < 0) { D.kr = .28; Z.krok(); }
    D.r = damp(D.r, D.smer < 0 ? VLAVO : VPRAVO, 14, dt); r.position.set(D.x, D.y, .4); r.rotation.set(0, D.r, 0);
    if (G.fall > 0) pan.fall(G.zivoty > 0 ? 1 - G.fall / 1.7 : min(.7, 1 - G.fall / 1.7)); else if (D.sl > 0) pan.slide(); else if (!D.zem) pan.jump(); else pan.run(D.ph, clamp(abs(D.vx) / 8, .06, 1)); r.visible = !(G.safe > 0 && sin(cas * 34) > .35 && !G.tah);
    const b = G.boost > 0; pes.root.visible = voditko.visible = b;
    if (b) {
      const px = D.x + D.smer * 1.7; pes.root.position.set(px, damp(pes.root.position.y, zemJe(px) || D.y > .2 ? max(D.y, 0) : .6, 12, dt), .7); pes.root.rotation.set(0, D.r, 0); pes.pose(cas * 17, cas, 1, max(0, sin(cas * 7)) * .8);
      r.updateMatrixWorld(true); pes.root.updateMatrixWorld(true); ruka.set(.3, 1.5, -.75).applyMatrix4(r.matrixWorld); pes.neck.getWorldPosition(krk); voditko.position.lerpVectors(ruka, krk, .5); voditko.scale.z = ruka.distanceTo(krk); voditko.lookAt(krk); if (random() < dt * .5) Z.haf(.5);
    }
    let n = 0; const da = (x, y, a) => { if (n >= NF) return; fm.compose(fv.set(x, y, .2), fq.setFromAxisAngle(HORE, a), fs.setScalar(.78)); fz[0].setMatrixAt(n, fm); fz[1].setMatrixAt(n++, fm); };
    for (const k of D.kusy) if (k.x1 > D.kx - W * .6 && k.x0 < D.kx + W * .6) for (const f of k.faz) if (!f.z) da(f.x, f.y + sin(cas * 4 + f.x) * .07, sin(cas * 3 + f.x) * .6);
    D.vyskoc = D.vyskoc.filter(f => { f.t -= dt; f.vy -= 26 * dt; f.x += f.vx * dt; f.y += f.vy * dt; da(f.x, f.y, 0); return f.t > 0; }); for (const q of fz) { q.count = n; q.instanceMatrix.needsUpdate = true; }
  }
  const fm = new T.Matrix4(), fq = new T.Quaternion(), fv = new T.Vector3(), fs = new T.Vector3(), HORE = new T.Vector3(0, 1, 0);
  function kamera(dt) {
    const G = h.G, zaklad = H * (stlp ? .16 : .29); let x = D.x + (stlp ? W * .235 : W * .18); x = max(x, D.cx + 1.5 - W / 2); D.kx = damp(D.kx, x, 9, dt); const vyska = max(0, D.y + 4.6 - (zaklad + H / 2)); D.ky = damp(D.ky, zaklad + vyska, 5, dt); D.z = damp(D.z, G.tah ? 1.3 : 1, 5, dt);
    const t = G.shake > 0 ? G.shake * .5 : 0; cam.position.set(D.kx + (random() - .5) * t, D.ky + (random() - .5) * t, 14); if (cam.zoom !== D.z) { cam.zoom = D.z; cam.updateProjectionMatrix(); }
    const pd = D.kx * .55; dialka.position.x = pd + Math.floor((D.kx - pd) / 72) * 72; dialka.children.forEach((m, i) => m.position.x = i * 72 - 36 * 0); if (D.kx - dialka.position.x < 14) dialka.children[1].position.x = -72;
    mraky.children.forEach((m, i) => { m.position.x = D.kx - 28 + ((i * 7 - D.kx * .15) % 56 + 56) % 56; });
  }
  function krok(dt, cas) {
    const G = h.G; if (G.boost > 0) G.boost -= dt; if (G.safe > 0) G.safe -= dt; if (G.shake > 0) G.shake -= dt;
    while (D.kon < D.x + 40) dalsi(); while (D.kusy[0].x1 < D.x - 24) { const k = D.kusy.shift(); if (D.auto && k.ents.includes(D.auto)) D.auto = null; zrusKus(k); }
    hrac(dt); if (G.fall <= 0 && G.zivoty <= 0) return; veci(dt, cas); h.tahanie(dt); macka(dt, cas); dav(dt, cas); kresli(dt, cas); kamera(dt);
  }
  function size() { const r = innerWidth / innerHeight; stlp = r < 1; H = max(11.5, 10.6 / r); W = H * r; Object.assign(cam, { left: -W / 2, right: W / 2, top: H / 2, bottom: -H / 2 }); cam.updateProjectionMatrix(); }
  function koniecSveta() { if (D) { for (const k of D.kusy) zrusKus(k); D = null; } terc.visible = false; }
  function start() {
    koniecSveta(); size(); D = { x: 3, y: 0, vx: 0, vy: 0, zem: true, na: null, sl: 0, buf: 0, coy: 0, smer: 1, naj: 3, bezp: 3, ph: 0, r: VPRAVO, kr: 0, cx: 9, cy: 0, cv: 0, cPh: 0, cr: VPRAVO, hodT: 9, autoT: 14, kon: -11.2, kusy: [], odJamy: 3, odPsa: 12, stopa: [], vyskoc: [], kx: 5, ky: H * .2, z: 1 };
    for (const o of [pan, skraba, pes]) { scene.add(o.root); o.root.scale.setScalar(M); } scene.add(voditko);
  }
  function rada() { // čo práve stlačiť
    if (h.G.fall > 0 || h.G.tah) return ['', '']; for (const k of D.kusy) {
      if (k.pradlo && D.y < 1 && D.sl <= 0 && h.G.boost <= 0) { const d = k.pradlo.x0 - D.x; if (d > 0 && d < 6.5) return ['Popod prádlo: Šmyk ↓', d < 3.2 ? 'D' : '']; }
      if (k.jama && D.zem && D.y === 0) { const d = k.x0 - D.x; if (d > 0 && d < 5 && h.G.spolu < 250) return ['Preskoč jamu: Skok ↑', d < 1.8 ? 'U' : '']; }
    } return ['', ''];
  }
  const vystraha = () => { const a = D.auto; return !!a?.v && a.x - a.sol.w > D.kx + W / 2 && a.x - D.kx < W / 2 + 9; };
  return { scene, cam, krok, start, koniecSveta, size, skoc, dole, mozeTah, rada, vystraha, get D() { return D; } };
}
