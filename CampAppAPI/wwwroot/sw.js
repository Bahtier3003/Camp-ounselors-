const CACHE_NAME = 'camp-app-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/buildings.html',
    '/counselors.html',
    '/profile.html',
    '/css/style.css',
    '/js/auth.js',
    '/js/api.js',
    '/js/app.js',
    '/js/counselors.js',
    '/js/profile.js',
    '/manifest.json'
];

// Установка Service Worker
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(urlsToCache))
    );
});

// Перехват запросов
self.addEventListener('fetch', event => {
    // Пропускаем POST, PUT, DELETE запросы - не кэшируем их
    if (event.request.method !== 'GET') {
        event.respondWith(fetch(event.request));
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Возвращаем из кэша если есть
                if (response) {
                    return response;
                }
                // Иначе идем в сеть
                return fetch(event.request)
                    .then(response => {
                        // Не кэшируем API запросы
                        if (!response || response.status !== 200 || event.request.url.includes('/api/')) {
                            return response;
                        }
                        // Кэшируем статику
                        const responseToCache = response.clone();
                        caches.open(CACHE_NAME)
                            .then(cache => {
                                cache.put(event.request, responseToCache);
                            });
                        return response;
                    });
            })
    );
});

// Обновление Service Worker
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});