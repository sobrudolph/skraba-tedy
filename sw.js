// Najprv vždy skúsi najnovšiu hru zo siete; uloženú kópiu použije len bez internetu.
const SKLAD = 'skraba-tedy';
const ZAKLAD = ['./', 'manifest.webmanifest', 'ikony/ikona-180.png', 'ikony/ikona-192.png', 'ikony/ikona-512.png'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(SKLAD).then(c => c.addAll(ZAKLAD.map(u => new Request(u, { cache: 'no-cache' }))))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('verzia.txt')) return;
  const stranka = r.mode === 'navigate', kluc = stranka ? './' : r;
  e.respondWith((async () => {
    const c = await caches.open(SKLAD);
    const siet = fetch(stranka ? r.url : r, { cache: 'no-cache' }).then(async o => { if (o.ok) await c.put(kluc, o.clone()); return o; });
    siet.catch(() => {});
    e.waitUntil(siet.catch(() => {}));
    const cakaj = new Promise((_, zle) => setTimeout(() => zle(new Error('pomala siet')), 6000));
    try { return await Promise.race([siet, cakaj]); } catch (x) { return (await c.match(kluc)) || siet; }
  })());
});
