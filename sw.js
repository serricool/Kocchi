// Garde la page disponible sans réseau. Tous les fichiers viennent de la même copie :
// changer CACHE à chaque mise à jour, elle s'affiche à l'ouverture suivante.
const CACHE = 'kocchi-4';
const FILES = ['./', 'index.html', 'style.css', 'geo.js', 'fete.js', 'app.js', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Les caches sont communs à tout le domaine : ne supprimer que les nôtres.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kocchi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(saved => saved || fetch(e.request)));
});
