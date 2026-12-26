// Robot na testovanie: v konzole prehliadača spusti  await import('/src/test-robot.js'); __hra.start(); __hra.stop(); bot(20000)
window.bot = function (maxSteps, stopFn) {
  const O = { ...__hra, vstup: k => __hra.vstup(__hra.spredu ? { L: 'R', R: 'L' }[k] || k : k) }, h = new Proxy(O, { get: (o, k) => k === 'vstup' ? o.vstup : __hra[k] }), L = [-6, -3, 0, 3, 6], out = { hid: 0, hidMax: 0, minGap: 99, turns: { L: 0, R: 0, S: 0 }, falls: [], dog: 0, nan: 0, slow: 0, slowN: 0, tah: 0, vyhra: 0, davMax: 0, hody: 0 }; let pt = null, pf = 0;
  let run = 0, seg = h.G.seg, lastZ = h.G.zivoty, pb = 0, plan = null, planSeg = null;
  for (let i = 0; i < maxSteps; i++) {
    const G = h.G, es = G.seg.ents.filter(e => !e.hit && !e.deco);
    const clear = l => {
      let m = 60;
      const za = G.autoE; if (za && Math.abs(za.x - L[l]) < 1.8 && za.s < G.s + 3) m = 1;
      for (const e of es) {
        if (e.dog || e.hw > 5 || e === za) continue; const rel = e.s - G.s; if (rel < -e.hl - .6 || rel > 60) continue;
        if (Math.abs(e.x - L[l]) < e.hw + .5) m = Math.min(m, Math.max(0, (e.v ? rel * G.v / Math.max(4, G.v - e.v) : rel) - e.hl));
      }
      return m;
    };
    const cez = es.find(e => e.hw > 5 && e.s - G.s > 0 && e.s - G.s < G.v * .22 + .5); out.hody += es.some(e => e.let > 0 && !e.pocet && (e.pocet = 1)); out.davMax = Math.max(out.davMax, G.dav.length);
    if (G.tah) { if (i % 9 === 0) h.vstup('U'); } else if (cez && G.fall <= 0) { if (cez.pod ? G.sl <= 0 : G.y <= 0) h.vstup(cez.pod ? 'D' : 'U'); }
    else if (h.zona()) { if (planSeg !== G.seg) { planSeg = G.seg; const o = G.seg.tee ? ['L', 'R'] : ['L', 'R', 'S']; plan = o[Math.random() * o.length | 0]; if (plan !== 'S') h.vstup(plan); } }
    else if (G.fall <= 0 && !G.smer) {
      const c = clear(G.lane); let b = G.lane, bv = c;
      for (const l of [G.lane - 1, G.lane + 1, G.lane - 2, G.lane + 2]) if (l >= 0 && l < 5) {
        const st = Math.sign(l - G.lane); if (clear(G.lane + st) < G.v * .22 + 1) continue; const v = clear(l) - Math.abs(l - G.lane) * 2; if (v > bv + 5) { b = G.lane + st; bv = v; }
      }
      if (c < G.v * 1.6 && b !== G.lane) h.vstup(b < G.lane ? 'L' : 'R'); else if (c < G.v * .2 + .4 && G.y <= 0) h.vstup('U');
    }
    const t0 = performance.now(); h.krok(1 / 60); const dt = performance.now() - t0; if (dt > 16) { out.slow = Math.max(out.slow, dt | 0); out.slowN++; }
    if (G.tah && !pt) out.tah++; if (!G.tah && pt && pt.n > 12) out.vyhra++; pt = G.tah;
    if (h.G.seg !== seg) { const w = Math.round((h.G.seg.yaw - seg.yaw) / (Math.PI / 2)); out.turns[w > 0 ? 'L' : w < 0 ? 'R' : 'S']++; seg = h.G.seg; }
    if (G.boost > 0 && pb <= 0) out.dog++; pb = G.boost;
    if (G.zivoty < lastZ) { const e = G.seg.ents.find(e => e.hit && Math.abs(e.s - G.s) < 4); out.falls.push(Math.round(G.spolu) + ' ' + (e ? e.kind : 'stena')); G.zivoty = 3; } lastZ = G.zivoty;
    const c = h.skraba.root.position, p = h.pan.root.position, d = Math.hypot(c.x - p.x, c.z - p.z); if (!G.tah) out.minGap = Math.min(out.minGap, d); if (isNaN(d)) out.nan++;
    h.cam.updateMatrixWorld(); const pv = new h.T.Vector3(p.x, 1.2, p.z).project(h.cam); if (Math.abs(pv.x) > 1 || Math.abs(pv.y) > 1) out.panMimo = (out.panMimo || 0) + 1; const v = new h.T.Vector3(c.x, 1.2 + c.y, c.z).project(h.cam);
    if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || v.z > 1) { out.hid++; run++; if (run > out.hidMax) { out.hidMax = run; out.kde = [G.s - G.seg.L, G.s, G.smer, v.x, v.y].map(q => typeof q === 'number' ? +q.toFixed(1) : q); } } else run = 0;
    if (stopFn && stopFn(h.G)) break;
  }
  out.faz = h.G.fzS; out.m = Math.round(h.G.spolu); out.objektov = h.scene.children.length; out.geometrii = h.renderer.info.memory.geometries; return out;
};
