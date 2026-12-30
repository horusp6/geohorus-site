// Service Worker: guarda a página (já trancada com senha) para abrir sem internet.
// Rede primeiro. Ao ativar, apaga a versão antiga, que era aberta.
const VERSAO = 'solum-retifica-trancado-v20261230a';
const ARQUIVOS = ['./', 'index.html', 'manifest.webmanifest', 'icone.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('solum-retifica') && k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.hostname.includes('arcgisonline.com')) {            // telhas de satélite: rede primeiro, guarda cópia
    e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open('solum-tiles').then(c => c.put(e.request, cp)); return r; })
      .catch(() => caches.match(e.request)));
    return;
  }
  if (u.origin === location.origin && e.request.method === 'GET')
    e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put(e.request, cp)); } return r; })
      .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
