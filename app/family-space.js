/* 공간(디다코 교회 app/ · 공동체 community/ · 노트 note/)을 오갈 때는 앞 공간 기록을 남기지 않는다(2026-12-09, 공용 화면 규칙 93번).
 * 그래서 노트 첫 화면에서 아이폰 뒤로 쓸기를 해도 교회·공동체로 가지 않는다. 한 공간 안의 화면 기록(#/주소)은 그대로 쌓인다.
 * 다른 공간으로 가는 링크(<a href>)는 이 파일이 가로채서 바꿔치기(replace)로 열고, 코드로 옮길 때는 FamilySpace.go(주소)를 쓴다.
 * 코이데는 같은 일을 app/family-back.js가 한다(화면 기록 쌓기까지 같이 한다). 고칠 때는 원본(gbs/shared/family-ui/)만 고치고 sync.sh로 복사한다. */
(function () {
  var SPACES = ['app', 'community', 'note'];
  function spaceOf(pathname) {
    var s = pathname.split('/').filter(Boolean);
    if (s.length && /\.html?$/.test(s[s.length - 1])) s.pop();
    var last = s[s.length - 1];
    return SPACES.indexOf(last) >= 0 ? last : '';
  }
  function go(url) { location.replace(url); }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
    var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (err) { return; }
    if (u.origin !== location.origin) return;
    var to = spaceOf(u.pathname), from = spaceOf(location.pathname);
    if (!to || !from || to === from) return;
    e.preventDefault();
    go(u.href);
  }, true);
  window.FamilySpace = { go: go };
})();
