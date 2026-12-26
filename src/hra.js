import * as T from 'three';
import { makePan, makeSkraba, makePes, makeClovek, pplCount } from './postavy.js';
import { LANES, SPEC, makeStreets, cloneChunk, makeClouds, shadow } from './ulica.js';
import { zdielaj } from './toon.js';
import { Z, zapni, stlm, spi, hudba } from './zvuk.js';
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
  cam.aspect = r; cam.fov = r < .7 ? 76 : r < 1.1 ? 68 : 56; cam.updateProjectionMatrix();
}
addEventListener('resize', size); size();

const tex = new T.TextureLoader().load(fasady); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
const S = makeStreets(tex), pan = makePan(), skraba = makeSkraba(), pes = makePes();
for (const [o, a, b] of [[pan, .6, .6], [skraba, .75, 1.2], [pes, .5, .8]]) { const s = shadow(a, b); o.tien = s; scene.add(o.root, s); }
const voditko = new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 5).rotateX(PI / 2), new T.MeshBasicMaterial({ color: '#c4302b' })); scene.add(voditko);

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
  scene.add(root); napln(g, prvy); return g;
}
function daj(g, kind, x, s, o = {}) {
  const e = take(kind); Object.assign(e, { x, s, v: 0, hit: 0, said: 0, ph: random() * 6, drive: 0 }, o); e.root.position.set(x, 0, -s); e.root.rotation.set(0, o.ry || 0, 0); e.root.visible = true;
  if (e.ped) { e.m.fall(0); if (abs(x) > 4.6) e.root.position.y = .12; } else if (abs(x) > 4.6) e.root.position.y = .12;
  g.root.add(e.root); g.ents.push(e); return e;
}
const osoba = (g, x, s) => { const v = pick([-1.5, 1.3, -1.2]); daj(g, 'clovek' + (random() * pplCount | 0), x, s, { v, ry: v < 0 ? PI : 0 }); };
function napln(g, prvy) {
  const m = G ? G.spolu : 0, tazke = clamp(m / 2500, 0, 1), krok = 14.5 + (G ? G.v : 12) * .5 - tazke * 2, protismer = random() < .8, sprava = !g.tee && random() < .4;
  let volny = 2; const riadky = [], volne = protismer ? (sprava ? [0, 2, 4] : [0, 2, 3, 4]) : (sprava ? [0, 1, 2, 4] : [0, 1, 2, 3, 4]);
  for (let s = prvy ? 38 : 30; s < g.L - 40; s += krok) {
    const kand = volne.filter(l => abs(l - volny) <= (volny === 0 || protismer ? 2 : 1)); volny = pick(kand.length ? kand : volne); riadky.push([s, volny]);
    const p = .38 + tazke * .3;
    for (const l of volne) {
      if (l === volny || random() > p) continue; const x = LANES[l], q = s + (random() - .5) * 2.5;
      if (l === 0 || l === 4) random() < .55 ? osoba(g, x + (random() - .5) * .8, q) : daj(g, pick(['hydrant', 'kos', 'krabice']), x, q);
      else if (l === 2) daj(g, pick(['zabrana', 'kuzele', 'krabice']), x, q);
      else random() < .6 ? daj(g, random() < .75 ? 'auto' : 'dodavka', x + (l === 3 ? .3 : -.3), q, { ry: l === 1 ? PI : 0 }) : daj(g, pick(['zabrana', 'kuzele']), x, q);
    }
  }
  if (protismer) for (let s = prvy ? 80 : 55; s < g.L - 34; s += 42 + random() * 24) daj(g, random() < .8 ? 'auto' : 'dodavka', -3, s, { v: -(7 + random() * 3 + tazke * 3), ry: PI, waits: 1 });
  if (sprava) for (let s = 45; s < g.L - 40; s += 48 + random() * 25) daj(g, random() < .8 ? 'auto' : 'dodavka', 3, s, { v: 4.5 + random() * 2, ry: 0, waits: 1 });
  if (riadky.length > 3 && (prvy || random() < .5)) { const i = prvy ? 2 : 1 + (random() * (riadky.length - 2) | 0); daj(g, 'pomocnik', LANES[riadky[i][1]], riadky[i][0] + krok * .45, { ry: PI }); }
  for (const x of [-8.3, 8.3]) if (random() < .65) daj(g, 'psik', x, 30 + random() * (g.L - 60), { ry: x < 0 ? -PI / 2 : PI / 2 });
}
function zrus(g) {
  if (!g || g.dead) return; g.dead = 1; for (const e of g.ents) { g.root.remove(e.root); (pool[e.kind] ??= []).push(e); for (const b of bubbles) if (b.obj === e.root) { b.obj = null; b.t = 0; b.s.visible = false; } }
  scene.remove(g.root); if (g.kids) for (const k in g.kids) zrus(g.kids[k]);
}
const YAW = { L: PI / 2, R: -PI / 2, S: 0 };

/* ---------- hra ---------- */
const REK = 'skraba-tery-rekord'; let rekord = 0; try { rekord = +localStorage.getItem(REK) || 0; } catch { }
let stav = 'menu', cas = 0;
function nova() {
  if (G) { zrus(G.seg); zrus(G.old); }
  G = null; const seg = usek(0, 0, 0, true);
  G = { seg, old: null, s: 11, x: 0, lane: 2, y: 0, vy: 0, v: 12, yaw: 0, camYaw: 0, ph: 0, zivoty: 3, spolu: 0, bez: 0, naj: 0, boost: 0, fall: 0, safe: 0, smer: null, sm: 0, cs: new T.Vector3(0, 0, -18), cv: 0, cy: 0, cl: 2, clT: 0, cYaw: 0, cPh: 0, camP: new T.Vector3(0, 5, 3), camX: 0, shake: 0 };
  for (const b of bubbles) { b.t = 0; b.obj = null; b.s.visible = false; } srdcia();
}
const zona = () => G.s > G.seg.L - clamp(G.v * 1.7, 28, 38) && G.s < G.seg.L + 2 && !G.smer;
const kam = d => { G.smer = d; Z.zaboc(); Z.mnau(); };
function vstup(k) {
  if (k === 'P') return pauza(); if ((stav !== 'hra' && stav !== 'test') || !G) return;
  if (k === 'L' || k === 'R') { if (zona()) return kam(k); if (G.fall > 0) return; const n = clamp(G.lane + (k === 'L' ? -1 : 1), 0, 4); if (n !== G.lane) { G.lane = n; Z.uhyb(); } }
  if (k === 'U' && G.fall <= 0) { if (G.y <= .01) { G.vy = 10.4; Z.skok(); } else G.sm = .15; }
  if (k === 'D' && G.y > 0) G.vy = -16;
}
function odboc(d) { // presun do novej ulice; poloha vo svete ostáva rovnaká
  const g = G.seg, n = g.kids[d], q = G.s - g.L;
  if (d === 'S') G.s = q; else if (d === 'R') { G.s = G.x; G.x = -q; } else { G.s = -G.x; G.x = q; }
  if (d !== 'S') G.lane = LANES.reduce((b, x, i) => abs(x - G.x) < abs(LANES[b] - G.x) ? i : b, 2);
  zrus(G.old); for (const k in g.kids) if (k !== d) { (g.side ??= []).push(g.kids[k]); } g.kids = null; G.old = g; G.seg = n; G.smer = null; G.cl = 2;
}
const zrusOld = () => { if (G.old) { for (const k of G.old.side || []) zrus(k); zrus(G.old); G.old = null; } };
function padni(e) {
  G.zivoty--; srdcia(); G.fall = 1.7; G.boost = 0; G.shake = .5; G.vy = 0; Z.pad(); G.bez = 0; povedz(pan.root, pick(['Áááu!', 'Môj medvedík!', 'Ups!']), 2.2, 1.4);
  if (e?.veh) { Z.trub(); e.v = 0; } if (e?.ped) { e.v = 0; e.hit = 1; Z.hromzi(); povedz(e.root, pick(HROM), 2.4, 2); } if (e) { e.hit = 1; if (!e.ped && !e.veh) e.root.rotation.x = -1.2; }
}
function krok(dt) {
  cas += dt; const g = G.seg, L = g.L;
  if (!g.kids && G.s > 25) { g.kids = {}; g.todo = g.tee ? ['L', 'R'] : ['S', 'L', 'R']; }
  if (g.todo?.length) { const d = g.todo.shift(), c = wpos(g, 0, L, V); g.kids[d] = usek(c.x, c.z, g.yaw + YAW[d]); }
  if (G.old && G.s > 34) zrusOld();
  // rýchlosť
  const ciel = min(12 + G.spolu / 260, 21) * (G.boost > 0 ? 1.45 : 1); if (G.boost > 0) G.boost -= dt; if (G.safe > 0) G.safe -= dt; if (G.shake > 0) G.shake -= dt;
  if (G.fall > 0) {
    G.v = 0; G.fall -= dt; G.y = max(0, G.y - 9 * dt);
    if (G.fall <= 0) { if (G.zivoty <= 0) return koniec(); G.v = 6; G.safe = 2.4; if (g.tee && G.s > L - 4 && !G.smer) kam(pick(['L', 'R'])); }
  } else {
    G.v = damp(G.v, ciel, 2.2, dt); const d = G.v * dt; G.s += d; G.spolu += d; G.bez += d; G.naj = max(G.naj, G.bez);
    const tx = LANES[G.lane], dx = tx - G.x; G.x += clamp(dx, -1, 1) * min(abs(dx), (13 + G.v * .35) * dt) * (abs(dx) < 1 ? 1 / max(abs(dx), .001) : 1);
    if (G.sm > 0) G.sm -= dt; if (G.y > 0 || G.vy > 0) { G.vy -= 27 * dt; G.y += G.vy * dt; if (G.y <= 0) { G.y = G.vy = 0; Z.krok(); if (G.sm > 0) { G.vy = 10.4; Z.skok(); } } }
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
  // pes pomocník ťahá pána na vodítku
  hrac(dt); macka(dt); kamera(dt);
}
function vec(e, z, dt, moj) {
  const d = e.s - G.s; if (!moj && !(z === G.old)) { if (e.m) e.dog || e.deco ? e.m.pose(0, cas, 0) : e.m.pose(0, 0, cas); return; }
  if (moj && d > 75) return;
  if (e.v && !(e.waits && !e.drive && d > 62)) {
    e.drive = 1; e.s += e.v * dt; e.root.position.z = -e.s; if (e.veh && e.v > 0 && e.s > z.L + 25) { e.v = 0; e.hit = 1; e.root.visible = false; }
  }
  if (e.ped) { e.ph += abs(e.v) * dt * 4; e.m.pose(e.ph, e.said > 0, cas); if (e.said > 0) e.said -= dt; if (e.hit) { e.hit = min(e.hit + dt, 9); e.m.fall(e.hit < 1.25 ? min(1, (e.hit - 1) * 6) : max(0, 1 - (e.hit - 2) * 2)); } }
  if (e.dog) { e.m.pose(0, cas, 0, max(0, sin(cas * 9))); e.root.position.y = abs(sin(cas * 6)) * .25 + (abs(e.x) > 4.6 ? .12 : 0); }
  if (e.deco) { const b = moj && d < 24 && d > -4; e.m.pose(0, cas, 0, b ? max(0, sin(cas * 14)) : 0); if (b && !e.said) { e.said = 1; Z.haf(.6, 1.35); povedz(e.root, 'Haf! Haf!', 1.9); } }
  if (!moj || G.fall > 0) return;
  const dx = abs(e.x - G.x);
  if (e.veh && !e.said && dx < 1.6 && d > 0 && d < (e.v < 0 ? 34 : 13)) { e.said = 1; if (e.drive || random() < .5) Z.trub(.8); }
  if (e.ped && !e.said && !e.hit && dx < 3.6 && d < 5 && d > -1) { e.said = 1.8; Z.hromzi(.8); povedz(e.root, pick(HROM), 2.5); }
  if (e.dog && !e.said && d < 32) { e.said = 1; Z.haf(1); povedz(e.root, 'Haf! Vezmi ma!', 2.6, 2); }
  if (e.hit || e.deco) return;
  if (abs(d) < e.hl + .4 && dx < e.hw + .42 && G.y < e.h) {
    if (e.dog) { e.hit = 1; e.root.visible = false; G.boost = 8; Z.bonus(); Z.haf(1); $('hlaska').textContent = 'Pes ťahá! Rýchlejšie!'; $('hlaska').className = 'on'; setTimeout(() => $('hlaska').className = '', 1500); }
    else if (G.safe <= 0) padni(e);
  }
}
const ruka = new T.Vector3(), krk = new T.Vector3();
function hrac(dt) {
  const g = G.seg, p = wpos(g, G.x, G.s), ty = g.yaw; G.yaw += wrap(ty - G.yaw) * (1 - Math.exp(-13 * dt)); const kerb = abs(G.x) > 4.7 && G.s > 9 && G.s < g.L - 9 ? .12 : 0;
  pan.root.position.set(p.x, G.y + kerb, p.z); const lean = clamp((LANES[G.lane] - G.x) * .12, -.3, .3) * (G.fall > 0 ? 0 : 1); pan.root.rotation.set(0, G.yaw - lean * 1.6, -lean * .5);
  const f = sin(G.ph); G.ph += G.v * dt * .82; if (f * sin(G.ph) < 0 && G.y <= 0) Z.krok();
  if (G.fall > 0) pan.fall(G.zivoty > 0 ? 1 - G.fall / 1.7 : min(.7, 1 - G.fall / 1.7)); else if (G.y > .05) pan.jump(); else pan.run(G.ph, clamp(G.v / 10, .2, 1.08));
  pan.root.visible = !(G.safe > 0 && sin(cas * 34) > .35); pan.tien.position.set(p.x, .03 + kerb + .02, p.z); pan.tien.scale.setScalar(.65 * (1 - G.y * .15));
  const b = G.boost > 0; pes.root.visible = pes.tien.visible = voditko.visible = b;
  if (b) {
    const q = wpos(g, G.x + (G.x > 3 ? -1.15 : 1.15), G.s + 2.6); pes.root.position.set(q.x, kerb, q.z); pes.root.rotation.y = G.yaw; pes.tien.rotation.y = G.yaw; pes.tien.position.set(q.x, kerb + .04, q.z); pes.pose(cas * 17, cas, 1, max(0, sin(cas * 7)) * .8);
    pan.root.updateMatrixWorld(true); pes.root.updateMatrixWorld(true); ruka.set(.3, 1.5, -.75).applyMatrix4(pan.root.matrixWorld); pes.neck.getWorldPosition(krk); voditko.position.lerpVectors(ruka, krk, .5); voditko.scale.z = ruka.distanceTo(krk); voditko.lookAt(krk);
    if (random() < dt * .5) Z.haf(.5);
  }
}
const ct = new T.Vector3();
function macka(dt) { // Škraba je vždy vidno a nikdy sa nedá chytiť
  const g = G.seg, GAP = cam.aspect < .7 ? 11.5 : 12.5, left = g.L - G.s; let s = G.s + GAP, x = 0, y = 0, sedi = false, seg = g;
  const pred = G.s + GAP - g.L; // o koľko by bola za stredom križovatky
  if (pred > 0) {
    if (G.smer && g.kids?.[G.smer]) { seg = g.kids[G.smer]; s = G.smer === 'S' ? pred : clamp(pred, 1, 3.2 + max(0, 10 - max(left, 0)) * .2); }
    else if (g.tee) { s = g.L + 6.6; y = 1.34; sedi = true; } else { s = g.L; sedi = true; }
  } else if (G.s < 6 && G.old) s = max(s, 7);
  if (!sedi && seg === g) { // vyberá si voľný pruh
    G.clT -= dt; const plno = l => g.ents.some(e => !e.deco && !e.dog && e.root.visible && abs(e.x - LANES[l]) < 1.7 && e.s > s - 3 && e.s < s + 9);
    if (G.clT < 0 || (plno(G.cl) && G.clT < .8)) { const o = [G.cl - 1, G.cl + 1, G.cl].filter(l => l >= 1 && l <= 3 && !plno(l)); if (o.length) G.cl = pick(o); G.clT = .9 + random() * 1.3; }
    x = LANES[G.cl] * .85; for (const e of g.ents) if (!e.deco && !e.dog && !e.hit && abs(e.x - x) < (e.hw || .4) + .6) { const q = abs(e.s - s); if (q < 4.2) y = max(y, (min(e.h, e.veh ? (e.h > 5 ? 3 : 1.75) : 1.6) + .15) * min(1, (4.2 - q) / 1.8)); }
  }
  wpos(seg, x, s, ct); const dx = ct.x - G.cs.x, dz = ct.z - G.cs.z, d = Math.hypot(dx, dz), vm = max(G.v * 1.7 + 7, 13), m = min(d * (1 - Math.exp(-9 * dt)), vm * dt);
  if (d > .001) { G.cs.x += dx / d * m; G.cs.z += dz / d * m; } { // odskočí skôr, než by na ňu pán dočiahol
    const pp = wpos(g, G.x, G.s, V), ex = G.cs.x - pp.x, ez = G.cs.z - pp.z, r = Math.hypot(ex, ez) || 1, R = 3.2; if (r < R) { G.cs.x = pp.x + ex / r * R; G.cs.z = pp.z + ez / r * R; }
  } G.cs.y = damp(G.cs.y, y, 11, dt); G.cv = damp(G.cv, m / dt, 8, dt);
  const stoji = G.cv < 2.5; G.cYaw += wrap((stoji ? G.yaw + PI + sin(cas * 2) * .3 : d > .25 || G.v > 3 ? (d > .6 ? Math.atan2(-dx, -dz) : seg.yaw) : G.cYaw) - G.cYaw) * (1 - Math.exp(-10 * dt));
  G.cPh += G.cv * dt * 1.05; skraba.root.position.copy(G.cs); skraba.root.rotation.y = G.cYaw; skraba.pose(G.cPh, cas, stoji ? .06 : 1, stoji ? 0 : (cas % 4.2 < 2.9 ? 1 : 0)); if (stoji) skraba.root.position.y += abs(sin(cas * 6)) * .18;
  skraba.tien.position.set(G.cs.x, .05 + (y > 1 && sedi ? 1.3 : 0), G.cs.z); skraba.tien.rotation.y = G.cYaw;
  if (random() < dt * .13) Z.mnau(); if (G.fall > 0 && G.fall < 1.1 && !G.smiech) { G.smiech = 1; povedz(skraba.root, pick(['Mňau-ha-ha!', 'Nechytíš ma!', 'Tery je môj!']), 2.6, 1.4); Z.mnau(); } if (G.fall <= 0) G.smiech = 0;
}
const look = new T.Vector3();
function kamera(dt) {
  const g = G.seg, left = g.L - G.s, lead = G.smer && G.smer !== 'S' ? YAW[G.smer] * .75 * clamp(1 - left / 14, 0, 1) : 0, up = cam.aspect < .7;
  G.camYaw += wrap(g.yaw + lead - G.camYaw) * (1 - Math.exp(-6.5 * dt)); const p = wpos(g, G.x * .82, G.s, V), sy = sin(G.camYaw), cy = cos(G.camYaw), B = (up ? 8.4 : 7.2) + (G.boost > 0 ? .9 : 0), H = up ? 6.9 : 5.6;
  cam.position.set(p.x + sy * B, H, p.z + cy * B); look.set(p.x - sy * 9, up ? 1 : 1.3, p.z - cy * 9); if (G.shake > 0) { cam.position.x += (random() - .5) * G.shake * .8; cam.position.y += (random() - .5) * G.shake * .8; }
  // mačka nesmie opustiť obraz: keď je príliš na kraji, kamera sa za ňou otočí
  const kx = G.cs.x - cam.position.x, kz = G.cs.z - cam.position.z, lx = look.x - cam.position.x, lz = look.z - cam.position.z;
  const uh = wrap(Math.atan2(-kx, -kz) - Math.atan2(-lx, -lz)), lim = Math.atan(Math.tan(cam.fov * PI / 360) * cam.aspect) * .78, o = uh - clamp(uh, -lim, lim);
  if (o) { const c = cos(o), q = sin(o); look.x = cam.position.x + lx * c + lz * q; look.z = cam.position.z - lx * q + lz * c; }
  cam.lookAt(look); grass.position.x = clouds.position.x = p.x; grass.position.z = clouds.position.z = p.z;
}
function bubliny(dt) { for (const b of bubbles) if (b.t > 0) { b.t -= dt; b.obj?.getWorldPosition(b.s.position); b.s.position.y += b.h; const k = clamp(cam.position.distanceTo(b.s.position) * .34, 2.4, 6) * min(1, b.t * 6); b.s.scale.set(k, k * .344, 1); if (b.t <= 0) { b.s.visible = false; b.obj = null; } } }

/* ---------- obrazovky ---------- */
const srdce = '<svg viewBox="0 0 32 29"><path d="M16 27C6 19 2 14 2 9a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 5-4 10-14 18z"/></svg>';
function srdcia() { $('zivoty').innerHTML = [0, 1, 2].map(i => `<i class="${i < (G?.zivoty ?? 3) ? '' : 'pryc'}">${srdce}</i>`).join(''); $('zivoty').setAttribute('aria-label', `Životy: ${G?.zivoty ?? 3}`); }
function ukaz(s) { stav = s; document.body.dataset.stav = s; }
function start() { zapni(); nova(); ukaz('hra'); hudba(true, () => G?.boost > 0); Z.mnau(); $('tip').className = 'on'; setTimeout(() => $('tip').className = '', 5200); document.activeElement?.blur(); }
function pauza() { if (stav === 'hra') { ukaz('pauza'); spi(true); } else if (stav === 'pauza') { spi(false); ukaz('hra'); } }
function koniec() {
  const m = Math.floor(G.naj), novy = m > rekord; if (novy) { rekord = m; try { localStorage.setItem(REK, m); } catch { } }
  $('v-naj').textContent = m + ' m'; $('v-spolu').textContent = Math.floor(G.spolu) + ' m'; $('v-rek').textContent = rekord + ' m'; $('novy').hidden = !novy; hudba(false); Z.koniec(); ukaz('koniec');
}
function tabula() {
  $('metre').textContent = Math.floor(G.bez); $('najviac').textContent = Math.floor(G.naj); $('boost').style.setProperty('--b', max(0, G.boost / 8)); $('boost').classList.toggle('on', G.boost > 0);
  const z = zona() && G.fall <= 0; $('zaboc').className = z ? 'on' : ''; $('rovno').hidden = G.seg.tee;
}
$('start').onclick = $('znova').onclick = start; $('dalej').onclick = $('b-pauza').onclick = pauza;
let ticho = false; $('b-zvuk').onclick = e => { ticho = !ticho; stlm(ticho); e.currentTarget.classList.toggle('off', ticho); e.currentTarget.setAttribute('aria-pressed', ticho); e.currentTarget.blur(); };
const zmena = d => ev => { ev.preventDefault(); ev.stopPropagation(); vstup(d); }; $('vlavo').addEventListener('pointerdown', zmena('L')); $('vpravo').addEventListener('pointerdown', zmena('R'));
const KEY = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowUp: 'U', KeyW: 'U', Space: 'U', ArrowDown: 'D', KeyS: 'D', KeyP: 'P', Escape: 'P' };
addEventListener('keydown', e => { const k = KEY[e.code]; if ((e.code === 'Enter' || e.code === 'Space') && (stav === 'menu' || stav === 'koniec') && !e.repeat) { e.preventDefault(); return start(); } if (!k) return; e.preventDefault(); if (!e.repeat) vstup(k); });
let tx = 0, ty = 0, tid = null; const c = $('c');
c.addEventListener('pointerdown', e => { tid = e.pointerId; tx = e.clientX; ty = e.clientY; });
addEventListener('pointermove', e => { if (e.pointerId !== tid) return; const x = e.clientX - tx, y = e.clientY - ty; if (max(abs(x), abs(y)) < 30) return; vstup(abs(x) > abs(y) ? (x < 0 ? 'L' : 'R') : (y < 0 ? 'U' : 'D')); tx = e.clientX; ty = e.clientY; if (abs(x) > abs(y)) tid = null; });
addEventListener('pointerup', () => tid = null); addEventListener('pointercancel', () => tid = null);
document.addEventListener('visibilitychange', () => { if (document.hidden && stav === 'hra') pauza(); });

nova(); ukaz('menu'); let pred = performance.now();
function snimka(t) { requestAnimationFrame(snimka); const dt = clamp((t - pred) / 1000, .001, .05); pred = t; if (stav === 'hra') { krok(dt); bubliny(dt); tabula(); } if (stav !== 'menu') renderer.render(scene, cam); }
krok(.016); requestAnimationFrame(snimka);
window.__hra = { get G() { return G; }, krok, vstup, start, zona, render: () => { bubliny(.001); tabula(); renderer.render(scene, cam); }, renderer, scene, cam, pan, skraba, pes, T, stop: () => ukaz('test') };
