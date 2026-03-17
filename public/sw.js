// Service Worker for Web Push Notifications

self.addEventListener('push', function (event) {
  if (!event.data) return

  let data = {}
  try {
    data = event.data.json()
  } catch {
    data = { title: 'New Job Match', body: event.data.text() }
  }

  const options = {
    body:    data.body  ?? 'New job matches found!',
    icon:    data.icon  ?? '/icons/icon-192x192.png',
    badge:   data.badge ?? '/icons/badge-72x72.png',
    data:    data.data  ?? { url: '/jobs' },
    actions: [
      { action: 'view', title: 'View Jobs' },
      { action: 'dismiss', title: 'Dismiss' },
    ],
    vibrate:        [200, 100, 200],
    requireInteraction: false,
  }

  event.waitUntil(
    self.registration.showNotification(data.title ?? '🎯 Job Hunt', options)
  )
})

self.addEventListener('notificationclick', function (event) {
  event.notification.close()

  if (event.action === 'dismiss') return

  const url = event.notification.data?.url ?? '/jobs'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      // Focus existing tab if open
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url)
          return client.focus()
        }
      }
      // Otherwise open new tab
      if (clients.openWindow) {
        return clients.openWindow(url)
      }
    })
  )
})

// Cache static assets on install
self.addEventListener('install', event => {
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(clients.claim())
})
