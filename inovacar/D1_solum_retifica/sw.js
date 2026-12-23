// Service Worker: guarda o app no aparelho para abrir sem internet.
// O fundo de satélite também fica guardado nas áreas que já foram vistas com internet.
const VERSAO = 'solum-retifica-v20261223';
const ARQUIVOS = ['./', 'index.html', 'app-20261223.js', 'app.css', 'manifest.webmanifest', 'icone.svg', 'dados/casos-20261223.js', 'checagem.js', 'avisos.js',
  '../_comum/estilo-20261223.css', '../_comum/acess.js', '../_comum/turf.min.js', '../_comum/leaflet/leaflet.js', '../_comum/leaflet/leaflet.css'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO && k !== 'solum-tiles').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.hostname.includes('arcgisonline.com')) {            // telhas de satélite: rede primeiro, guarda cópia
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open('solum-tiles').then(c => c.put(e.request, cp)); return r; })
      .catch(() => caches.match(e.request)));
    return;
  }
  if (u.origin === location.origin) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
