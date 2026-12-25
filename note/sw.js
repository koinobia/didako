/*
 * 홈 화면 앱(PWA)용 작은 도우미. 앱 화면 파일을 휴대폰에 한 벌 남겨 두었다가, 인터넷이 끊기거나 느릴 때 그걸로 연다.
 * 코이데와 같은 방식이다: 늘 인터넷의 새 파일을 먼저 받아서(받으면 남겨 둔 것도 바꿈) 고친 화면이 바로 보인다. 브라우저에 남은 사본은 쓰지 않고 서버에 확인한다.
 * 그림(img/)은 바뀌는 일이 드물어 남겨 둔 사본을 먼저 쓴다. 그림을 바꾸면 CACHE 번호를 올려 새로 받게 한다.
 * 아래 CACHE 번호는 남겨 둔 사본의 이름표다. 번호를 올리면 예전 사본을 지운다(AGENTS.md 서비스워커 캐시).
 * 데모에는 서버가 없다. 같은 주소의 파일만 다루고, 글꼴 같은 다른 주소의 요청은 건드리지 않는다.
 */
const CACHE = 'didako-note-v372';
const SHELL = ['./', 'index.html', 'family-word.js', 'config.js', 'family-flags.js', 'widget-bridge.js', 'splash.js', 'practice.js', 'family-tokens.css', 'design-styles.css', 'info-tip.js', 'font-warm.js', 'family-back.js', 'family-liquid.js', 'family-tap.js', 'family-push.js', 'family-push-account.js', 'family-vault.js', 'family-support.js', 'family-native-auth.js', 'family-accounts.js', 'family-notice.js', 'family-apps.js', 'family-care.js', 'family-subhead.js', 'family-sample.js', 'account-delete.js', 'family-guide.js', 'family-guide.css', 'family-tours.js', 'usage.js', 'demo-data.js', 'questions-data.js', 'places.js', 'walks-index.js', 'walks-load.js', 'walks-data.js', 'map.html', 'map-places.js', 'words-ko.js', 'vendor/tiptap-2.27.3.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-small.svg', 'icons/icon-192.png', 'icons/icon-small-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];
// 나의 배지 그림은 처음 열 때 한꺼번에 받느라 늦게 떴다. 앱을 받을 때 함께 받아 둔다(S-60). 하나를 못 받아도 설치는 계속한다
const PRE_IMG = ['a-home', 'a-style', 'a-sync', 'f-first', 'm-map', 'm-year', 'q-first', 'q-found', 't-hold', 'walk-first', 'x-first'].map(k => `img/badges/${k}.webp`)
  .concat(['fruit-01', 'fruit-02', 'fruit-03', 'fruit-04', 'fruit-05', 'fruit-06', 'fruit-07', 'fruit-08', 'fruit-09', 'vine'].map(k => `img/vine/badges/${k}.webp`))
  // 포도나무 카드가 오늘의 질문 첫 화면에 있어서, 카드에 쓰는 그림과 자리 표도 함께 받아 둔다(D-77)
  .concat(['bg-day', 'bg-night', 'trunk-0', 'trunk-1', 'leaf', 'berry', 'cluster-stem', ...Array.from({ length: 9 }, (_, i) => `branch-${i + 1}`)].map(k => `img/vine/scene/${k}.png`), ['img/vine/scene/anchors.json']);

self.addEventListener('install', e => {
  // 새 버전을 받을 때 바뀐 파일만 내려받는다: 서버에 바뀌었는지 묻고(cache: 'no-cache'), 바뀌지 않은 파일은 기기에 있던 것을 그대로 쓴다. 예전에는 늘 통째로 다시 받았다(2026-12-16)
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'no-cache' }))))
    .then(() => Promise.all(PRE_IMG.map(u => c.add(new Request(u, { cache: 'no-cache' })).catch(() => {}))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('didako-note-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (!url.pathname.startsWith(new URL('./', location).pathname)) return;
  // 영상과 음악(묵상하기의 찬송가 mp3)은 건드리지 않는다: 새 요청으로 바꾸면 Range 헤더가 사라져 사파리가 재생하지 못하고, 부분 응답(206)은 caches.put도 안 된다. 브라우저가 직접 받게 둔다(첫 화면 영상, 코이데·디다코 앱과 같다)
  if (/\.(mp4|webm|mov|mp3)$/i.test(url.pathname) || req.headers.has('range')) return;
  if (url.pathname.includes('/img/')) {
    e.respondWith(caches.match(req).then(async cached => {
      if (cached) return cached;
      const res = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
      if (res.ok) {
        try { const c = await caches.open(CACHE); await c.put(req, res.clone()); } catch (_) { /* 사본을 남기지 못해도 받은 그림은 보여 준다 */ }
      }
      return res;
    }).catch(() => Response.error()));
    return;
  }
  // GitHub Pages가 파일을 10분 동안 그대로 쓰라고 해도, 서버에 바뀌었는지 늘 물어본다(바뀌지 않았으면 확인만 하고 끝난다).
  //  화면 주소 요청(navigate)에는 옵션을 붙일 수 없어서 주소로 새 요청을 만든다 (코이데와 같다)
  e.respondWith(fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  // 실패하면 남겨 둔 사본. 사본이 없을 때 화면 주소만 첫 화면으로 대신하고, 나머지는 실패 그대로 돌려준다
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
});

// 알림(웹 푸시): 서버(supabase/functions/push-send)가 정한 시각에 보낸다. 글은 종류별 고정 문장이라 이름·내용이 없다. 누르면 해당 화면을 연다(family-push.js)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.t || '디다코', { body: d.b || '', icon: 'icons/icon-small-192.png', badge: 'icons/icon-192.png', tag: d.k || 'didako', data: { u: d.u || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const to = new URL((e.notification.data && e.notification.data.u) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(w => w.url.startsWith(self.registration.scope));
    if (c) return c.focus().then(w => (w && w.navigate ? w.navigate(to) : self.clients.openWindow(to))).catch(() => self.clients.openWindow(to));
    return self.clients.openWindow(to);
  }));
});
