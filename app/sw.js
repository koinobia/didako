/*
 * 홈 화면 앱(PWA)용 작은 도우미. 앱 화면 파일을 휴대폰에 한 벌 남겨 두었다가, 인터넷이 끊기거나 느릴 때 그걸로 연다.
 * 코이데와 같은 방식이다: 늘 인터넷의 새 파일을 먼저 받아서(받으면 남겨 둔 것도 바꿈) 고친 화면이 바로 보인다. 브라우저에 남은 사본은 쓰지 않고 서버에 확인한다.
 * 아래 CACHE 번호는 남겨 둔 사본의 이름표다. 번호를 올리면 예전 사본을 지운다(AGENTS.md 서비스워커 캐시).
 * 데모에는 서버가 없다. 같은 주소의 파일만 다루고, 글꼴 같은 다른 주소의 요청은 건드리지 않는다.
 */
const CACHE = 'didako-v365';
const SHELL = ['./', 'index.html', 'family-word.js', 'config.js', 'family-flags.js', 'sb.js', 'church-api.js', 'account-delete.js', 'family-tokens.css', 'family-ui.css', 'design-styles.css', 'church-survey.css', 'church-survey.js', 'church-survey-qr.js', 'info-tip.js', 'koinobia-logo.js', 'font-warm.js', 'family-back.js', 'family-liquid.js', 'family-tap.js', 'family-flow.js', 'family-support.js', 'family-native-auth.js', 'family-accounts.js', 'family-notice.js', 'family-apps.js', 'family-admin-nav.js', 'family-tours.js', 'family-care.js', 'family-push-account.js', 'covers.js', 'demo-data.js', 'book-prophets.js', '../community/books-outline.js', '../note/places.js', '../note/splash.js', '../note/family-guide.js', '../note/family-guide.css', '../note/usage.js', 'practice.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-small.svg', 'icons/icon-192.png', 'icons/icon-small-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'];

self.addEventListener('install', e => {
  // 새 버전을 받을 때 바뀐 파일만 내려받는다: 서버에 바뀌었는지 묻고(cache: 'no-cache'), 바뀌지 않은 파일은 기기에 있던 것을 그대로 쓴다. 예전에는 늘 통째로 다시 받았다(2026-12-16)
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'no-cache' }))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // 노트(/note/)와 같은 주소라 노트의 사본(didako-note-…)은 남기고, 이 앱의 예전 사본(didako-v…)만 지운다
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('didako-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // 영상은 건드리지 않는다: 새 요청으로 바꾸면 Range 헤더가 사라져 사파리가 재생하지 못하고, 부분 응답(206)은 caches.put도 안 된다. 브라우저가 직접 받게 둔다(첫 화면 영상, 코이데와 같다)
  if (/\.(mp4|webm|mov)$/i.test(url.pathname) || req.headers.has('range')) return;
  // 그림(표지, 이번 주의 질문 그림 등)은 남겨 둔 사본을 바로 보이고, 새 그림은 뒤에서 받아 바꿔 둔다.
  //  화면을 다시 그릴 때마다 서버에 물어보느라 그림이 비었다가 들어오는(반짝이는) 것을 막는다(2026-11-10). note/ 그림도 같은 주소라 함께 다룬다
  //  디다코 교재 그림(../community/img/books/)은 Word 내려받기가 fetch로 받아도(destination이 비어 있음) 그림처럼 다룬다(D-74)
  if (req.destination === 'image' || url.pathname.startsWith(new URL('../community/img/books/', location).pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true }).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    })));
    return;
  }
  // 세 앱이 함께 쓰는 메뉴·시작 화면·따라 하기 파일은 note/에 있어도, 디다코 기본 교재 세 권(공동체와 같은 파일)은 community/에 있어도 이 앱의 사본으로 열 수 있게 한다.
  const sharedPlaces = (req.destination === 'script' || req.destination === 'style') && ['../note/places.js', '../note/splash.js', '../note/family-guide.js', '../note/family-guide.css', '../note/usage.js',
    '../community/books-outline.js'].some(p => url.pathname === new URL(p, location).pathname);
  if (!sharedPlaces && !url.pathname.startsWith(new URL('./', location).pathname)) return;
  // GitHub Pages가 파일을 10분 동안 그대로 쓰라고 해도, 서버에 바뀌었는지 늘 물어본다(바뀌지 않았으면 확인만 하고 끝난다).
  //  화면 주소 요청(navigate)에는 옵션을 붙일 수 없어서 주소로 새 요청을 만든다 (코이데와 같다)
  e.respondWith(fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  // 실패하면 남겨 둔 사본. 사본이 없을 때 화면 주소만 첫 화면으로 대신하고, 나머지는 실패 그대로 돌려준다
  }).catch(() => caches.match(req, { ignoreSearch: true, ...(sharedPlaces ? { cacheName: CACHE } : {}) }).then(r => r || (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
});

// 신청 알림(웹 푸시): 서버(supabase/functions/didako-push)가 보낸다. 글은 고정 문장이라 신청한 분의 이름이 없다. 누르면 해당 화면을 연다(family-push-account.js, 2026-12-03)
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (err) { d = {}; }
  e.waitUntil(self.registration.showNotification(d.t || '디다코', { body: d.b || '', icon: 'icons/icon-small-192.png', badge: 'icons/icon-192.png', tag: d.k || 'didako-request', data: { u: d.u || './' } }));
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
