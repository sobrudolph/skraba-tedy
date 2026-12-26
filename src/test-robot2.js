// Skúšobný robot pre 2D plošinovku (len na testovanie)
export function bot2(n, stop) {
  const h = __hra, r = { hid: 0, minGap: 99, falls: [], tah: 0, vyhra: 0, davMax: 0, nan: 0, maxY: 0, odrazy: 0, dog: 0, mimo: 0, stal: 0 }; let ziv = h.G.zivoty, bol = false, bo = 0, py = 0, sx = 0, st = 0; const v = new h.T.Vector3();
  for (let i = 0; i < n; i++) {
    const G = h.G, D = h.R.D, d = h.drz; if (stop?.(G, D)) { r.stop = i; break; }
    if (G.tah) { if (!bol) r.tah++; bol = true; if (i % 7 === 0) h.vstup('U'); } else {
      if (bol) { r.vyhra++; bol = false; } d.R = 1; let sk = false, sm = false;
      for (const k of D.kusy) {
        if (k.jama && D.zem && k.x0 - D.x > 0 && k.x0 - D.x < 1.1) sk = true;
        if (k.pradlo && k.pradlo.x0 - D.x > 0 && k.pradlo.x0 - D.x < 2.4 && D.y < 1) sm = true;
        for (const s of k.sol) if (!s.jedno && !s.bedna && s.x0 - D.x > 0 && s.x0 - D.x < 2.2 + (s.v ? 2.4 : 0) && s.y1 > D.y + .1 && s.y0 < D.y + 2) sk = true;
        for (const e of k.ents) if (!e.hit && !e.sol && !e.dog && !e.vDave && e.x - D.x > 0 && e.x - D.x < 2.5 && D.y < 1) sk = true;
      }
      if (sm && D.zem && D.sl <= 0) h.vstup('D'); else if (sk && D.zem && !sm) { d.U = 1; h.vstup('U'); } else if (D.vy < 0) d.U = 0;
    }
    h.krok(1 / 60); if (h.G !== G || document.body.dataset.stav === 'koniec') { r.koniec = i; break; }
    const Q = h.R.D; if (![Q.x, Q.y, Q.cx, Q.cy].every(isFinite)) r.nan++;
    h.R.cam.updateMatrixWorld(); v.set(Q.cx, Q.cy + .9, 0).project(h.R.cam); if (abs(v.x) > .97 || abs(v.y) > .97) r.hid++; v.set(Q.x, Q.y + 1.2, 0).project(h.R.cam); if (G.fall <= 0 && (abs(v.x) > .97 || abs(v.y) > .97)) r.mimo++;
    if (!G.tah) r.minGap = Math.min(r.minGap, Q.cx - Q.x); r.maxY = Math.max(r.maxY, Q.y); r.davMax = Math.max(r.davMax, G.dav.length); if (Q.vy > 15.5 && py <= 15.5) r.odrazy++; py = Q.vy; if (G.boost > 0 && bo <= 0) r.dog++; bo = G.boost;
    if (G.zivoty < ziv) { const e = Q.kusy.flatMap(k => k.ents).find(e => Math.abs(e.x - Q.x) < 2.6); r.falls.push(Math.round(Q.x) + ' ' + (Q.vJame ? 'jama' : e?.kind || 'pradlo') + (e?.v ? '*' : '')); G.zivoty = 3; } ziv = G.zivoty;
    if (Math.abs(Q.x - sx) < .01 && !G.tah && G.fall <= 0) { if (++st > 200) { r.stal++; st = 0; r.stalKde ??= [Q.x, Q.y]; } } else st = 0; sx = Q.x;
  }
  for (const q in h.drz) h.drz[q] = 0; const G = h.G; return { ...r, m: Math.round(G.spolu), faz: G.fzS, deti: h.R.scene.children.length, geo: h.renderer.info.memory.geometries };
}
const abs = Math.abs;
