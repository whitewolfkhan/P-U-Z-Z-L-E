const CACHE_NAME = 'puzzly-solo-v4'
const OFFLINE_ASSETS = [
  '/',
  '/images/coastal-puzzle.jpg',
  '/images/puzzles/art-02.jpg',
  '/images/puzzles/art-03.jpg',
  '/images/puzzles/art-04.jpg',
  '/images/puzzles/art-05.jpg',
  '/images/puzzles/art-06.jpg',
  '/images/puzzles/art-07.jpg',
  '/images/puzzles/art-08.jpg',
  '/images/puzzles/art-09.jpg',
  '/images/puzzles/art-10.jpg',
  '/images/puzzles/art-11.jpg',
  '/images/puzzles/art-12.jpg',
  '/images/puzzles/art-13.jpg',
  '/images/puzzles/art-14.jpg',
  '/images/puzzles/art-15.jpg',
  '/images/puzzles/art-16.jpg',
  '/images/puzzles/art-17.jpg',
  '/images/puzzles/art-18.jpg',
  '/images/puzzles/art-19.jpg',
  '/images/puzzles/art-20.jpg',
  '/images/puzzles/art-21.jpg',
  '/images/puzzles/art-22.jpg',
  '/images/puzzles/art-23.jpg',
  '/images/puzzles/art-24.jpg',
  '/images/puzzles/art-25.jpg',
  '/images/puzzles/art-26.jpg',
]

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(OFFLINE_ASSETS)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      ),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Only the game shell is an offline document. Caching admin or API
          // navigations under '/' would replace the offline game with another
          // page's HTML.
          if (url.pathname === '/' && response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put('/', copy))
          }
          return response
        })
        .catch(() => (url.pathname === '/' ? caches.match('/') : Response.error())),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
