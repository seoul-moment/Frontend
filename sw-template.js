self.addEventListener('install', (e) =>
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k.startsWith('moment-') && k !== CACHE).map((k) => caches.delete(k)),
        ),
      ),
  ),
)
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (
    e.request.method !== 'GET' ||
    u.origin !== self.location.origin ||
    u.pathname.startsWith('/api/')
  )
    return
  const key = e.request.mode === 'navigate' ? '/index.html' : u.pathname
  if (FILES.includes(key))
    e.respondWith(
      caches
        .open(CACHE)
        .then((c) => c.match(key))
        .then((r) => r || fetch(e.request)),
    )
})
