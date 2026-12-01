/* Forneria Toscana — service worker dos aplicativos (Gestão e Portal do Colaborador).
 * As páginas vêm sempre da internet (para pegar a versão mais nova); a cópia guardada
 * só é usada se estiver sem internet. Dados (Supabase) nunca são guardados aqui. */
const VERSAO = 'ft-app-v1';
const ARQUIVOS = ['./index.html', './ponto.html', './manifest-gestao.webmanifest', './manifest-portal.webmanifest',
  './icone-gestao-192.png', './icone-gestao-512.png', './icone-portal-192.png', './icone-portal-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(ARQUIVOS); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, fontes e bibliotecas: direto da internet
  if (req.mode === 'navigate' || /\.html$/.test(url.pathname) || url.pathname.endsWith('/')) {
    // página: internet primeiro, cópia guardada se estiver sem conexão
    e.respondWith(fetch(req).then(function (r) {
      const copia = r.clone(); caches.open(VERSAO).then(function (c) { c.put(req, copia); });
      return r;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match(/ponto/.test(url.pathname) ? './ponto.html' : './index.html'); }); }));
    return;
  }
  // ícones e manifestos: cópia guardada, atualizando por trás
  e.respondWith(caches.match(req).then(function (r) {
    const rede = fetch(req).then(function (n) { caches.open(VERSAO).then(function (c) { c.put(req, n.clone()); }); return n; }).catch(function () { return r; });
    return r || rede;
  }));
});
