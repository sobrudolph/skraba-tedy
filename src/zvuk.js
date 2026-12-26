// Všetky zvuky sa vyrábajú priamo v prehliadači, žiadne súbory
let A, out, nz, mute = false, timer, step = 0;
const min12 = n => [0, 2, 4, 7, 9, 12, 14, 16][n % 8];
const now = () => A.currentTime, R = Math.random;
export function zapni() {
  if (!A) {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    A = new C(); const comp = A.createDynamicsCompressor(); out = A.createGain(); out.gain.value = mute ? 0 : .8; out.connect(comp); comp.connect(A.destination);
    nz = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
  }
  A.resume?.();
}
export const stlm = m => { mute = m; if (out) out.gain.value = m ? 0 : .8; };
export const spi = z => A && (z ? A.suspend() : A.resume());
function tone(type, f, t, d, v, f2, filt) {
  const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.setValueAtTime(v, t + d * .7); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  let n = o; if (filt) { const b = A.createBiquadFilter(); b.type = filt[0]; b.frequency.setValueAtTime(filt[1], t); if (filt[2]) b.frequency.linearRampToValueAtTime(filt[2], t + d); b.Q.value = filt[3] || 1; o.connect(b); n = b; }
  n.connect(g); g.connect(out); o.start(t); o.stop(t + d + .03);
}
function noise(t, d, v, f, q = 1, type = 'bandpass') {
  const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(); s.buffer = nz; b.type = type; b.frequency.value = f; b.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, R() * .5); s.stop(t + d + .02);
}
const last = {}, ok = (k, gap) => { if (!A || A.state !== 'running') return false; const t = now(); if (t - (last[k] ?? -9) < gap) return false; last[k] = t; return true; };
export const Z = {
  trub(v = 1) { if (!ok('trub', .5)) return; const p = .9 + R() * .3; for (const [a, d] of [[0, .16], [.22, .42]]) for (const f of [392, 494]) tone('sawtooth', f * p, now() + a, d, .1 * v, 0, ['lowpass', 1900]); },
  haf(v = 1, vys = 1) { if (!ok('haf', .3)) return; for (const a of [0, .2]) { const t = now() + a; tone('sawtooth', 330 * vys, t, .13, .22 * v, 140 * vys, ['bandpass', 1100 * vys, 600 * vys, 2]); noise(t, .09, .14 * v, 900 * vys); } },
  hromzi(v = 1) { // hundranie bez slov
    if (!ok('hromzi', .5)) return; const p = 95 + R() * 120; let t = now(); const n = 5 + R() * 4 | 0;
    for (let i = 0; i < n; i++) { const d = .07 + R() * .09, F = 400 + R() * 900; tone('sawtooth', p * (1 + R() * .5), t, d, .2 * v, p * (.8 + R() * .4), ['bandpass', F, 350 + R() * 900, 4]); t += d + .02; }
  },
  mnau() { if (!ok('mnau', 1.2)) return; const t = now(); tone('sawtooth', 520, t, .2, .1, 900, ['bandpass', 900, 1900, 4]); tone('sawtooth', 900, t + .19, .4, .1, 430, ['bandpass', 1900, 700, 4]); },
  skok() { if (ok('skok', .1)) tone('triangle', 260, now(), .24, .2, 640); }, uhyb() { if (ok('uhyb', .05)) noise(now(), .12, .1, 1800); }, krok() { if (ok('krok', .08)) noise(now(), .05, .1, 260, 1, 'lowpass'); },
  pad() { if (!ok('pad', .3)) return; const t = now(); tone('triangle', 700, t, .5, .22, 90); noise(t + .1, .35, .5, 300, 1, 'lowpass'); tone('square', 110, t + .12, .18, .16, 50); },
  bonus() { if (!ok('bonus', .3)) return; [523, 659, 784, 1047].forEach((f, i) => tone('square', f, now() + i * .08, .12, .1)); },
  zaboc() { if (ok('zaboc', .3)) { tone('square', 740, now(), .07, .07); tone('square', 988, now() + .09, .1, .07); } },
  fazula(n = 0) { if (ok('fazula', .03)) tone('square', 620 * 2 ** (min12(n) / 12), now(), .07, .06); }, smyk() { if (ok('smyk', .2)) noise(now(), .4, .22, 1300, .8); },
  hod() { if (ok('hod', .2)) tone('sine', 1200, now(), .8, .1, 320); }, rana() { if (!ok('rana', .08)) return; noise(now(), .2, .3, 700, .7); tone('square', 190, now(), .14, .12, 70); },
  tuk() { if (ok('tuk', .03)) tone('triangle', 300 + R() * 160, now(), .07, .2, 520); }, tesne() { if (ok('tesne', .15)) tone('triangle', 880, now(), .16, .12, 1500); },
  koniec() { if (ok('koniec', 1)) [440, 392, 349, 262].forEach((f, i) => tone('triangle', f, now() + i * .24, .3, .22)); }
};
// zakrádavá hudobná slučka
const bass = [45, 0, 52, 0, 45, 0, 51, 52, 43, 0, 50, 0, 43, 0, 49, 50], mel = [69, 0, 0, 72, 0, 71, 69, 0, 0, 76, 75, 0, 74, 0, 0, 0, 67, 0, 0, 71, 0, 69, 67, 0, 0, 74, 73, 0, 72, 71, 0, 0];
const hz = m => 440 * 2 ** ((m - 69) / 12);
export function hudba(on, rychlo = () => false) {
  clearInterval(timer); if (!on) return; let t = 0;
  timer = setInterval(() => {
    if (!A || A.state !== 'running') return; if (t < now()) t = now() + .05;
    while (t < now() + .3) { const b = bass[step % 16], m = mel[step % 32]; if (b) tone('triangle', hz(b), t, .15, .17); if (m) tone('square', hz(m), t, .1, .03, 0, ['lowpass', 2200]); if (step % 2) noise(t, .03, .035, 7000, 1, 'highpass'); step++; t += rychlo() ? .115 : .15; }
  }, 100);
}
