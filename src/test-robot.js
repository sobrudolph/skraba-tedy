// Robot na testovanie: v konzole prehliadača spusti  await import('/src/test-robot.js'); __hra.start(); __hra.stop(); bot(20000)
window.bot = function (maxSteps, stopFn) {
  const h = __hra, L = [-6, -3, 0, 3, 6], out = { hid: 0, hidMax: 0, minGap: 99, turns: { L: 0, R: 0, S: 0 }, falls: [], dog: 0, nan: 0, slow: 0, slowN: 0 };
  let run = 0, seg = h.G.seg, lastZ = h.G.zivoty, pb = 0, plan = null, planSeg = null;
  for (let i = 0; i < maxSteps; i++) {
    const G = h.G, es = G.seg.ents.filter(e => !e.hit && !e.deco);
    const clear = l => {
      let m = 60;
      for (const e of es) {
        if (e.dog) continue; const rel = e.s - G.s; if (rel < -e.hl - .6 || rel > 60) continue;
        if (Math.abs(e.x - L[l]) < e.hw + .5) m = Math.min(m, Math.max(0, (e.v ? rel * G.v / Math.max(4, G.v - e.v) : rel) - e.hl));
      }
      return m;
    };
    if (h.zona()) { if (planSeg !== G.seg) { planSeg = G.seg; const o = G.seg.tee ? ['L', 'R'] : ['L', 'R', 'S']; plan = o[Math.random() * o.length | 0]; if (plan !== 'S') h.vstup(plan); } }
    else if (G.fall <= 0 && !G.smer) {
      const c = clear(G.lane); let b = G.lane, bv = c;
      for (const l of [G.lane - 1, G.lane + 1, G.lane - 2, G.lane + 2]) if (l >= 0 && l < 5) {
        const st = Math.sign(l - G.lane); if (clear(G.lane + st) < G.v * .22 + 1) continue; const v = clear(l) - Math.abs(l - G.lane) * 2; if (v > bv + 5) { b = G.lane + st; bv = v; }
      }
      if (c < G.v * 1.6 && b !== G.lane) h.vstup(b < G.lane ? 'L' : 'R'); else if (c < G.v * .2 + .4 && G.y <= 0) h.vstup('U');
    }
    const t0 = performance.now(); h.krok(1 / 60); const dt = performance.now() - t0; if (dt > 16) { out.slow = Math.max(out.slow, dt | 0); out.slowN++; }
    if (h.G.seg !== seg) { const w = Math.round((h.G.seg.yaw - seg.yaw) / (Math.PI / 2)); out.turns[w > 0 ? 'L' : w < 0 ? 'R' : 'S']++; seg = h.G.seg; }
    if (G.boost > 0 && pb <= 0) out.dog++; pb = G.boost;
    if (G.zivoty < lastZ) { const e = G.seg.ents.find(e => e.hit && Math.abs(e.s - G.s) < 4); out.falls.push(Math.round(G.spolu) + ' ' + (e ? e.kind : 'stena')); G.zivoty = 3; } lastZ = G.zivoty;
    const c = h.skraba.root.position, p = h.pan.root.position, d = Math.hypot(c.x - p.x, c.z - p.z); out.minGap = Math.min(out.minGap, d); if (isNaN(d)) out.nan++;
    h.cam.updateMatrixWorld(); const pv = new h.T.Vector3(p.x, 1.2, p.z).project(h.cam); if (Math.abs(pv.x) > 1) out.panMimo = (out.panMimo || 0) + 1; const v = new h.T.Vector3(c.x, 1.2 + c.y, c.z).project(h.cam);
    if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) { out.hid++; run++; if (run > out.hidMax) { out.hidMax = run; out.kde = [G.s - G.seg.L, G.s, G.smer, v.x, v.y].map(q => typeof q === 'number' ? +q.toFixed(1) : q); } } else run = 0;
    if (stopFn && stopFn(h.G)) break;
  }
  out.m = Math.round(h.G.spolu); out.objektov = h.scene.children.length; out.geometrii = h.renderer.info.memory.geometries; return out;
};
