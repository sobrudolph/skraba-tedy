// Ulice, križovatky, domy, stromy, autá a prekážky
import * as T from 'three';
import { part as P, bakeGeo, meshOf, toonMat, flatMat, lineMat, G } from './toon.js';
export const LANES = [-6, -3, 0, 3, 6];
const { PI, random } = Math, pick = a => a[random() * a.length | 0], K = '#26242a';

export const roofGeo = (() => { const s = new T.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); return g; })();
const WALL = ['#f3cd6b', '#e2705c', '#9bd6b2', '#8dc4ea']; export const ROOF = ['#b8452f', '#4e5a78', '#8a4a35', '#3f7f83'];

// zberač statickej grafiky: výplň, linky, plochy bez tieňa a fasády
class Chunk {
  constructor() { this.fill = []; this.flat = []; this.fac = []; }
  add(...q) { this.fill.push(...q); }
  ground(c, x, y, z, w, h, d) { this.flat.push(P(G.box, c, [x, y, z], [0, 0, 0], [w, h, d], false)); }
  facade(i, x, y, z, ry, w, h) {
    const g = new T.PlaneGeometry(w, h), u = g.attributes.uv;
    for (let k = 0; k < u.count; k++) u.setX(k, (i + .004 + u.getX(k) * .992) / 4);
    g.rotateY(ry); g.translate(x, y + h / 2, z); this.fac.push(g);
  }
  build(facMat) {
    const g = new T.Group(), b = bakeGeo(this.fill); g.add(new T.Mesh(b.fill, toonMat), new T.Mesh(b.line, lineMat));
    g.add(new T.Mesh(bakeGeo(this.flat).fill, flatMat));
    if (this.fac.length) {
      const pos = [], uv = [], idx = []; let o = 0;
      for (const f of this.fac) { pos.push(...f.attributes.position.array); uv.push(...f.attributes.uv.array); for (const i of f.index.array) idx.push(i + o); o += 4; }
      const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); m.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); m.setIndex(idx); g.add(new T.Mesh(m, facMat));
    }
    return g;
  }
}
function house(c, side, z, i) { // side -1 vľavo, 1 vpravo
  const h = 8.5 + random() * 3, x = side * 13.1;
  c.add(P(G.box, WALL[i], [x, h / 2, z], [0, 0, 0], [8, h, 5.9]), P(roofGeo, pick(ROOF), [x, h, z], [0, 0, 0], [8.9, 2.6 + random() * 1.6, 6.05]),
    P(G.box, '#a5563f', [x + side, h + 2.4, z + 1.4], [0, 0, 0], [.8, 2.4, .8]), P(G.box, '#6b5a54', [x + side, h + 3.6, z + 1.4], [0, 0, 0], [1.05, .25, 1.05]));
  c.facade(i, side * 9.07, 0, z, -side * PI / 2, 5.8, h);
}
function tree(c, x, z) {
  const s = .85 + random() * .45, g = pick(['#5fae3f', '#7cbf45', '#4a9a4b']);
  c.add(P(G.taper, '#8a5a35', [x, 1.1 * s, z], [0, 0, 0], [.2, 2.2 * s, .2]), P(G.ico, g, [x, 3 * s, z], [0, random() * 3, 0], [1.15 * s, 1.1 * s, 1.15 * s]),
    P(G.ico, g, [x + .35, 3.9 * s, z + .4], [0, 1, 0], .8 * s), P(G.ico, g, [x - .3, 3.6 * s, z - .6], [0, 2, 0], .75 * s));
}
function lamp(c, x, z) {
  const d = -Math.sign(x);
  c.add(P(G.stick, '#3d5a52', [x, 2.3, z], [0, 0, 0], [.08, 4.6, .08]), P(G.box, '#3d5a52', [x + d * .5, 4.6, z], [0, 0, 0], [1.1, .1, .1]), P(G.ball, '#ffe98a', [x + d, 4.45, z], [0, 0, 0], [.25, .2, .25]));
}
function street(facMat, n) {
  const L = 36 + n * 6, c = new Chunk(), a = 9, len = L - 18, mid = -(a + len / 2);
  c.ground('#8d8f98', 0, -.1, mid, 9.4, .2, len);
  for (const s of [-1, 1]) {
    c.add(P(G.box, '#d9cdb4', [s * 6.15, 0, mid], [0, 0, 0], [2.9, .24, len])); c.ground('#86c45a', s * 8.4, 0, mid, 1.6, .2, len);
    for (let z = a + 1.5; z < L - a; z += 3) c.ground('#b5a88e', s * 6.15, .1, -z, 2.8, .05, .06);
    for (let k = 0, last = -1; k < n; k++) { let i; do i = random() * 4 | 0; while (i === last); last = i; house(c, s, -(21 + k * 6), i); }
    for (let z = 20 + random() * 5; z < L - 18; z += 9 + random() * 5) random() < .68 ? tree(c, s * 8.35, -z) : lamp(c, s * 8.1, -z);
  }
  for (let z = a + 4; z < L - a - 3; z += 6) for (const x of [-1.5, 1.5]) c.ground('#f4f1e4', x, .003, -z, .16, .02, 2.6);
  return { L, geo: c.build(facMat) };
}
function cross(facMat, tee) { // stred križovatky je v bode 0
  const c = new Chunk(); c.ground('#8d8f98', 0, -.1, 0, 18, .2, 18);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const i = random() * 4 | 0, h = 10 + random() * 2;
    c.add(P(G.box, '#d9cdb4', [x * 6.85, 0, z * 6.85], [0, 0, 0], [4.3, .24, 4.3]));
    c.add(P(G.box, WALL[i], [x * 13.4, h / 2, z * 13.4], [0, 0, 0], [8.6, h, 8.6]), P(G.spike, pick(ROOF), [x * 13.4, h + 1.7, z * 13.4], [0, PI / 4, 0], [6.9, 3.4, 6.9]));
    c.facade(i, x * 9.05, 0, z * 13.4, -x * PI / 2, 8.5, h); c.facade(i, x * 13.4, 0, z * 9.05, z > 0 ? PI : 0, 8.5, h);
  }
  const zebra = (ry) => { for (let k = -4; k <= 4; k++) { const q = P(G.box, '#f4f1e4', [k, .004, 7.6], [0, 0, 0], [.5, .02, 2], false); q.m.premultiply(new T.Matrix4().makeRotationY(ry)); c.flat.push(q); } };
  zebra(0); zebra(PI / 2); zebra(-PI / 2);
  if (!tee) zebra(PI); else {
    c.add(P(G.box, '#d9cdb4', [0, 0, -7.4], [0, 0, 0], [9.6, .24, 3.4]), P(G.box, '#c96a4b', [0, .6, -6.6], [0, 0, 0], [13, 1.2, .7]), P(G.box, '#e9dcc2', [0, 1.26, -6.6], [0, 0, 0], [13.3, .16, .95]));
    for (const s of [-1, 1]) for (const k of [1.6, 3.4, 5.2]) for (const u of [-1, 1]) c.fill.push(P(G.box, '#ffffff', [s * k, .62 + u * .17, -6.22], [0, 0, s * u * -.75], [.52, .16, .05], false));
    for (const [x, i] of [[-6, 0], [0, 2], [6, 3]]) { c.add(P(G.box, WALL[i], [x, 5, -13.2], [0, 0, 0], [5.95, 10 + (i % 2), 8]), P(roofGeo, pick(ROOF), [x, 10, -13.2], [0, PI / 2, 0], [8.6, 3, 6])); c.facade(i, x, 0, -9.12, 0, 5.8, 10); }
  }
  return c.build(facMat);
}
export function makeStreets(tex) {
  const m = new T.MeshBasicMaterial({ map: tex });
  return { rovne: [14, 17, 20, 23].map(n => street(m, n)), kriz: [cross(m, false), cross(m, false)], tee: [cross(m, true), cross(m, true)] };
}
export const cloneChunk = g => { const o = new T.Group(); for (const m of g.children) { const q = new T.Mesh(m.geometry, m.material); q.frustumCulled = m.frustumCulled; o.add(q); } return o; };

/* ---------- vozidlá a prekážky ---------- */
function car(c) { // predok -Z
  const w = [[.95, -1.35], [-.95, -1.35], [.95, 1.35], [-.95, 1.35]].flatMap(([x, z]) => [P(G.cyl, K, [x, .4, z], [0, 0, PI / 2], [.4, .26, .4]), P(G.cyl, '#d8d8dc', [x * 1.13, .4, z], [0, 0, PI / 2], [.2, .06, .2], false)]);
  return bakeGeo([...w, P(G.ball, c, [0, .72, 0], [0, 0, 0], [1.12, .48, 2.25]), P(G.ball, '#a9dcf0', [0, 1.1, .15], [0, 0, 0], [.88, .55, 1.2]), P(G.ball, c, [0, 1.34, .15], [0, 0, 0], [.86, .33, 1.12]),
    P(G.box, c, [0, 1.15, .15], [0, 0, 0], [1.72, .5, .14], false), P(G.box, '#e6e6ea', [0, .5, -2.15], [0, 0, 0], [1.5, .16, .2]), P(G.box, '#e6e6ea', [0, .5, 2.15], [0, 0, 0], [1.5, .16, .2]),
    ...[1, -1].flatMap(s => [P(G.ball, '#fff6b8', [s * .6, .85, -1.86], [0, 0, 0], [.21, .21, .12]), P(G.ball, '#e0352b', [s * .62, .82, 1.88], [0, 0, 0], [.16, .13, .1])])]);
}
function van(c) {
  const w = [[1, -1.6], [-1, -1.6], [1, 1.6], [-1, 1.6]].map(([x, z]) => P(G.cyl, K, [x, .42, z], [0, 0, PI / 2], [.42, .28, .42]));
  return bakeGeo([...w, P(G.box, c, [0, 1.65, .5], [0, 0, 0], [2.15, 2.3, 3.9]), P(G.box, c, [0, 1.15, -1.95], [0, 0, 0], [2.05, 1.3, 1.2]), P(G.box, '#a9dcf0', [0, 1.9, -1.6], [-.35, 0, 0], [1.85, .85, .5]),
    P(G.box, '#fff', [0, 1.8, 2.47], [0, 0, 0], [1.7, 1.5, .04]), P(G.box, '#e6e6ea', [0, .55, 2.5], [0, 0, 0], [2.1, .2, .15]), ...[1, -1].flatMap(s => [P(G.ball, '#fff6b8', [s * .7, .95, -2.55], [0, 0, 0], [.2, .2, .1]), P(G.box, '#e0352b', [s * .9, .85, 2.48], [0, 0, 0], [.2, .3, .08])])]);
}
const cars = ['#4aa3c7', '#e0523f', '#f0b52f', '#6fb56a', '#c77fc0'].map(car), vans = [van('#f0e6d2'), van('#79b7d9')];
const props = {
  zabrana: bakeGeo([P(G.box, '#fff', [0, .72, 0], [0, 0, 0], [2.3, .34, .12]), ...[-.8, 0, .8].map(x => P(G.box, '#e0352b', [x, .72, -.005], [0, 0, .5], [.26, .33, .13], false)), ...[-.9, .9].flatMap(x => [P(G.box, '#6e6a68', [x, .4, 0], [0, 0, 0], [.1, .8, .1]), P(G.box, '#6e6a68', [x, .06, 0], [0, 0, 0], [.14, .1, .8])]), P(G.ball, '#ffa62b', [.9, 1, 0], [0, 0, 0], .13)]),
  kuzele: bakeGeo([-.75, 0, .75].flatMap(x => [P(G.cone, '#f47a20', [x, .45, 0], [0, 0, 0], [.27, .9, .27]), P(G.cyl, '#fff', [x, .42, 0], [0, 0, 0], [.165, .16, .165], false), P(G.box, '#f47a20', [x, .05, 0], [0, 0, 0], [.66, .09, .66])])),
  hydrant: bakeGeo([P(G.cyl, '#d8342c', [0, .4, 0], [0, 0, 0], [.22, .75, .22]), P(G.ball, '#d8342c', [0, .8, 0], [0, 0, 0], [.25, .2, .25]), P(G.cyl, '#f0c820', [0, .5, 0], [0, 0, PI / 2], [.11, .7, .11]), P(G.cyl, '#d8342c', [0, .06, 0], [0, 0, 0], [.33, .12, .33])]),
  kos: bakeGeo([P(G.taper, '#4f8f6a', [0, .45, 0], [PI, 0, 0], [.42, .9, .42]), P(G.ball, '#f3f0e0', [.1, .9, 0], [0, 0, 0], [.2, .16, .2]), P(G.ball, '#e8a33a', [-.14, .9, .08], [0, 0, 0], .13)]),
  // cez celú ulicu: popod bielizeň sa treba šmyknúť, plot sa preskakuje
  bielizen: bakeGeo([...[-7.7, 7.7].map(x => P(G.cyl, '#8a5a35', [x, 1.5, 0], [0, 0, 0], [.12, 3, .12])), P(G.cyl, '#f4f1e4', [0, 2.75, 0], [0, 0, PI / 2], [.035, 15.4, .035]),
    ...[['#fff', 1.3], ['#e0523f', .8], ['#4aa3c7', 1.1], ['#f0b52f', .7], ['#fff', 1.4], ['#c77fc0', .8], ['#6fb56a', 1.2], ['#e0523f', .9], ['#8dc4ea', 1.3]].flatMap(([c, w], i) => { const x = -6.4 + i * 1.6; return [P(G.box, c, [x, 2.05, 0], [0, 0, (i % 3 - 1) * .06], [w, 1.35, .09]), P(G.box, K, [x - w * .35, 2.76, 0], [0, 0, 0], [.07, .2, .14], false), P(G.box, K, [x + w * .35, 2.76, 0], [0, 0, 0], [.07, .2, .14], false)]; })]),
  plot: bakeGeo([P(G.box, '#fff', [0, .62, 0], [0, 0, 0], [15, .3, .12]), ...[...Array(12)].map((_, i) => P(G.box, '#e0352b', [-6.9 + i * 1.25, .62, 0], [0, 0, .5], [.3, .3, .14], false)), ...[-7, -4.5, -1.5, 1.5, 4.5, 7].map(x => P(G.box, '#6e6a68', [x, .35, 0], [0, 0, 0], [.12, .7, .5]))]),
  supka: bakeGeo([P(G.cone, '#f7de2f', [0, .3, 0], [0, 0, 0], [.17, .55, .17]), ...[0, 1, 2, 3].map(i => P(G.ball, '#f7de2f', [Math.sin(i * PI / 2 + .4) * .36, .1, Math.cos(i * PI / 2 + .4) * .36], [0, i * PI / 2 + .4, 0], [.14, .07, .36])), P(G.ball, '#5b4a20', [0, .58, 0], [0, 0, 0], .07)]),
  krabice: bakeGeo([P(G.box, '#d3a467', [-.3, .35, 0], [0, .2, 0], [.75, .7, .7]), P(G.box, '#c28f52', [.45, .3, .1], [0, -.3, 0], [.65, .6, .6]), P(G.box, '#f3e3b8', [-.3, .36, 0], [0, .2, 0], [.14, .72, .72], false)])
};
const shadowMat = new T.MeshBasicMaterial({ color: 0x1b1b30, transparent: true, opacity: .26, depthWrite: false }), disc = new T.CircleGeometry(1, 20).rotateX(-PI / 2);
export function shadow(rx, rz) { const m = new T.Mesh(disc, shadowMat); m.scale.set(rx, 1, rz); m.position.y = .03; return m; }
const withShadow = (o, a, b) => { o.add(shadow(a, b)); return o; };
export const SPEC = {
  auto: { hw: 1, hl: 2.15, h: 1.45, make: () => withShadow(meshOf(pick(cars)), 1.35, 2.5) }, dodavka: { hw: 1.05, hl: 2.5, h: 9, make: () => withShadow(meshOf(pick(vans)), 1.4, 2.8) },
  zabrana: { hw: 1.1, hl: .3, h: .9 }, kuzele: { hw: .95, hl: .35, h: .85 }, hydrant: { hw: .35, hl: .35, h: .95 }, kos: { hw: .42, hl: .42, h: 1 }, krabice: { hw: .7, hl: .45, h: .75 },
  bielizen: { hw: 8, hl: .15, h: 9, pod: 1 }, plot: { hw: 8, hl: .2, h: .8 }, supka: { hw: .5, hl: .45, h: .5 }
};
for (const k in props) SPEC[k].make = () => withShadow(meshOf(props[k]), SPEC[k].hw * 1.1, SPEC[k].hl + .3);
// fazuľka na zbieranie
export const FAZ = bakeGeo([P(G.ball, '#b5452c', [0, .17, 0], [0, 0, .55], [.2, .25, .19]), P(G.ball, '#b5452c', [0, -.17, 0], [0, 0, -.55], [.2, .25, .19]), P(G.ball, '#f6cdb8', [.13, .24, -.12], [0, 0, .5], [.05, .09, .05], false)]);
export function makeClouds() {
  const g = new T.Group(), f = toonMat.clone(), l = lineMat.clone(); f.fog = false; l.fog = false; l.uniforms.w.value = .05;
  for (let i = 0; i < 9; i++) {
    const b = bakeGeo([0, 1, 2, 3].map(k => P(G.lowball, '#fff', [(k - 1.5) * 6, k % 2 ? 1.6 : 0, 0], [0, 0, 0], [5.5, 3.6 + (k % 2) * 1.5, 3]))), o = new T.Group(), a = i / 9 * PI * 2 + random() * .3;
    o.add(new T.Mesh(b.fill, f), new T.Mesh(b.line, l)); o.position.set(Math.sin(a) * 190, 42 + random() * 45, Math.cos(a) * 190); o.rotation.y = a; g.add(o);
  }
  return g;
}
