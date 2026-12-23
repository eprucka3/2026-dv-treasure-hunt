const CACHE_NAME = 'dv-pixel-quest-v19';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css?v=19',
  './stops.js?v=19',
  './sfx.js?v=19',
  './game.js?v=19',
  './assets/bg_deer_valley.jpg',
  './assets/arena_mountain.png',
  './assets/domino.png?v=19',
  './assets/home_cabin.png?v=15',
  './assets/four_dogs.png?v=15',
  './assets/boss_red_cloud.png?v=15',
  './assets/boss_dragons_tail.png?v=15',
  './assets/boss_orion.png?v=15',
  './assets/boss_judge.png?v=15',
  './assets/boss_wizard.png?v=15',
  './assets/boss_lady_lake.png?v=15',
  './assets/boss_east_village.png?v=15',
  './assets/boss_green_monster.png?v=15',
  './assets/boss_rattler.png?v=15',
  './assets/boss_reward.png?v=17',
  './assets/boss_reward_closed.png?v=17',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Network-first so updates show immediately when online, with offline cache fallback on the mountain!
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
