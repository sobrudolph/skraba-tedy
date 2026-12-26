// Postavy podľa detských kresieb. Všetky sa pozerajú smerom -Z.
import * as T from 'three';
import { part as P, pivot, G } from './toon.js';
const K = '#1d1b1c', W = '#ffffff', { sin, cos, PI, abs, max } = Math;
const tube = (pts, r, seg = 18) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, 9);

/* ---------- PÁN FAZUĽKA ---------- */
const HLAVA = new T.LatheGeometry(new T.SplineCurve([[0, -.05], [.07, -.02], [.17, .06], [.35, .15], [.46, .24], [.475, .33], [.445, .47], [.43, .62], [.425, .78], [.36, .95], [.2, 1.05], [0, 1.08]].map(p => new T.Vector2(max(0, p[0]), p[1]))).getPoints(34).map(p => new T.Vector2(max(0, p.x), p.y)), 32);
const KRAV = new T.ConeGeometry(1, 1, 4).rotateY(PI / 4), OBLUK = new T.TorusGeometry(1, .16, 6, 16, PI);
export function makePan() {
  const skin = '#f3c9b2', grey = '#9b9a96', dark = '#2b2a2e', brown = '#7a2d16';
  const root = new T.Group(), body = pivot(root, [0, 1.12, 0]);
  const torso = pivot(body, [0, 0, 0], [
    // rozopnuté sako: hore úzke, dolu široké, vpredu vidno košeľu
    P(G.taper, grey, [0, .42, .03], [0, 0, 0], [.35, .84, .24]),
    P(G.taper, W, [0, .43, -.075], [0, 0, 0], [.2, .8, .17]),
    P(G.box, '#7f7e7a', [.14, .52, -.17], [-.12, .3, .17], [.075, .5, .04]), P(G.box, '#7f7e7a', [-.14, .52, -.17], [-.12, -.3, -.17], [.075, .5, .04]),
    P(G.spike, '#7f7e7a', [.2, .36, -.2], [0, .3, -1.9], [.07, .13, .03]), P(G.spike, '#7f7e7a', [-.2, .36, -.2], [0, -.3, 1.9], [.07, .13, .03]),
    P(KRAV, '#d8342c', [0, .77, -.21], [PI, 0, 0], [.075, .1, .04]), P(KRAV, '#d8342c', [0, .52, -.25], [-.1, 0, 0], [.105, .42, .035]), P(KRAV, '#d8342c', [0, .27, -.272], [PI - .1, 0, 0], [.105, .11, .035]),
    P(G.cyl, dark, [0, .02, 0], [0, 0, 0], [.27, .16, .2]),
    P(G.box, '#f0c820', [0, .03, -.2], [0, 0, 0], [.16, .12, .05]),
    P(G.box, dark, [0, .03, -.225], [0, 0, 0], [.085, .055, .03], false),
    P(G.cyl, skin, [0, 1.0, 0], [0, 0, 0], [.075, .46, .075])]);
  const hr = '#232022', usko = s => [
    P(G.ball, skin, [s * .5, .55, .03], [0, s * .25, s * .55], [.15, .115, .05]),
    P(OBLUK, K, [s * .515, .555, -.022], [0, s * .25, s * .55 - PI / 2 + (s < 0 ? PI : 0)], [.066, .085, .05], false)];
  // hlava podľa kresby: vysoké čelo, široké líca, dolu sa zužuje do tenkého krku
  const head = pivot(torso, [0, 1.17, 0], [
    P(HLAVA, skin, [0, 0, 0], [0, 0, 0], [1, 1, .8]),
    P(G.ball, hr, [0, .98, .03], [.12, 0, 0], [.35, .24, .33]),
    P(G.ball, hr, [0, .68, .15], [0, 0, 0], [.43, .4, .28]),
    P(G.ball, hr, [.4, .85, .05], [0, 0, -.25], [.14, .19, .18]), P(G.ball, hr, [-.4, .85, .05], [0, 0, .25], [.14, .19, .18]),
    P(G.ball, hr, [.435, .67, .03], [0, 0, 0], [.05, .15, .1]), P(G.ball, hr, [-.435, .67, .03], [0, 0, 0], [.05, .15, .1]),
    ...usko(1), ...usko(-1),
    P(G.ball, W, [.205, .56, -.29], [0, -.3, 0], [.115, .125, .07]), P(G.ball, W, [-.205, .57, -.29], [0, .3, 0], [.1, .11, .07]),
    P(G.lowball, K, [.185, .55, -.362], [0, 0, 0], [.034, .038, .02], false), P(G.lowball, K, [-.185, .56, -.362], [0, 0, 0], [.034, .038, .02], false),
    P(G.ball, hr, [.215, .755, -.29], [0, -.4, .05], [.095, .052, .05], false), P(G.ball, hr, [-.215, .775, -.285], [0, .4, -.3], [.095, .056, .05], false),
    P(G.ball, skin, [0, .4, -.4], [0, 0, 0], [.095, .075, .13]), P(G.ball, skin, [.09, .375, -.36], [0, 0, 0], [.055, .048, .07]), P(G.ball, skin, [-.09, .375, -.36], [0, 0, 0], [.055, .048, .07]),
    P(G.ball, '#c9705d', [0, .235, -.335], [.15, 0, 0], [.16, .085, .06]),
    P(OBLUK, K, [0, .265, -.392], [.15, 0, PI], [.095, .05, .05], false),
    P(G.lowball, K, [-.285, .34, -.3], [0, .4, 0], [.042, .044, .03], false)]);
  head.scale.setScalar(1.32);
  const arm = s => {
    const up = pivot(torso, [s * .235, .76, 0], [P(G.cap, grey, [0, -.2, 0], [0, 0, 0], [.08, .1, .08])]);
    const lo = pivot(up, [0, -.4, 0], [P(G.cap, grey, [0, -.15, 0], [0, 0, 0], [.08, .08, .08]), P(G.ball, brown, [0, 0, .06], [0, 0, 0], [.07, .1, .045]),
      P(G.cyl, W, [0, -.32, 0], [0, 0, 0], [.085, .06, .085]), P(G.ball, skin, [0, -.43, 0], [0, 0, 0], [.09, .1, .05]),
      P(G.cap, skin, [-.05, -.54, 0], [0, 0, -.2], [.028, .035, .028]), P(G.cap, skin, [0, -.56, 0], [0, 0, 0], [.028, .035, .028]), P(G.cap, skin, [.05, -.54, 0], [0, 0, .2], [.028, .035, .028])]);
    return { up, lo };
  };
  const leg = s => {
    const up = pivot(body, [s * .14, 0, 0], [P(G.cap, dark, [0, -.24, 0], [0, 0, 0], [.105, .12, .105])]);
    const lo = pivot(up, [0, -.5, 0], [P(G.cap, dark, [0, -.22, 0], [0, 0, 0], [.09, .12, .09]), P(G.ball, '#4c4a50', [0, -.53, -.08], [0, 0, 0], [.11, .075, .2])]);
    return { up, lo };
  };
  const R = arm(1), L = arm(-1), RL = leg(1), LL = leg(-1);
  return {
    root, body, head,
    run(ph, k = 1) {
      const a = sin(ph), b = -a;
      body.position.y = 1.12 + abs(cos(ph)) * .12 * k; body.rotation.set(-.2 * k, 0, 0); torso.rotation.set(0, a * .16, 0);
      RL.up.rotation.x = a * 1.05 * k; LL.up.rotation.x = b * 1.05 * k;
      RL.lo.rotation.x = -(.35 + Math.max(0, cos(ph)) * 1.25) * k; LL.lo.rotation.x = -(.35 + Math.max(0, -cos(ph)) * 1.25) * k;
      // ruky naťahuje dopredu za mačkou
      R.up.rotation.set(1.25 * k + b * .45, 0, .22); L.up.rotation.set(1.25 * k + a * .45, 0, -.22);
      R.lo.rotation.x = L.lo.rotation.x = .3 * k; head.rotation.set(.14 * k, -a * .12, sin(ph) * .1);
    },
    jump() {
      body.position.y = 1.15; body.rotation.set(-.1, 0, 0); RL.up.rotation.x = 1.2; LL.up.rotation.x = -.7; RL.lo.rotation.x = -1; LL.lo.rotation.x = -.9;
      R.up.rotation.set(2.6, 0, .5); L.up.rotation.set(2.6, 0, -.5); R.lo.rotation.x = L.lo.rotation.x = .1;
    },
    slide() { // šmyk po zadku
      body.position.y = .42; body.rotation.set(1.15, 0, 0); torso.rotation.y = 0; RL.up.rotation.x = .35; LL.up.rotation.x = .05; RL.lo.rotation.x = -.15; LL.lo.rotation.x = -.5;
      R.up.rotation.set(-.6, 0, .9); L.up.rotation.set(-.6, 0, -.9); R.lo.rotation.x = L.lo.rotation.x = .2; head.rotation.set(-.75, 0, 0);
    },
    fall(t) { // t 0..1: letí na nos a potom vstane
      const d = Math.min(1, t * 4.5), up = Math.max(0, (t - .72) / .28), f = d * (1 - up);
      body.position.y = 1.12 - .9 * f; body.rotation.set(-1.5 * f, 0, sin(t * 26) * .05 * f); torso.rotation.y = 0;
      R.up.rotation.set(2.7 * f, 0, .6 * f); L.up.rotation.set(2.7 * f, 0, -.6 * f); R.lo.rotation.x = L.lo.rotation.x = .2;
      RL.up.rotation.x = .1 * f; LL.up.rotation.x = -.1 * f; RL.lo.rotation.x = -abs(sin(t * 20)) * f; LL.lo.rotation.x = -abs(cos(t * 20)) * f; head.rotation.set(.9 * f, 0, 0);
    }
  };
}

/* ---------- MEDVEDÍK TEDY (labky má prázdne) ---------- */
export function makeTery() {
  const b = '#9a4e35', o = '#e8821e', root = new T.Group();
  pivot(root, [0, 0, 0], [P(G.ball, b, [0, 0, 0], [0, 0, 0], [.19, .27, .16])]);
  const head = pivot(root, [0, .24, 0], [
    P(G.ball, b, [0, .15, 0], [0, 0, 0], [.27, .2, .18]), P(G.cone, b, [0, .04, 0], [PI, 0, 0], [.2, .22, .15]),
    P(G.spike, b, [.25, .31, 0], [PI, PI / 4, .75], [.13, .2, .06]), P(G.spike, b, [-.25, .31, 0], [PI, PI / 4, -.75], [.13, .2, .06]),
    P(G.lowball, K, [.09, .19, -.17], [0, 0, .5], [.022, .055, .02], false), P(G.lowball, K, [-.09, .19, -.17], [0, 0, -.5], [.022, .055, .02], false),
    P(G.ball, '#4d4542', [0, .06, -.17], [0, 0, 0], [.08, .065, .05]), P(G.lowball, W, [0, .065, -.215], [0, 0, 0], [.035, .03, .015], false)]);
  const limb = (p, len) => pivot(root, p, [P(G.cap, b, [0, len / 2, 0], [0, 0, 0], [.07, len / 4, .07]), P(G.ball, o, [0, len + .03, 0], [0, 0, 0], [.085, .1, .085])]);
  const R = limb([.15, .12, 0], .3), L = limb([-.15, .12, 0], .3), r = limb([.09, -.2, 0], .28), l = limb([-.09, -.2, 0], .28);
  return { root, wave(t) { R.rotation.z = -.75 + sin(t * 9) * .4; L.rotation.z = .75 + cos(t * 8) * .4; r.rotation.set(sin(t * 7) * .4, 0, PI - .15); l.rotation.set(-sin(t * 7) * .4, 0, PI + .15); head.rotation.z = sin(t * 6) * .18; } };
}

/* ---------- MAČKA ŠKRABA ---------- */
export function makeSkraba() {
  const y = '#f2dc2e', rd = '#a33a1c', root = new T.Group(), body = pivot(root, [0, 1, 0], [
    P(G.ball, y, [0, 0, 0], [0, 0, 0], [.52, .5, .86]),
    P(G.ball, rd, [-.1, .36, .1], [0, 0, 0], [.27, .16, .27], false),
    P(G.ball, K, [-.34, .12, .5], [0, 0, 0], [.22, .28, .26], false), P(G.ball, K, [.36, .1, .42], [0, 0, 0], [.2, .25, .24], false),
    P(G.torus, '#2f9a48', [0, .1, -.72], [-.25, 0, 0], [.34, .34, .3]),
    P(G.torus, '#2c7fb8', [0, -.3, -.84], [0, 0, 0], [.07, .07, .09])]);
  const legs = [[.27, -.55], [-.27, -.55], [.27, .5], [-.27, .5]].map(([x, z]) => pivot(body, [x, -.3, z], [
    P(G.cap, K, [0, -.28, 0], [0, 0, 0], [.13, .16, .13]), P(G.ball, K, [0, -.6, -.07], [0, 0, 0], [.15, .1, .21])]));
  const tp = [[0, 0, 0], [0, .42, .12], [0, .85, .02], [0, 1.25, .16], [0, 1.6, .3]];
  const tail = pivot(body, [0, .3, .72], [
    P(tube(tp, .1), y), P(tube([[0, .72, .035], [0, .82, .02], [0, .96, .035]], .112, 6), K, undefined, undefined, undefined, false),
    P(G.ball, rd, [0, .4, .2], [0, 0, 0], [.07, .1, .05], false),
    P(G.ball, K, [0, 1.72, .32], [.5, 0, 0], [.2, .26, .3]), P(G.ball, K, [0, 1.76, .68], [-.4, 0, 0], [.2, .3, .28])]);
  const w = (x, h, a) => P(G.stick, K, [x * .62, h, -.36], [0, x * .5, PI / 2 + a], [.013, .55, .013], false);
  const head = pivot(body, [0, .34, -.86], [
    P(G.ball, y, [0, .1, 0], [0, 0, 0], [.64, .46, .46]),
    // čierne ucho je odhryznuté, druhé červené
    P(G.spike, K, [.36, .53, 0], [0, .4, -.25], [.19, .28, .12]), P(G.spike, K, [.45, .66, 0], [0, .4, -.1], [.07, .24, .07]),
    P(G.spike, y, [-.36, .56, .02], [0, -.4, .25], [.18, .38, .12]), P(G.spike, rd, [-.36, .54, -.05], [0, -.4, .25], [.12, .3, .1], false),
    // oko * a prižmúrené oko
    ...[0, 1, 2].map(i => P(G.stick, K, [.27, .23, -.44], [0, -.45, i * PI / 3 + .2], [.017, .19, .017], false)),
    P(G.ball, W, [-.24, .22, -.4], [0, 0, 0], [.155, .155, .1]), P(G.lowball, K, [-.22, .18, -.5], [0, 0, 0], [.045, .06, .02], false),
    P(G.ball, '#dcc51f', [-.24, .27, -.405], [.3, 0, 0], [.165, .11, .115], false), P(G.box, K, [-.24, .215, -.51], [0, .1, 0], [.27, .02, .02], false),
    P(G.ball, y, [0, .1, -.44], [0, 0, 0], [.1, .16, .1]), P(G.ball, K, [0, .02, -.54], [0, 0, 0], [.075, .055, .05], false),
    P(G.ball, '#fbf2b0', [.02, -.13, -.42], [0, 0, 0], [.13, .15, .08]),
    w(1, .08, .22), w(1, -.03, -.05), w(-1, .08, -.22), w(-1, -.03, .05)]);
  const tery = makeTery(); tery.root.scale.setScalar(1.25); head.add(tery.root);
  let look = 0;
  return {
    root, head, tery,
    // lookBack 0..1 – otočí hlavu k pánovi a vysmieva sa
    pose(ph, t, k, lookBack) {
      look += (lookBack - look) * .12;
      const g = [0, PI * .55, PI, PI * 1.55];
      legs.forEach((l, i) => l.rotation.x = sin(ph + g[i]) * .95 * k);
      body.position.y = 1 + abs(sin(ph)) * .16 * k; body.rotation.set(sin(ph) * .1 * k, 0, 0);
      tail.rotation.set(sin(t * 5) * .1, 0, sin(t * 4) * .3); head.rotation.set(0, look * 2.6, sin(t * 7) * .07);
      head.position.y = .34 + look * .36;
      tery.root.position.set(-.12 - look * .3, -.74 + look * .4, -.66); tery.root.rotation.set(0, .25, .35 + sin(ph) * .22); tery.wave(t);
    }
  };
}

/* ---------- PES ---------- */
export function makePes(c = '#ecc3b3', small = false) {
  const root = new T.Group(), curls = [];
  for (let i = 0; i < 22; i++) { const a = i * 2.4, h = 1 - 2 * (i + .5) / 22, r = Math.sqrt(1 - h * h); curls.push(P(G.lowball, c, [cos(a) * r * .3, h * .26, sin(a) * r * .42], [0, 0, 0], .17)); }
  const body = pivot(root, [0, .72, 0], [...curls, P(G.ball, c, [0, 0, 0], [0, 0, 0], [.36, .33, .48], false)]);
  const tail = pivot(body, [0, .18, .5], [P(G.cone, c, [0, .32, .14], [.42, 0, 0], [.075, .72, .075])]);
  const legs = [[.2, -.3], [-.2, -.3], [.2, .32], [-.2, .32]].map(([x, z]) => pivot(body, [x, -.22, z], [P(G.stick, '#6b5550', [0, -.2, 0], [0, 0, 0], [.035, .42, .035]), P(G.ball, '#4a4648', [0, -.44, -.05], [0, 0, 0], [.09, .065, .14])]));
  const neck = pivot(body, [0, .22, -.36], [P(G.cyl, c, [0, .22, -.04], [.18, 0, 0], [.13, .55, .13]), P(G.torus, K, [0, .04, 0], [PI / 2 + .2, 0, 0], [.16, .16, .25]), P(G.ball, '#4a9fd0', [0, -.1, -.2], [0, 0, 0], [.07, .07, .04])]);
  const sc = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) sc.push(P(G.lowball, c, [s * .13, -.13 - (i % 2) * .02, -.2 - i * .15], [0, 0, 0], [.1, .13, .1]));
  const head = pivot(neck, [0, .56, -.06], [
    P(G.ball, c, [0, 0, -.1], [0, 0, 0], [.22, .22, .25]), P(G.cap, c, [0, .02, -.55], [PI / 2, 0, 0], [.2, .24, .19]), ...sc,
    P(G.ball, c, [0, .04, -1.08], [0, 0, 0], [.19, .2, .2]), P(G.ball, '#2a2829', [0, .24, -1.0], [.35, 0, 0], [.13, .12, .2]), P(G.lowball, W, [.05, .345, -1.0], [.35, 0, 0], [.025, .02, .07], false),
    P(G.ball, W, [.15, .25, -.14], [0, 0, 0], [.165, .21, .14]), P(G.ball, W, [-.15, .24, -.14], [0, 0, 0], [.165, .19, .14]),
    P(G.lowball, K, [.14, .25, -.28], [0, 0, 0], [.045, .055, .02], false), P(G.lowball, K, [-.14, .24, -.28], [0, 0, 0], [.045, .055, .02], false),
    P(tube([[.12, .38, 0], [.22, .75, .02], [.36, .95, .03], [.5, .72, .03]], .085), c), P(tube([[-.12, .38, 0], [-.2, .8, .02], [-.36, 1.0, .03], [-.54, .9, .03]], .085), c), P(G.lowball, c, [.5, .72, .03], undefined, .087), P(G.lowball, c, [-.54, .9, .03], undefined, .087)]);
  const jaw = pivot(head, [0, -.14, -.12], [P(G.ball, '#8c2a18', [0, -.13, -.14], [.5, 0, 0], [.13, .1, .26]), P(G.ball, '#f56aa0', [.02, -.26, -.3], [.6, 0, 0], [.07, .19, .035])]);
  if (small) root.scale.setScalar(.8);
  return {
    root, neck, pose(ph, t, k, bark = 0) {
      const g = [0, PI * .5, PI, PI * 1.5]; legs.forEach((l, i) => l.rotation.x = sin(ph + g[i]) * 1.0 * k);
      body.position.y = .72 + abs(sin(ph)) * .14 * k; tail.rotation.z = sin(t * 16) * .55; head.rotation.set(bark * .3 + sin(t * 5) * .05, 0, 0); jaw.rotation.x = -bark * .5;
    }
  };
}

/* ---------- ĽUDIA NA ULICI ---------- */
const looks = [
  { top: '#3f83c9', leg: '#3a3550', hair: '#6a3d1e', hat: 0, big: 1.0 }, { top: '#d9568c', leg: '#7a3b7e', hair: '#d8a02a', hat: 0, big: .95, bun: 1 },
  { top: '#4c9c5a', leg: '#57503f', hair: '#cfcac4', hat: '#6d5a3c', big: 1.15 }, { top: '#e98b2f', leg: '#2f5277', hair: '#26222a', hat: '#c7382f', big: .9 },
  { top: '#8a62b8', leg: '#444', hair: '#b9b4b0', hat: 0, big: 1.1, bun: 1, bag: 1 }];
export const pplCount = looks.length;
export function makeClovek(i) {
  const q = looks[i % looks.length], skin = ['#f3c9b2', '#d99a72', '#f0bfa0', '#8d5a3c', '#f3c9b2'][i % 5], root = new T.Group(), body = pivot(root, [0, .8, 0]);
  pivot(body, [0, 0, 0], [P(G.cap, q.top, [0, .42, 0], [0, 0, 0], [.3 * q.big, .21, .24 * q.big]), P(G.cyl, K, [0, .1, 0], [0, 0, 0], [.27 * q.big, .07, .22 * q.big], false)]);
  const hd = [P(G.ball, skin, [0, .24, 0], [0, 0, 0], [.27, .3, .26]), P(G.ball, q.hair, [0, .36, .06], [0, 0, 0], [.29, .24, .26]), P(G.ball, skin, [0, .2, -.29], [0, 0, 0], [.07, .07, .09]),
    ...[1, -1].flatMap(s => [P(G.ball, W, [s * .1, .29, -.24], [0, 0, 0], [.075, .08, .05]), P(G.lowball, K, [s * .09, .28, -.29], [0, 0, 0], [.028, .032, .015], false), P(G.box, K, [s * .11, .39, -.26], [0, 0, s * .4], [.15, .04, .04], false)]),
    P(G.box, '#5a1a18', [0, .07, -.25], [0, 0, 0], [.13, .045, .03], false)];
  if (q.bun) hd.push(P(G.ball, q.hair, [0, .64, .08], [0, 0, 0], .13));
  if (q.hat) hd.push(P(G.cyl, q.hat, [0, .47, 0], [0, 0, 0], [.38, .04, .38]), P(G.cyl, q.hat, [0, .58, .02], [0, 0, 0], [.24, .22, .24]));
  const head = pivot(body, [0, .92, 0], hd);
  const arm = s => pivot(body, [s * .32 * q.big, .72, 0], [P(G.cap, q.top, [0, -.22, 0], [0, 0, 0], [.08, .12, .08]), P(G.ball, skin, [0, -.5, 0], [0, 0, 0], .1), ...(q.bag && s > 0 ? [P(G.box, '#b5462f', [0, -.75, 0], [0, 0, 0], [.14, .3, .34])] : [])]);
  const leg = s => pivot(body, [s * .14, .1, 0], [P(G.cap, q.leg, [0, -.36, 0], [0, 0, 0], [.1, .21, .1]), P(G.ball, K, [0, -.82, -.06], [0, 0, 0], [.11, .08, .18])]);
  const R = arm(1), L = arm(-1), r = leg(1), l = leg(-1);
  return {
    root, pose(ph, angry, t) {
      const a = sin(ph); r.rotation.x = a * .6; l.rotation.x = -a * .6; R.rotation.set(-a * .5, 0, .12); L.rotation.set(a * .5, 0, -.12); head.rotation.z = 0; body.rotation.set(0, 0, 0);
      if (angry) { L.rotation.set(2.7 + sin(t * 22) * .4, 0, -.3); head.rotation.z = sin(t * 18) * .13; }
    },
    fall(k) { body.rotation.x = 1.4 * k; }
  };
}
