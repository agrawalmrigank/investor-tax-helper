// Keeps a copy of the app, so it opens without internet.
// It always asks for the newest version first. Your broker files never come here.
const COPY = 'investor-tax-helper'

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const page = await fetch('./', { cache: 'no-store' })
      const html = await page.clone().text()
      const parts = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map((match) => match[1])
      const copy = await caches.open(COPY)
      await copy.put('./', page)
      await copy.addAll([...new Set([...parts, './icon-512.png'])])
      await self.skipWaiting()
    })(),
  )
})

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const copy = await caches.open(COPY)
      try {
        const answer = await fetch(request)
        if (answer.ok) await copy.put(request, answer.clone())
        return answer
      } catch (error) {
        const saved = await copy.match(request, { ignoreSearch: true })
        if (saved) return saved
        throw error
      }
    })(),
  )
})
