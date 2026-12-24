const CACHE_NAME = 'dv-pixel-quest-v26';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css?v=26',
  './stops.js?v=26',
  './sfx.js?v=26',
  './game.js?v=26',
  './assets/bg_deer_valley.jpg',
  './assets/arena_mountain.png',
  './assets/domino.png?v=19',
  './assets/home_cabin.png?v=15',
  './assets/four_dogs.png?v=15',
  './assets/boss_red_cloud.png?v=15',
  './assets/boss_dragons_tail.png?v=15',
  './assets/boss_orion.png?v=15',
  './assets/astrid.png?v=26',
  './assets/orion_astrid_play.png?v=26',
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
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          CORE_ASSETS.map((url) =>
            fetch(url, { cache: 'no-cache' })
              .then((res) => (res.ok ? cache.put(url, res) : null))
              .catch(() => null)
          )
        )
      )
      .catch(() => {})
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

// Always revalidate with server when online (cache: 'no-cache'), falling back to offline cache on the mountain!
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request, { cache: 'no-cache' })
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() =>
        caches.match(event.request).then((hit) => hit || caches.match(event.request, { ignoreSearch: true }))
      )
  );
});
