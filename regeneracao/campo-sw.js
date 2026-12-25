// campo-sw.js · deixa a página de campo abrir sem internet. Guarda só os arquivos da própria página; dados de campo ficam no IndexedDB.
// Mudou algum arquivo da lista: troque a versão, para o celular baixar de novo.
const VERSAO = 'regenera-campo-20261225b', ARQS = ['campo.html', 'campo-comum-20261225.js', 'campo-20261225.js', 'dados/campo-manifest.json', 'campo-icone.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('regenera-campo-') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const nome = ARQS.find(a => u.href.split(/[?#]/)[0] === new URL(a, self.registration.scope).href); if (!nome) return;
  // página: tenta a rede por 3 s e cai para a cópia; o resto (nome com data) vem direto da cópia
  if (nome === 'campo.html') e.respondWith((async () => { const copia = await caches.match('campo.html'); try { const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error('rede lenta')), 3000))]); if (r.ok) return r; } catch (x) { /* sem rede */ } return copia || fetch(e.request); })());
  else e.respondWith(caches.match(nome).then(c => c || fetch(e.request)));
});
