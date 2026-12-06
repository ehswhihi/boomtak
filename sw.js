/* BoomTak service worker: keeps the app working offline.
   Network first (so updates arrive at once), cached copy when offline. */
const CACHE = 'boomtak-v7';
// the rendered hand pictures (WebP; the PNG copies for old phones load on demand)
const HAND_PICS = ['strum-rest', 'strum-K', 'strum-S', 'strum-H', 'strum-X', 'strum-N', 'strum-M', 'strum-T', 'strum-F', 'strum-B', 'strum-TP',
  'chord-N', 'chord-Open', 'chord-Em', 'chord-Asus2', 'chord-D', 'chord-Em7', 'chord-G', 'chord-Cadd9', 'chord-Dsus4', 'chord-Am', 'chord-E',
  'chord-C', 'chord-Dm', 'chord-Fmaj7', 'chord-E5', 'chord-G5', 'chord-A5', 'chord-B5', 'chord-Cmaj7', 'chord-A7sus4', 'chord-E7', 'chord-D69',
  'note-s1', 'note-s2', 'note-s3', 'note-s4', 'note-s5', 'note-s6', 'names-fret', 'names-pick'];
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/util.js', 'js/music.js', 'js/audio.js', 'js/mic.js', 'js/hands-data.js', 'js/draw.js', 'js/player.js',
  'js/content-lessons.js', 'js/content-songs.js', 'js/content-deep.js', 'js/content-more.js', 'js/content-covers.js', 'js/content-pics.js', 'js/views.js', 'js/tools.js', 'js/features.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
].concat(HAND_PICS.map(id => 'img/hands/' + id + '.webp'));
self.addEventListener('install', e => {
  // 'reload' skips the browser's HTTP cache, so a new version never stores old files
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === self.location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!sameOrigin && !fonts) return;
  // same-origin files are revalidated with the server every time (cheap 304 when unchanged);
  // a navigation request cannot be copied with options, so it is rebuilt from its URL
  const net = !sameOrigin ? req : req.mode === 'navigate' ? new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(req, { cache: 'no-cache' });
  e.respondWith(
    fetch(net).then(res => {
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined)))
  );
});
