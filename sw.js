/* 日フェスHP制作ツール Service Worker
   方針：ネットワーク優先（network-first）。起動時はまずホスト先の最新版を取りに行き、
   取れたらそれを表示してキャッシュも更新する。オフライン等で取れないときだけキャッシュを使う。
   そのため、ホスト先のファイルを差し替えれば、次回起動時に自動で最新版になる。 */
var CACHE_NAME = 'nittai-fes-tool-v1';
var CORE_FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function(event){
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(function(cache){ return cache.addAll(CORE_FILES); }).catch(function(){}));
});

self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(key){ return key === CACHE_NAME ? null : caches.delete(key); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(event){
  var req = event.request;
  if(req.method !== 'GET') return;
  event.respondWith(
    fetch(req).then(function(res){
      if(res && res.status === 200 && (req.mode === 'navigate' || new URL(req.url).origin === self.location.origin)){
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function(cache){ cache.put(req, copy); }).catch(function(){});
      }
      return res;
    }).catch(function(){
      return caches.match(req, { ignoreSearch: true }).then(function(hit){
        if(hit) return hit;
        if(req.mode === 'navigate') return caches.match('./index.html', { ignoreSearch: true });
        return Response.error();
      });
    })
  );
});
