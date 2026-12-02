/* 아이폰 앱(native/) 안에서만 일하는 "시스템 로그인 창" 다리 (2026-11-30).
   구글은 앱 안의 웹 화면에서 로그인을 막는다. 그래서 앱 안에서는 구글 로그인만 아이폰의 시스템 로그인 창(ASWebAuthenticationSession)으로 열고,
   끝나면 `didako://auth?code=…`로 앱에 돌아온다. 이 파일은 그 돌아온 값을 원래 웹이 돌아오던 주소에 붙여서 열어 준다.
   그러면 노트·교회·공동체가 이미 가진 "로그인에서 돌아오는 길(?code=)"이 그대로 이어 받는다.
   사파리·홈 화면 앱(웹)에는 앱이 만든 통로(window.webkit.messageHandlers.familyAuth)가 없어서 uses()가 늘 false다. 웹 사용자에게는 아무 일도 없다.
   보내는 것은 구글 로그인 주소 하나뿐이고, 받는 것은 돌아온 주소의 code·state·error 칸뿐이다.

   쓰는 법
     const NA = window.FamilyNativeAuth, nat = !!(NA && NA.uses(provider));
     signInWithOAuth({ provider, options: nat ? { redirectTo: NA.redirectTo(), skipBrowserRedirect: true } : { redirectTo: dest } })
     if (nat) { const res = await NA.open(r.data.url, dest); … }   // res: 'ok'(곧 주소가 바뀐다) · 'cancel' · 'fail'
   돌아올 주소는 이미 허락된 `https://didako.koinobia.com/note/auth-return.html`이고, 이 페이지가 `didako://auth`로 앱에 넘겨 준다(Supabase에 따로 더할 것 없음).
   다른 앱(코이데)이 쓸 때는 페이지에서 window.FAMILY_APP_SCHEME = 'koide', window.FAMILY_AUTH_RETURN = '<코이데 다리 페이지 주소>'처럼 먼저 정한다. */
(function () {
  var h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.familyAuth;
  var SCHEME = window.FAMILY_APP_SCHEME || 'didako';
  var NATIVE = ['google'];                               // 시스템 로그인 창으로 여는 로그인 방법. 카카오는 앱 안 화면에서 그대로 된다
  var BACK = ['code', 'state', 'error', 'error_code', 'error_description'];
  var pending = null;
  // 앱 안에서만(2026-12-01): 글자칸을 누르면 화면이 저절로 커진 채 돌아오지 않는 일(공동체·교회에서 확인)을 막는다. 웹의 두 손가락 확대는 그대로 둔다
  if (h) { try { var vp = document.querySelector('meta[name="viewport"]'); if (vp && !/maximum-scale/.test(vp.content)) vp.setAttribute('content', vp.content + ', maximum-scale=1'); } catch (e) { /* 못 바꿔도 그대로 쓴다 */ } }

  // 앱 안에서만(2026-12-02): 앱을 만든 뒤 새로 생겨 앱 안에 없는 그림(새 교재 표지·풀이 그림 등)은 인터넷 주소로 한 번 더 불러 본다. 글 자료는 앱이 따로 받아 둔다(DidakoDataStore)
  if (h && location.protocol === 'capacitor:') {
    document.addEventListener('error', function (e) {
      var t = e.target;
      if (!t || t.tagName !== 'IMG' || t.dataset.rf) return;
      try {
        var u = new URL(t.currentSrc || t.src);
        if (u.origin !== location.origin) return;
        t.dataset.rf = '1';
        t.src = 'https://didako.koinobia.com' + u.pathname;
      } catch (x) { /* 못 바꾸면 그대로 둔다 */ }
    }, true);
  }

  // 이 로그인 방법을 시스템 창으로 열어야 하는지(앱 안이고, 정해 둔 방법일 때만)
  function uses(provider) { return !!h && NATIVE.indexOf(provider) >= 0; }
  // 로그인 서버(Supabase)에 알려 줄 "돌아올 주소". 이미 허락된 웹 주소(https://didako.koinobia.com/**)의 중간 다리 페이지 auth-return.html로 돌아오면,
  // 그 페이지가 곧바로 `didako://auth?code=…`로 넘겨서 로그인 창이 닫힌다. 그래서 Supabase에 `didako://auth`를 따로 더해 두지 않아도 된다(더해 두어도 상관없다).
  function redirectTo() { return window.FAMILY_AUTH_RETURN || 'https://didako.koinobia.com/note/auth-return.html'; }

  // 시스템 로그인 창을 연다. dest: 로그인이 끝난 뒤 원래 돌아가야 할 웹 주소(지금까지 redirectTo로 넘기던 것)
  function open(url, dest) {
    return new Promise(function (resolve) {
      if (!h || !url || !dest) return resolve('fail');
      pending = { resolve: resolve, dest: String(dest) };
      try { h.postMessage({ url: String(url) }); } catch (e) { pending = null; resolve('fail'); }
    });
  }

  // 앱(Swift)이 로그인 창이 닫힐 때 부른다. r = { url: '돌아온 주소', error: 'cancel'|'fail'|'' }
  function done(r) {
    var p = pending; pending = null;
    if (!p) return;
    if (!r || !r.url) return p.resolve(r && r.error === 'cancel' ? 'cancel' : 'fail');
    var u, hq, out = new URLSearchParams();
    try { u = new URL(r.url); } catch (e) { return p.resolve('fail'); }
    if (u.protocol !== SCHEME + ':') return p.resolve('fail');
    hq = new URLSearchParams(u.hash.replace(/^#/, ''));
    BACK.forEach(function (k) { var v = u.searchParams.get(k); if (v === null) v = hq.get(k); if (v !== null) out.set(k, v); });
    if (!out.has('code') && !out.has('error') && !out.has('error_code')) return p.resolve('fail');
    p.resolve('ok');
    location.replace(p.dest + (p.dest.indexOf('?') >= 0 ? '&' : '?') + out.toString());
  }

  window.FamilyNativeAuth = { uses: uses, redirectTo: redirectTo, open: open, done: done };
})();
