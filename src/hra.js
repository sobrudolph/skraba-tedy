import * as T from 'three';
import { makePan, makeSkraba, makePes, makeClovek, pplCount } from './postavy.js';
import { LANES, SPEC, makeStreets, cloneChunk, makeClouds, shadow, FAZ } from './ulica.js';
import { zdielaj, toonMat, lineMat } from './toon.js';
import { Z, zapni, stlm, spi, hudba } from './zvuk.js';
import { makePlosina } from './plosina.js';
import fasady from './fasady.jpg';

const { PI, random, max, min, abs, sin, cos } = Math, $ = i => document.getElementById(i), pick = a => a[random() * a.length | 0];
const clamp = (v, a, b) => max(a, min(b, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), wrap = a => Math.atan2(sin(a), cos(a));

/* ---------- scéna ---------- */
const SKY = '#8fd4f4', renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
const scene = new T.Scene(); scene.background = new T.Color(SKY); scene.fog = new T.Fog(SKY, 65, 150);
const cam = new T.PerspectiveCamera(60, 1, .3, 320), sun = new T.DirectionalLight('#fff6e0', 1.9); sun.position.set(-4, 9, 5);
scene.add(sun, new T.AmbientLight('#eef4ff', 1.75));
const grass = new T.Mesh(new T.CircleGeometry(260, 32).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#9ccf74' })); grass.position.y = -.25; scene.add(grass);
const clouds = makeClouds(); scene.add(clouds);
function size() {
  const w = innerWidth, h = innerHeight, r = w / h; renderer.setPixelRatio(min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
  cam.aspect = r; cam.fov = r < .7 ? 76 : r < 1.1 ? 68 : 56; cam.updateProjectionMatrix(); R?.size();
}
let R; addEventListener('resize', size); size(); // R: 2D plošinovka

const tex = new T.TextureLoader().load(fasady); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
const S = makeStreets(tex), pan = makePan(), skraba = makeSkraba(), pes = makePes();
for (const [o, a, b] of [[pan, .6, .6], [skraba, .75, 1.2], [pes, .5, .8]]) { const s = shadow(a, b); o.tien = s; scene.add(o.root, s); }
const voditko = new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 5).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#c4302b' })); scene.add(voditko);
const terc = new T.Mesh(new T.RingGeometry(.75, 1.1, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#e0352b', transparent: true, opacity: .9, depthWrite: false })); scene.add(terc); terc.visible = false; // kam dopadne vec od Škraby
const pas = new T.Mesh(new T.PlaneGeometry(2.7, 1).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: '#e0352b', transparent: true, opacity: .4, depthWrite: false })); scene.add(pas); pas.visible = false; // pruh, kde sa rúti auto odzadu
let rovina = false; try { rovina = localStorage.getItem('skraba-rezim') === '2d'; } catch { }
let spredu = true; try { spredu = localStorage.getItem('skraba-pohlad') !== 'zozadu'; } catch { }

/* ---------- bubliny s hromžením ---------- */
const HROM = ['Hej, pozor!', 'No dovoľte!', 'Kam sa ženiete?!', 'To je drzosť!', 'Moje nervy!', 'Spomaľte, človeče!', 'Au! Moja noha!', 'Neslýchané!'];
const btex = new Map();
function bubbleMat(txt) {
  if (!btex.has(txt)) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 176; const f = '700 50px "Comic Sans MS","Chalkboard SE","Comic Neue",cursive'; x.font = f;
    const w = min(490, x.measureText(txt).width + 56), l = (512 - w) / 2; x.lineWidth = 9; x.lineJoin = 'round'; x.fillStyle = '#fff'; x.strokeStyle = '#1d1b1c';
    x.beginPath(); x.moveTo(236, 120); x.lineTo(256, 168); x.lineTo(286, 120); x.closePath(); x.stroke(); x.beginPath(); x.roundRect(l, 10, w, 112, 40); x.stroke(); x.fill(); x.beginPath(); x.moveTo(240, 112); x.lineTo(257, 156); x.lineTo(281, 112); x.fill();
    x.fillStyle = '#1d1b1c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 68, 450);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; btex.set(txt, new T.SpriteMaterial({ map: t, depthTest: false, fog: false }));
  }
  return btex.get(txt);
}
const bubbles = Array.from({ length: 5 }, () => { const s = new T.Sprite(bubbleMat('Haf!')); s.visible = false; s.center.set(.5, 0); s.renderOrder = 9; scene.add(s); return { s, t: 0, obj: null, h: 2 }; });
function povedz(obj, txt, h = 2.5, t = 1.5) { const b = bubbles.find(b => b.obj === obj) || bubbles.reduce((a, b) => b.t < a.t ? b : a); b.obj = obj; b.t = t; b.h = h; b.s.material = bubbleMat(txt); b.s.visible = true; }

/* ---------- zásobník vecí na ulici ---------- */
const pool = {};
function take(kind) {
  const o = pool[kind]?.pop(); if (o) return o;
  if (kind.startsWith('clovek')) { const m = zdielaj(kind, () => makeClovek(+kind.slice(6))); m.root.add(shadow(.5, .5)); return { kind, root: m.root, m, hw: .4, hl: .4, h: 9, ped: 1 }; }
  if (kind === 'psik') { const c = pick(['#c98a4b', '#e9e2d4', '#8a7d78']), m = zdielaj('psik' + c, () => makePes(c, true)); return { kind, root: m.root, m, deco: 1 }; }
  if (kind === 'pomocnik') { const m = zdielaj('pomocnik', () => makePes()); m.root.add(shadow(.5, .8)); return { kind, root: m.root, m, hw: 1.1, hl: 1, h: 9, dog: 1 }; }
  return { kind, root: SPEC[kind].make(), ...SPEC[kind], veh: kind === 'auto' || kind === 'dodavka' };
}

/* ---------- úseky mesta ---------- */
// úsek: začína v strede križovatky (s=0) a končí v strede ďalšej (s=L)
const V = new T.Vector3();
function wpos(g, x, s, out = new T.Vector3()) { return out.set(g.x + cos(g.yaw) * x - sin(g.yaw) * s, 0, g.z - sin(g.yaw) * x - cos(g.yaw) * s); }
let G; // stav hry
function usek(x, z, yaw, prvy = false) {
  const st = prvy ? S.rovne[1] : pick(S.rovne), tee = !prvy && random() < .4, root = new T.Group(), g = { x, z, yaw, L: st.L, tee, root, ents: [], kids: null };
  root.position.set(x, 0, z); root.rotation.y = yaw; const a = cloneChunk(st.geo), b = cloneChunk(pick(tee ? S.tee : S.kriz)); b.position.z = -st.L; root.add(a, b);
  if (prvy) { const c = cloneChunk(S.tee[0]); c.rotation.y = PI; root.add(c); }
  scene.add(root); napln(g, prvy); fazule(g); return g;
}
function daj(g, kind, x, s, o = {}) {
  const e = take(kind); Object.assign(e, { x, s, v: 0, hit: 0, said: 0, ph: random() * 6, drive: 0 }, o); e.root.position.set(x, 0, -s); e.let = o.let || 0; e.odlet = 0; e.mal = 0; e.root.rotation.set(0, o.ry || 0, 0); e.root.visible = true;
  if (e.ped) { e.m.fall(0); if (abs(x) > 4.6) e.root.position.y = .12; } else if (abs(x) > 4.6) e.root.position.y = .12;
  g.root.add(e.root); g.ents.push(e); return e;
}
const osoba = (g, x, s) => { const v = pick([-1.5, 1.3, -1.2]); daj(g, 'clovek' + (random() * pplCount | 0), x, s, { v, ry: v < 0 ? PI : 0 }); };
function napln(g, prvy) {
  const m = G ? G.spolu : 0, tazke = clamp(m / 2500, 0, 1), krok = 14.5 + (G ? G.v : 12) * .5 - tazke * 2, protismer = random() < .8, sprava = !g.tee && random() < .4;
  let volny = 2, posl = 0; const riadky = [], fz = g.faz = [], volne = protismer ? (sprava ? [0, 2, 4] : [0, 2, 3, 4]) : (sprava ? [0, 1, 2, 4] : [0, 1, 2, 3, 4]);
  for (let s = prvy ? 38 : 30; s < g.L - 40; s += krok) {
    const kand = volne.filter(l => abs(l - volny) <= (volny === 0 || protismer ? 2 : 1)); volny = pick(kand.length ? kand : volne); riadky.push([s, volny]);
    const cez = riadky.length > 2 && riadky.length - posl > 2 && random() < .42, x0 = LANES[volny];
    if (cez) { // prekážka cez celú ulicu
      posl = riadky.length; const plot = !protismer && !sprava && random() < .55; daj(g, plot ? 'plot' : 'bielizen', 0, s);
      for (let i = -2; i <= 2; i++) fz.push({ x: x0, s: s + i * 1.7, y: plot ? 2.35 - i * i * .3 : .55 }); continue;
    }
    if (random() < .75) for (let i = -3; i < 3; i++) fz.push({ x: x0, s: s + i * 1.5, y: .85 });
    const p = .38 + tazke * .3;
    for (const l of volne) {
      if (l === volny || random() > p) continue; const x = LANES[l], q = s + (random() - .5) * 2.5;
      if (l === 0 || l === 4) random() < .68 ? osoba(g, x + (random() - .5) * .8, q) : daj(g, pick(['hydrant', 'kos', 'krabice']), x, q);
      else if (l === 2) daj(g, pick(['zabrana', 'kuzele', 'krabice']), x, q);
      else random() < .6 ? daj(g, random() < .75 ? 'auto' : 'dodavka', x + (l === 3 ? .3 : -.3), q, { ry: l === 1 ? PI : 0 }) : daj(g, pick(['zabrana', 'kuzele']), x, q);
    }
  }
  if (protismer) for (let s = prvy ? 80 : 55; s < g.L - 34; s += 42 + random() * 24) daj(g, random() < .8 ? 'auto' : 'dodavka', -3, s, { v: -(7 + random() * 3 + tazke * 3), ry: PI, waits: 1 });
  if (sprava) for (let s = 45; s < g.L - 40; s += 48 + random() * 25) daj(g, random() < .8 ? 'auto' : 'dodavka', 3, s, { v: 4.5 + random() * 2, ry: 0, waits: 1 });
  if (riadky.length > 3 && (prvy || random() < .5)) { const i = prvy ? 2 : 1 + (random() * (riadky.length - 2) | 0); daj(g, 'pomocnik', LANES[riadky[i][1]], riadky[i][0] + krok * .45, { ry: PI }); }
  for (const x of [-8.3, 8.3]) if (random() < .65) daj(g, 'psik', x, 30 + random() * (g.L - 60), { ry: x < 0 ? -PI / 2 : PI / 2 });
}
const fm = new T.Matrix4(), fq = new T.Quaternion(), fv = new T.Vector3(), fs = new T.Vector3(), HORE = new T.Vector3(0, 1, 0);
function fazule(g) { // všetky fazuľky ulice sa kreslia naraz
  const n = g.faz.length; if (!n) return; g.im = [[FAZ.fill, toonMat], [FAZ.line, lineMat]].map(([a, m]) => { const q = new T.InstancedMesh(a, m, n); q.frustumCulled = false; g.root.add(q); return q; }); tocFazule(g, true);
}
function tocFazule(g, vsetky) {
  if (!g.im) return; g.faz.forEach((f, i) => {
    if (!vsetky && (f.s < G.s - 16 || f.s > G.s + 60)) return;
    fm.compose(fv.set(f.x, f.y + sin(cas * 4 + f.s) * .08, -f.s), fq.setFromAxisAngle(HORE, cas * 3 + f.s * .3), fs.setScalar(f.zobrata ? 0 : 1.15)); g.im[0].setMatrixAt(i, fm); g.im[1].setMatrixAt(i, fm);
  }); g.im[0].instanceMatrix.needsUpdate = g.im[1].instanceMatrix.needsUpdate = true;
}
function zrus(g) {
  if (!g || g.dead) return; g.dead = 1; g.im?.forEach(q => q.dispose()); for (const e of g.ents) { g.root.remove(e.root); (pool[e.kind] ??= []).push(e); for (const b of bubbles) if (b.obj === e.root) { b.obj = null; b.t = 0; b.s.visible = false; } }
  scene.remove(g.root); if (g.kids) for (const k in g.kids) zrus(g.kids[k]);
}
const YAW = { L: PI / 2, R: -PI / 2, S: 0 };

/* ---------- hra ---------- */
const REK = 'skraba-tery-rekord'; let rekord = 0; try { rekord = +localStorage.getItem(REK) || 0; } catch { }
let stav = 'menu', cas = 0;
function nova() {
  if (G) { zrus(G.seg); zrusOld(); rozpustiDav(); }
  G = null; const seg = usek(0, 0, 0, true);
  G = { seg, old: null, s: 11, x: 0, lane: 2, y: 0, vy: 0, v: 12, yaw: 0, camYaw: 0, ph: 0, zivoty: 3, spolu: 0, bez: 0, naj: 0, boost: 0, fall: 0, safe: 0, smer: null, sm: 0, cs: new T.Vector3(0, 0, -18), cv: 0, cy: 0, cl: 2, clT: 0, cYaw: 0, cPh: 0, camP: new T.Vector3(0, 5, 3), camX: 0, shake: 0,
    A: 14, H: 12, sl: 0, fz: 0, fzS: 0, seria: 0, serT: 0, dav: [], stopa: [], hodT: 7, autoT: 16, tah: null, mal: 0 }; terc.visible = pas.visible = false; $('tah').className = ''; for (const q in drz) drz[q] = 0; if (rovina) R.start();
  for (const b of bubbles) { b.t = 0; b.obj = null; b.s.visible = false; } srdcia();
}
const zona = () => G.s > G.seg.L - clamp(G.v * 1.7, 28, 38) && G.s < G.seg.L + 2 && !G.smer;
const kam = d => { G.smer = d; Z.zaboc(); Z.mnau(); };
function vstup(k) {
  if (k === 'P') return pauza(); if (k === 'C') return rovina ? 0 : pohlad(); if (k === 'V') return stav === 'hra' || stav === 'test' ? prepni() : 0; if ((stav !== 'hra' && stav !== 'test') || !G) return;
  if (G.tah) return tukni();
  if (rovina) { if (k === 'U') R.skoc(); if (k === 'D') R.dole(); return; }
  if (spredu) k = { L: 'R', R: 'L' }[k] || k; // beží k nám, jeho ľavá je naša pravá
  if (k === 'L' || k === 'R') { if (zona()) return kam(k); if (G.fall > 0) return; const n = clamp(G.lane + (k === 'L' ? -1 : 1), 0, 4); if (n !== G.lane) { G.lane = n; Z.uhyb(); } }
  if (k === 'U' && G.fall <= 0) { G.sl = 0; if (G.y <= .01) { G.vy = 10.4; Z.skok(); } else G.sm = .15; }
  if (k === 'D' && G.fall <= 0) { if (G.y > 0) { G.vy = -16; G.slB = 1; } else { G.sl = .95; Z.smyk(); } }
}
function odboc(d) { // presun do novej ulice; poloha vo svete ostáva rovnaká
  const g = G.seg, n = g.kids[d], q = G.s - g.L;
  if (d === 'S') G.s = q; else if (d === 'R') { G.s = G.x; G.x = -q; } else { G.s = -G.x; G.x = q; }
  if (d !== 'S') G.lane = LANES.reduce((b, x, i) => abs(x - G.x) < abs(LANES[b] - G.x) ? i : b, 2);
  zrus(G.old); for (const k in g.kids) if (k !== d) { (g.side ??= []).push(g.kids[k]); } g.kids = null; G.old = g; G.seg = n; G.smer = null; G.cl = 2;
}
const zrusOld = () => { if (G.old) { for (const k of G.old.side || []) zrus(k); zrus(G.old); G.old = null; } };
function padni(e) {
  G.zivoty--; srdcia(); G.sl = 0; G.seria = 0; rozpustiDav(true); G.fall = 1.7; G.boost = 0; G.shake = .5; G.vy = 0; Z.pad(); G.bez = 0; povedz(pan.root, pick(['Áááu!', 'Môj Tedy!', 'Ups!']), 2.2, 1.4);
  if (e?.veh) { Z.trub(); e.v = 0; } if (e?.ped) { e.v = 0; e.hit = 1; Z.hromzi(); povedz(e.root, pick(HROM), 2.4, 2); } if (e) { e.hit = 1; if (!e.ped && !e.veh) e.root.rotation.x = -1.2; }
}
function krok(dt) {
  cas += dt; if (rovina) return R.krok(dt, cas); const g = G.seg, L = g.L;
  if (!g.kids && G.s > 25) { g.kids = {}; g.todo = g.tee ? ['L', 'R'] : ['S', 'L', 'R']; }
  if (g.todo?.length) { const d = g.todo.shift(), c = wpos(g, 0, L, V); g.kids[d] = usek(c.x, c.z, g.yaw + YAW[d]); }
  if (G.old && G.s > 52) zrusOld();
  // rýchlosť
  const ciel = G.tah ? 9 : min((spredu ? 11 : 12) + G.spolu / 260, spredu ? 18 : 21) * (G.boost > 0 ? 1.4 : 1); if (G.sl > 0) G.sl -= dt; if (G.boost > 0) G.boost -= dt; if (G.safe > 0) G.safe -= dt; if (G.shake > 0) G.shake -= dt;
  if (G.fall > 0) {
    G.v = 0; G.fall -= dt; G.y = max(0, G.y - 9 * dt);
    if (G.fall <= 0) { if (G.zivoty <= 0) return koniec(); G.v = 6; G.safe = 2.4; if (g.tee && G.s > L - 4 && !G.smer) kam(pick(['L', 'R'])); }
  } else {
    G.v = damp(G.v, ciel, 2.2, dt); const d = G.v * dt; G.s += d; G.spolu += d; G.bez += d; G.naj = max(G.naj, G.bez);
    const tx = LANES[G.lane], dx = tx - G.x; G.x += clamp(dx, -1, 1) * min(abs(dx), (13 + G.v * .35) * dt) * (abs(dx) < 1 ? 1 / max(abs(dx), .001) : 1);
    if (G.sm > 0) G.sm -= dt; if (G.y > 0 || G.vy > 0) { G.vy -= 27 * dt; G.y += G.vy * dt; if (G.y <= 0) { G.y = G.vy = 0; Z.krok(); if (G.slB) { G.slB = 0; G.sl = .6; Z.smyk(); } if (G.sm > 0) { G.vy = 10.4; Z.skok(); } } }
  }
  // križovatka
  if (G.s > L - 60 && g.kids && !g.todo.length) {
    if (!G.smer && !g.tee && G.s > L - max(8, G.v * .5)) G.smer = 'S'; // bez zabočenia sa beží rovno
    if (G.smer === 'S') { if (G.s >= L) odboc('S'); }
    else if (G.smer && G.s >= L + clamp(G.smer === 'R' ? -G.x : G.x, -2, 2)) odboc(G.smer);
    else if (!G.smer && g.tee && G.s > L + 2.2 && G.fall <= 0) { G.s = L + 2.2; padni(); }
  }
  const P = G.seg, zs = [P]; if (G.old) zs.push(G.old); if (P.kids) zs.push(...Object.values(P.kids));
  for (const z of zs) for (const e of z.ents) vec(e, z, dt, z === P);
  zber(dt); skrabaHadze(dt); autoOdzadu(dt); tahanie(dt); hrac(dt); davBezi(dt); macka(dt); kamera(dt);
}
function vec(e, z, dt, moj) {
  const d = e.s - G.s; if (!moj && !(z === G.old)) { if (e.m) e.dog || e.deco ? e.m.pose(0, cas, 0) : e.m.pose(0, 0, cas); return; }
  if (e.odlet) { e.odlet += dt; e.root.position.y += (9 - e.odlet * 22) * dt; e.root.position.x += e.smerX * 7 * dt; e.root.position.z -= 11 * dt; e.root.rotation.x -= 9 * dt; e.root.rotation.z += 6 * dt; if (e.odlet > 1.1) e.root.visible = false; return; }
  if (e.let > 0) { e.let -= dt; const k = max(0, e.let / e.letD); e.root.position.set(e.x + (e.ox - e.x) * k, 4 * k * (1 - k) * 3.2 + k * 1.4, -(e.s + (e.os - e.s) * k)); e.root.rotation.y += 9 * dt; if (e.let <= 0) { e.root.position.y = abs(e.x) > 4.6 ? .12 : 0; terc.visible = false; Z.rana(); } return; }
  if (moj && d > 75) return;
  if (e.v && !(e.waits && !e.drive && d > 62)) {
    e.drive = 1; e.s += e.v * dt; e.root.position.z = -e.s; if (e.veh && e.v > 0 && e.s > z.L + (e.rychle ? -14 : 25)) { e.v = 0; e.hit = 1; e.root.visible = false; }
  }
  if (e.ped) { e.ph += abs(e.v) * dt * 4; e.m.pose(e.ph, e.said > 0, cas); if (e.said > 0) e.said -= dt; if (e.hit) { e.hit = min(e.hit + dt, 9); e.m.fall(e.hit < 1.25 ? min(1, (e.hit - 1) * 6) : max(0, 1 - (e.hit - 2) * 2)); } }
  if (e.dog) { e.m.pose(0, cas, 0, max(0, sin(cas * 9))); e.root.position.y = abs(sin(cas * 6)) * .25 + (abs(e.x) > 4.6 ? .12 : 0); }
  if (e.deco) { const b = moj && d < 24 && d > -4; e.m.pose(0, cas, 0, b ? max(0, sin(cas * 14)) : 0); if (b && !e.said) { e.said = 1; Z.haf(.6, 1.35); povedz(e.root, 'Haf! Haf!', 1.9); } }
  if (!moj || G.fall > 0) return;
  const dx = abs(e.x - G.x);
  if (e.veh && !e.said && dx < 1.6 && d > 0 && d < (e.v < 0 ? 34 : 13)) { e.said = 1; if (e.drive || random() < .5) Z.trub(.8); }
  if (e.ped && !e.said && !e.hit && dx < 3.6 && d < 5 && d > -1) { e.said = 1.8; Z.hromzi(.8); povedz(e.root, pick(HROM), 2.5); }
  if (e.dog && !e.said && d < 32) { e.said = 1; Z.haf(1); povedz(e.root, 'Haf! Vezmi ma!', 2.6, 2); }
  if (e.ped && !e.hit && e.said && d < -2.2 && G.dav.length < 6 && dx < 4) return doDavu(e);
  if (e.hit || e.deco) return;
  if (!e.dog && dx < e.hw + .42 && d > 0 && d < G.v * .4 + e.hl) e.mal = 1; // ušlo to len tesne
  if (e.mal === 1 && d < -e.hl - .5) { e.mal = 2; if (!G.tah && G.boost <= 0) { Z.tesne(); pridaj(3); hlaska('Tesne! +' + 3 * nas()); } }
  if (abs(d) < e.hl + .4 && dx < e.hw + .42 && G.y < e.h && !(e.pod && G.sl > 0)) {
    if (e.dog) { e.hit = 1; e.root.visible = false; G.boost = 8; Z.bonus(); Z.haf(1); hlaska('Pes ťahá! Všetko rozráža!'); }
    else if (G.tah || (G.boost > 0 && !e.veh && !e.ped)) { if (!e.ped) odleti(e); }
    else if (G.safe <= 0) padni(e);
  }
}
/* ---------- mechaniky ---------- */
const PLNE = 50, nas = () => 1 + (G.dav.length >> 1); let hlT;
function hlaska(t) { $('hlaska').textContent = t; $('hlaska').className = 'on'; clearTimeout(hlT); hlT = setTimeout(() => $('hlaska').className = '', 1200); }
function pridaj(n) { n *= nas(); G.fzS += n; G.fz = min(PLNE, G.fz + n); }
function odleti(e) { e.hit = 1; e.odlet = .001; e.smerX = e.x === G.x ? pick([-1, 1]) : Math.sign(e.x - G.x); Z.rana(); }
function zber(dt) {
  const g = G.seg; if (G.serT > 0) G.serT -= dt; else G.seria = 0;
  if (G.fall <= 0) for (const f of g.faz) if (!f.zobrata && abs(f.s - G.s) < .9 && abs(f.x - G.x) < 1.35 && abs(f.y - .85 - G.y) < 1.5) { f.zobrata = 1; Z.fazula(G.seria++); G.serT = 1; if (!G.tah) pridaj(1); }
  tocFazule(g);
}
function skrabaHadze(dt) { // Škraba hádže pod nohy šupky a haraburdy
  const g = G.seg; if ((G.hodT -= dt) > 0 || G.tah || G.fall > 0 || G.safe > 0 || g.L - G.s < 62 || G.s < 14) return;
  G.hodT = max(3.2, 7 - G.spolu / 900) + random() * 3; const s = G.s + G.v * 1.75, x = LANES[G.lane];
  if (g.ents.some(e => !e.hit && !e.deco && (e.hw > 5 ? abs(e.s - s) < 9 : abs(e.s - s) < 4 && abs(e.x - x) < 1.6))) { G.hodT = .4; return; }
  const c = g.root.worldToLocal(V.copy(G.cs)); daj(g, pick(['supka', 'supka', 'krabice', 'kos']), x, s, { let: .85, letD: .85, ox: c.x, os: -c.z }); Z.hod(); Z.mnau(); povedz(skraba.root, pick(['Chytaj!', 'Na, tu máš!', 'Hopsa!', 'Šmyk-šmyk!']), 2.6, 1.2);
  const q = wpos(g, x, s); terc.position.set(q.x, .16, q.z); terc.visible = true; G.tercS = s;
}
function autoOdzadu(dt) { // auto sa rúti odzadu a rozráža všetko v pruhu
  const g = G.seg, a = G.autoE;
  if (a) {
    if (a.hit || g !== a.seg || a.s > G.s + 24) { G.autoE = null; pas.visible = false; return; }
    for (const e of g.ents) if (e !== a && !e.hit && !e.deco && !e.dog && !e.let && abs(e.x - a.x) < e.hw + a.hw && abs(e.s - a.s) < e.hl + a.hl) { if (e.ped || e.hw > 5) { if (e.hw > 5) odleti(e); } else odleti(e); }
    const q = wpos(g, a.x, a.s + 16); pas.position.set(q.x, .13, q.z); pas.rotation.y = g.yaw; pas.scale.z = 28; pas.visible = sin(cas * 16) > -.3; if (random() < dt * 1.6) Z.trub(.9); return;
  }
  if ((G.autoT -= dt) > 0 || G.tah || G.fall > 0 || G.safe > 0 || G.boost > 0 || g.L - G.s < 95 || G.s < 8) return;
  G.autoT = 13 + random() * 10; const x = LANES[clamp(G.lane, 1, 3)], e = daj(g, random() < .7 ? 'auto' : 'dodavka', x, G.s - 24, { v: G.v + 11 }); e.rychle = 1; e.seg = g; e.said = 1; G.autoE = e; Z.trub(1); hlaska('Pozor, auto za tebou!');
}
// nahnevaní ľudia bežia za Fazuľkom, čím ich je viac, tým viac fazuliek
function doDavu(e) {
  e.hit = 1; e.v = 0; e.root.visible = false; const o = take(e.kind), n = G.dav.length; o.root.position.setFromMatrixPosition(e.root.matrixWorld); o.root.rotation.set(0, G.yaw, 0); o.root.visible = true; o.m.fall(0); scene.add(o.root);
  o.back = 4.2 + (n >> 1) * 1.7; o.bok = (n % 2 ? 1 : -1) * (.8 + random() * .5); G.dav.push(o); if (G.dav.length % 2 === 0) hlaska('Dav hromží! Fazuľky ×' + nas()); Z.hromzi(1);
}
function rozpustiDav(smiech) { for (const o of G.dav) { o.root.removeFromParent(); o.obal?.removeFromParent(); o.vDave = 0; o.hit = 0; for (const b of bubbles) if (b.obj === o.root) { b.obj = null; b.t = 0; b.s.visible = false; } (pool[o.kind] ??= []).push(o); } G.dav.length = 0; }
function davBezi(dt) {
  const p = pan.root.position, st = G.stopa, l = st[st.length - 1]; if (!l || Math.hypot(l.x - p.x, l.z - p.z) > .5) { st.push({ x: p.x, z: p.z, y: G.yaw }); if (st.length > 40) st.shift(); }
  for (const o of G.dav) {
    const q = st[max(0, st.length - 1 - (o.back * 2 | 0))], x = q.x + cos(q.y) * o.bok, z = q.z - sin(q.y) * o.bok; o.root.visible = spredu;
    o.root.position.x = damp(o.root.position.x, x, 7, dt); o.root.position.z = damp(o.root.position.z, z, 7, dt); o.root.position.y = 0; o.root.rotation.y += wrap(q.y - o.root.rotation.y) * min(1, 8 * dt); o.m.pose(cas * 13 + o.bok * 5, true, cas + o.back);
  }
  if (G.dav.length && random() < dt * .35) { const o = pick(G.dav); Z.hromzi(.6); if (spredu) povedz(o.root, pick(HROM), 2.5, 1.3); }
}
// plné fazuľky: Fazuľka dobehne Škrabu a ťahajú sa o Tedyho
function tahanie(dt) {
  const g = G.seg;
  if (!G.tah) { if (G.fz < PLNE || G.fall > 0 || (rovina ? !R.mozeTah() : G.smer || G.y > 0 || g.L - G.s < 80 || G.s < 8 || G.autoE)) return; G.tah = { t: 0, n: 0 }; G.sl = 0; G.boost = 0; terc.visible = false; $('tah').className = 'on'; Z.bonus(); povedz(pan.root, 'Mám ťa, Tedy!', 3.35, 1.5); return; }
  const h = G.tah; h.t += dt; h.n = max(0, h.n - dt * 1.6); $('tah').style.setProperty('--t', min(1, h.n / 13));
  if (h.n < 13 && h.t < 4.6) return;
  const vyhra = h.n >= 13; G.tah = null; G.fz = 0; G.safe = 2; $('tah').className = ''; Z.mnau();
  if (vyhra) { Z.bonus(); if (G.zivoty < 3) { G.zivoty++; srdcia(); hlaska('Paráda! Život navyše!'); } else { G.fzS += 50; hlaska('Paráda! +50 fazuliek!'); } povedz(skraba.root, 'Mňauuu! Pusti!', 2.6, 1.6); G.shake = .3; }
  else { hlaska('Škraba sa vyšmykla!'); povedz(skraba.root, 'Tedy je môj!', 2.6, 1.6); }
}
function tukni() { G.tah.n++; Z.tuk(); G.shake = .12; }
function pohlad() { spredu = !spredu; try { localStorage.setItem('skraba-pohlad', spredu ? 'spredu' : 'zozadu'); } catch { } hlaska(spredu ? 'Pohľad spredu' : 'Pohľad zozadu'); }
const ruka = new T.Vector3(), krk = new T.Vector3();
function hrac(dt) {
  const g = G.seg, p = wpos(g, G.x, G.s), ty = g.yaw; G.yaw += wrap(ty - G.yaw) * (1 - Math.exp(-13 * dt)); const kerb = abs(G.x) > 4.7 && G.s > 9 && G.s < g.L - 9 ? .12 : 0;
  pan.root.position.set(p.x, G.y + kerb, p.z); const lean = clamp((LANES[G.lane] - G.x) * .12, -.3, .3) * (G.fall > 0 ? 0 : 1); pan.root.rotation.set(0, G.yaw - lean * 1.6, -lean * .5);
  const f = sin(G.ph); G.ph += G.v * dt * .82; if (f * sin(G.ph) < 0 && G.y <= 0) Z.krok();
  if (G.fall > 0) pan.fall(G.zivoty > 0 ? 1 - G.fall / 1.7 : min(.7, 1 - G.fall / 1.7)); else if (G.sl > 0) pan.slide(); else if (G.y > .05) pan.jump(); else pan.run(G.ph, clamp(G.v / 10, .2, 1.08));
  pan.root.visible = !(G.safe > 0 && sin(cas * 34) > .35 && !G.tah); pan.tien.position.set(p.x, .03 + kerb + .02, p.z); pan.tien.scale.setScalar(.65 * (1 - G.y * .15));
  const b = G.boost > 0; pes.root.visible = pes.tien.visible = voditko.visible = b;
  if (b) {
    const q = wpos(g, G.x + (G.x > 3 ? -1.15 : 1.15), G.s + 2.6); pes.root.position.set(q.x, kerb, q.z); pes.root.rotation.y = G.yaw; pes.tien.rotation.y = G.yaw; pes.tien.position.set(q.x, kerb + .04, q.z); pes.pose(cas * 17, cas, 1, max(0, sin(cas * 7)) * .8);
    pan.root.updateMatrixWorld(true); pes.root.updateMatrixWorld(true); ruka.set(.3, 1.5, -.75).applyMatrix4(pan.root.matrixWorld); pes.neck.getWorldPosition(krk); voditko.position.lerpVectors(ruka, krk, .5); voditko.scale.z = ruka.distanceTo(krk); voditko.lookAt(krk);
    if (random() < dt * .5) Z.haf(.5);
  }
}
const ct = new T.Vector3();
function macka(dt) { // Škraba je vždy vidno a nikdy sa nedá chytiť
  const g = G.seg, GAP = G.tah ? 1.75 : spredu ? 7.5 : cam.aspect < .7 ? 11.5 : 12.5, left = g.L - G.s; let s = G.s + GAP, x = 0, y = 0, sedi = false, seg = g;
  const pred = G.s + GAP - g.L; // o koľko by bola za stredom križovatky
  if (pred > 0) {
    if (G.smer && g.kids?.[G.smer]) { seg = g.kids[G.smer]; s = G.smer === 'S' ? pred : clamp(pred, 1, 3.2 + max(0, 10 - max(left, 0)) * .2); }
    else if (g.tee) { s = g.L + 6.6; y = 1.34; sedi = true; } else { s = g.L; sedi = true; }
  } else if (G.s < 6 && G.old) s = max(s, 7);
  if (G.tah) { x = G.x + sin(cas * 21) * .12; } else if (!sedi && seg === g) { // vyberá si voľný pruh
    G.clT -= dt; const plno = l => g.ents.some(e => !e.deco && !e.dog && e.root.visible && e.hw < 5 && abs(e.x - LANES[l]) < 1.7 && e.s > s - 3 && e.s < s + 9);
    if (G.clT < 0 || (plno(G.cl) && G.clT < .8)) { const o = [G.cl - 1, G.cl + 1, G.cl].filter(l => l >= 1 && l <= 3 && !plno(l)); if (o.length) G.cl = pick(o); G.clT = .9 + random() * 1.3; }
    x = LANES[G.cl] * .85; for (const e of g.ents) if (!e.deco && !e.dog && !e.hit && !e.pod && !(e.let > 0) && abs(e.x - x) < (e.hw || .4) + .6) { const q = abs(e.s - s); if (q < 4.2) y = max(y, (min(e.h, e.veh ? (e.h > 5 ? 3 : 1.75) : 1.6) + .15) * min(1, (4.2 - q) / 1.8)); }
  }
  wpos(seg, x, s, ct); const dx = ct.x - G.cs.x, dz = ct.z - G.cs.z, d = Math.hypot(dx, dz), vm = max(G.v * 1.7 + 7, 13), m = min(d * (1 - Math.exp(-9 * dt)), vm * dt);
  if (d > .001) { G.cs.x += dx / d * m; G.cs.z += dz / d * m; } { // odskočí skôr, než by na ňu pán dočiahol
    const pp = wpos(g, G.x, G.s, V), ex = G.cs.x - pp.x, ez = G.cs.z - pp.z, r = Math.hypot(ex, ez) || 1, R = G.tah ? 1.5 : 3.2; if (r < R) { G.cs.x = pp.x + ex / r * R; G.cs.z = pp.z + ez / r * R; }
  } G.cs.y = damp(G.cs.y, y, 11, dt); G.cv = damp(G.cv, m / dt, 8, dt);
  const stoji = G.cv < 2.5; G.cYaw += wrap((stoji ? G.yaw + PI + sin(cas * 2) * .3 : d > .25 || G.v > 3 ? (d > .6 ? Math.atan2(-dx, -dz) : seg.yaw) : G.cYaw) - G.cYaw) * (1 - Math.exp(-10 * dt));
  G.cPh += G.cv * dt * 1.05; skraba.root.position.copy(G.cs); skraba.root.rotation.y = G.cYaw; skraba.pose(G.cPh, cas, stoji ? .06 : 1, stoji ? 0 : (cas % 4.2 < (spredu ? 1.2 : 2.9) ? 1 : 0)); if (stoji) skraba.root.position.y += abs(sin(cas * 6)) * .18;
  skraba.tien.position.set(G.cs.x, .05 + (y > 1 && sedi ? 1.3 : 0), G.cs.z); skraba.tien.rotation.y = G.cYaw;
  if (random() < dt * .13) Z.mnau(); if (G.fall > 0 && G.fall < 1.1 && !G.smiech) { G.smiech = 1; povedz(skraba.root, pick(['Mňau-ha-ha!', 'Nechytíš ma!', 'Tedy je môj!']), 2.6, 1.4); Z.mnau(); } if (G.fall <= 0) G.smiech = 0;
}
const look = new T.Vector3();
function kameraSpredu(dt) { // kamera letí pred Fazuľkom a pozerá naňho zhora, on beží dolu k nám
  const g = G.seg, left = g.L - G.s, up = cam.aspect < .7, D = up ? 18 : 16.5, dy = wrap(g.yaw - G.camYaw); G.camYaw += dy * (1 - Math.exp(-5 * dt));
  const A = clamp(min(up ? 15 : 14, max(left, 0) + 5.5), 5.5, 15) * max(.36, 1 - abs(dy) * .9), z = G.tah ? .62 : 1; G.A = damp(G.A, A, A < G.A ? 7 : 2.2, dt); G.Z = damp(G.Z ?? 1, z, 4, dt);
  const H = Math.sqrt(D * D - G.A * G.A), p = wpos(g, G.x * .6, G.s, V), px = p.x, pz = p.z, sy = sin(G.camYaw), cy = cos(G.camYaw);
  cam.position.set(px - sy * G.A * G.Z, H * G.Z, pz - cy * G.A * G.Z); if (G.shake > 0) { cam.position.x += (random() - .5) * G.shake * .8; cam.position.y += (random() - .5) * G.shake * .8; }
  cam.rotation.set(-(Math.atan2(H, G.A) + (up ? .17 : .16) * (G.tah ? .3 : 1)), G.camYaw + PI, 0, 'YXZ');
  // mačka musí ostať v obraze: keď je na kraji, kamera sa posunie za ňou
  cam.updateMatrixWorld(); V.set(G.cs.x, 1.2, G.cs.z).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
  const okraj = -V.z * Math.tan(cam.fov * PI / 360) * cam.aspect - 1.3, o = V.x - clamp(V.x, -okraj, okraj); if (o) { cam.position.x -= cy * o; cam.position.z += sy * o; } grass.position.x = clouds.position.x = px; grass.position.z = clouds.position.z = pz;
}
function kamera(dt) {
  const oy = G.camYaw + (spredu ? PI : 0); sun.position.set(sin(oy) * 6 - cos(oy) * 4, 9, cos(oy) * 6 + sin(oy) * 4);
  if (spredu) return kameraSpredu(dt);
  const g = G.seg, left = g.L - G.s, lead = G.smer && G.smer !== 'S' ? YAW[G.smer] * .75 * clamp(1 - left / 14, 0, 1) : 0, up = cam.aspect < .7;
  G.camYaw += wrap(g.yaw + lead - G.camYaw) * (1 - Math.exp(-6.5 * dt)); const p = wpos(g, G.x * .82, G.s, V), sy = sin(G.camYaw), cy = cos(G.camYaw), B = (up ? 8.4 : 7.2) + (G.boost > 0 ? .9 : 0), H = up ? 6.9 : 5.6;
  cam.position.set(p.x + sy * B, H, p.z + cy * B); look.set(p.x - sy * 9, up ? 1 : 1.3, p.z - cy * 9); if (G.shake > 0) { cam.position.x += (random() - .5) * G.shake * .8; cam.position.y += (random() - .5) * G.shake * .8; }
  // mačka nesmie opustiť obraz: keď je príliš na kraji, kamera sa za ňou otočí
  const kx = G.cs.x - cam.position.x, kz = G.cs.z - cam.position.z, lx = look.x - cam.position.x, lz = look.z - cam.position.z;
  const uh = wrap(Math.atan2(-kx, -kz) - Math.atan2(-lx, -lz)), lim = Math.atan(Math.tan(cam.fov * PI / 360) * cam.aspect) * .78, o = uh - clamp(uh, -lim, lim);
  if (o) { const c = cos(o), q = sin(o); look.x = cam.position.x + lx * c + lz * q; look.z = cam.position.z - lx * q + lz * c; }
  cam.rotation.order = 'XYZ'; cam.lookAt(look); grass.position.x = clouds.position.x = p.x; grass.position.z = clouds.position.z = p.z;
}
function bubliny(dt) { for (const b of bubbles) if (b.t > 0) { b.t -= dt; b.obj?.getWorldPosition(b.s.position); b.s.position.y += b.h * (rovina ? .8 : 1); const k = (rovina ? 3.9 : clamp(cam.position.distanceTo(b.s.position) * .34, 2.4, 6)) * min(1, b.t * 6); b.s.scale.set(k, k * .344, 1); if (b.t <= 0) { b.s.visible = false; b.obj = null; } } }

/* ---------- prepínanie 3D a 2D ---------- */
const drz = { L: 0, R: 0, U: 0, D: 0 }; // čo hráč práve drží
R = makePlosina({ get G() { return G; }, tex, pan, skraba, pes, voditko, Z, take, vrat: e => { for (const b of bubbles) if (b.obj === e.root) { b.obj = null; b.t = 0; b.s.visible = false; } (pool[e.kind] ??= []).push(e); }, povedz, padni, koniec, hlaska, pridaj, tahanie, nas, HROM, drz });
function rezim() { // životy, metre aj fazuľky ostávajú, zmení sa len svet
  document.body.dataset.rezim = rovina ? '2d' : '3d'; $('b-2d').textContent = rovina ? '3D' : '2D'; $('b-2d').setAttribute('aria-label', rovina ? 'Prepnúť na 3D' : 'Prepnúť na 2D plošinovku');
  $('tip').textContent = rovina ? 'Drž → a bež, ↑ skok, ↓ šmyk' : '← → uhni, ↑ skoč, ↓ šmyk'; for (const b of bubbles) { b.t = 0; b.obj = null; b.s.visible = false; (rovina ? R.scene : scene).add(b.s); }
  if (!rovina) { for (const o of [pan, skraba, pes]) { scene.add(o.root); o.root.scale.setScalar(1); o.root.rotation.set(0, 0, 0); } scene.add(voditko); }
}
function prepni() {
  if (G.tah || (G.fall > 0 && G.zivoty <= 0)) return; rozpustiDav(); G.fall = 0; G.y = G.vy = G.sl = 0; G.safe = 2.4; terc.visible = pas.visible = false; if (G.autoE) { G.autoE.hit = 1; G.autoE.root.visible = false; G.autoE = null; }
  rovina = !rovina; try { localStorage.setItem('skraba-rezim', rovina ? '2d' : '3d'); } catch { } for (const q in drz) drz[q] = 0; rezim(); if (rovina) R.start(); else { R.koniecSveta(); G.stopa.length = 0; }
  krok(.016); hlaska(rovina ? '2D plošinovka' : '3D naháňačka'); $('tip').className = 'on'; setTimeout(() => $('tip').className = '', 4000);
}

/* ---------- obrazovky ---------- */
const srdce = '<svg viewBox="0 0 32 29"><path d="M16 27C6 19 2 14 2 9a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-4 10-14 18z"/></svg>';
function srdcia() { $('zivoty').innerHTML = [0, 1, 2].map(i => `<i class="${i < (G?.zivoty ?? 3) ? '' : 'pryc'}">${srdce}</i>`).join(''); $('zivoty').setAttribute('aria-label', `Životy: ${G?.zivoty ?? 3}`); }
function ukaz(s) { stav = s; document.body.dataset.stav = s; }
function start() { zapni(); nova(); ukaz('hra'); hudba(true, () => G?.boost > 0); Z.mnau(); $('tip').className = 'on'; setTimeout(() => $('tip').className = '', 5200); document.activeElement?.blur(); }
function pauza() { if (stav === 'hra') { ukaz('pauza'); spi(true); } else if (stav === 'pauza') { spi(false); ukaz('hra'); } }
function koniec() {
  const m = Math.floor(G.naj), novy = m > rekord; if (novy) { rekord = m; try { localStorage.setItem(REK, m); } catch { } }
  $('v-naj').textContent = m + ' m'; $('v-faz').textContent = G.fzS; $('v-spolu').textContent = Math.floor(G.spolu) + ' m'; $('v-rek').textContent = rekord + ' m'; $('novy').hidden = !novy; hudba(false); Z.koniec(); ukaz('koniec');
}
function tabula() {
  $('metre').textContent = Math.floor(G.bez); $('boost').style.setProperty('--b', max(0, G.boost / 8)); $('boost').classList.toggle('on', G.boost > 0);
  $('faz').textContent = G.fzS; $('nas').textContent = '×' + nas(); $('nas').hidden = nas() < 2; $('plne').style.setProperty('--f', G.fz / PLNE); vystrahy();
  rada();
}
// poradí, čo práve stlačiť: rozsvieti správne tlačidlo a pri prekážke cez celú ulicu to aj napíše
const TL = { L: $('o-l'), R: $('o-r'), U: $('o-u'), D: $('o-d') };
function rada() {
  const z = !rovina && zona() && G.fall <= 0 && !G.smer; let t = '', k = '';
  if (rovina) [t, k] = R.rada(); else if (z) t = G.seg.tee ? 'Zaboč!' : 'Zaboč alebo bež rovno'; else if (G.fall <= 0 && !G.tah && G.boost <= 0) {
    const e = G.seg.ents.find(e => !e.hit && e.hw > 7 && e.s > G.s - .5 && e.s - G.s < G.v * 1.7);
    if (e) { const cas = (e.s - G.s) / max(G.v, 1); t = e.pod ? 'Popod prádlo: Šmyk ↓' : 'Cez plot: Skok ↑'; if (cas < (e.pod ? .75 : .5) && (e.pod ? G.sl <= 0 : G.y <= 0)) k = e.pod ? 'D' : 'U'; }
  }
  if ($('rada').textContent !== t) $('rada').textContent = t; $('rada').className = t ? 'on' : '';
  for (const q in TL) TL[q].classList.toggle('teraz', q === k || (z && (q === 'L' || q === 'R')));
}
const vy = [0, 1, 2, 3, 4].map(() => $('vystrahy').appendChild(document.createElement('i')));
function vystrahy() { // čo sa blíži spoza spodného okraja
  if (rovina) { const on = R.vystraha(); vy.forEach((el, l) => { el.className = on && l === 4 ? 'on' : ''; el.style.left = '92%'; }); return; }
  const g = G.seg; vy.forEach((el, l) => {
    const on = spredu && !G.tah && G.fall <= 0 && g.ents.some(e => !e.hit && !e.deco && !e.dog && e.v < -3 && abs(e.x - LANES[l]) < 1.4 && e.s - G.s > 14 && e.s - G.s < 14 + (G.v - e.v) * 1.1);
    el.className = on ? 'on' : ''; if (on) { wpos(g, LANES[l], G.s + 11, V).project(cam); el.style.left = clamp((V.x + 1) * 50, cam.aspect > 1 ? 24 : 6, cam.aspect > 1 ? 85 : 94) + '%'; }
  });
}
$('b-2d').onclick = e => { prepni(); e.currentTarget.blur(); };
$('b-pohlad').onclick = e => { pohlad(); e.currentTarget.blur(); };
$('start').onclick = $('znova').onclick = start; $('dalej').onclick = $('b-pauza').onclick = pauza;
let ticho = false; $('b-zvuk').onclick = e => { ticho = !ticho; stlm(ticho); e.currentTarget.classList.toggle('off', ticho); e.currentTarget.setAttribute('aria-pressed', ticho); e.currentTarget.blur(); };
const zmena = d => ev => { ev.preventDefault(); ev.stopPropagation(); vstup(d); }; for (const q in TL) TL[q].addEventListener('pointerdown', zmena(q));
// v 2D sa tlačidlá držia; palec môže skĺznuť z jednej šípky na druhú
const prsty = new Map(), pust = id => { const q = prsty.get(id); if (q) { prsty.delete(id); drz[q] = 0; for (const v of prsty.values()) drz[v] = 1; } };
for (const q in TL) TL[q].addEventListener('pointerdown', e => { if (TL[q].hasPointerCapture(e.pointerId)) TL[q].releasePointerCapture(e.pointerId); prsty.set(e.pointerId, q); drz[q] = 1; });
addEventListener('pointermove', e => { const q = prsty.get(e.pointerId); if (q !== 'L' && q !== 'R') return; const n = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#ovl button'), k = n === TL.L ? 'L' : n === TL.R ? 'R' : q; if (k !== q) { pust(e.pointerId); prsty.set(e.pointerId, k); drz[k] = 1; } });
for (const u of ['pointerup', 'pointercancel']) addEventListener(u, e => pust(e.pointerId));
addEventListener('keyup', e => { const k = KEY[e.code]; if (k in drz) drz[k] = 0; }); addEventListener('blur', () => { prsty.clear(); for (const q in drz) drz[q] = 0; });
const KEY = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D', KeyP: 'P', KeyC: 'C', KeyV: 'V', Escape: 'P' };
addEventListener('keydown', e => { const k = KEY[e.code]; if ((e.code === 'Enter' || e.code === 'Space') && (stav === 'menu' || stav === 'koniec') && !e.repeat) { e.preventDefault(); return start(); } if (!k) return; e.preventDefault(); if (k in drz) drz[k] = 1; if (!e.repeat) vstup(k); });
let tx = 0, ty = 0, tid = null; const c = $('c');
c.addEventListener('pointerdown', e => { if (G?.tah && stav === 'hra') return tukni(); tid = e.pointerId; tx = e.clientX; ty = e.clientY; if (rovina) tah2 = 0; });
let tah2 = 0; // v 2D: ťahaj prstom do strany a drž, ťukni a skočí
addEventListener('pointermove', e => { if (e.pointerId !== tid || G?.tah) return; const x = e.clientX - tx, y = e.clientY - ty; if (rovina) { if (abs(x) > 22) { drz.R = x > 0 ? 1 : 0; drz.L = x < 0 ? 1 : 0; tah2 = 1; } if (abs(y) > 40) { vstup(y < 0 ? 'U' : 'D'); drz.U = y < 0 ? 1 : 0; ty = e.clientY; tah2 = 1; } return; } if (max(abs(x), abs(y)) < 30) return; vstup(abs(x) > abs(y) ? (x < 0 ? 'L' : 'R') : (y < 0 ? 'U' : 'D')); tx = e.clientX; ty = e.clientY; if (abs(x) > abs(y)) tid = null; });
for (const u of ['pointerup', 'pointercancel']) addEventListener(u, e => { if (e.pointerId !== tid) return; tid = null; if (rovina) { drz.L = drz.R = 0; if (!tah2 && u === 'pointerup' && stav === 'hra') { drz.U = 1; vstup('U'); setTimeout(() => drz.U = 0, 220); } else drz.U = 0; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && stav === 'hra') pauza(); });

const kresli = () => rovina ? renderer.render(R.scene, R.cam) : renderer.render(scene, cam);
rezim(); nova(); ukaz('menu'); let pred = performance.now();
function snimka(t) { requestAnimationFrame(snimka); const dt = clamp((t - pred) / 1000, .001, .05); pred = t; if (stav === 'hra') { krok(dt); bubliny(dt); tabula(); } if (stav !== 'menu') kresli(); }
krok(.016); requestAnimationFrame(snimka);
window.__hra = { get G() { return G; }, krok, vstup, start, zona, get spredu() { return spredu; }, pohlad, render: () => { bubliny(.001); tabula(); kresli(); }, get rovina() { return rovina; }, prepni, drz, R, renderer, scene, cam, pan, skraba, pes, T, stop: () => ukaz('test') };
