const CACHE_NAME = 'qilv-space-v12';
const ASSETS = [
  '/',
  '/index.html',
  '/css/base.css',
  '/css/desktop.css',
  '/js/script.js',
  '/assets/Seal1.webp'
];

// 安装阶段：预缓存核心静态资源，安装完立刻激活不等 tab 关闭
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// 激活阶段：清理旧缓存，立刻接管所有 tab
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// 拦截请求：poems.json 与页面导航走网络优先，保证新作实时可见；其余静态资源缓存优先
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const isNetworkFirst =
    event.request.mode === 'navigate' ||
    url.pathname.endsWith('/data/poems.json') ||
    url.pathname.endsWith('/data/config.json') ||
    url.pathname.endsWith('/index.html');

  if (isNetworkFirst) {
    event.respondWith(
      fetch(event.request, { cache: 'no-cache' })
        .then(response => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});
