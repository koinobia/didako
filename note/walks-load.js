/*
 * 질문으로 묵상하기 연재 데이터를 두 번에 나눠 받는 도우미(노트와 공동체가 함께 쓴다, 2026-12-16).
 * 연재 글 전체(walks-data.js)는 4MB(압축 1MB)라 첫 화면을 붙잡았다. 그래서 첫 화면에는 글이 빠진 가벼운 목록(walks-index.js, 70KB쯤)만 먼저 읽고,
 * 글 전체는 첫 화면이 뜬 뒤 조용히 받아 같은 자리(window.WALKS의 연재·편 그 자리)에 채운다. 받은 글은 폰에 저장된다(서비스워커).
 *  - DidakoWalks.full(): 글이 다 채워졌나
 *  - DidakoWalks.load(): 글 전체를 받는다(이미 받았거나 받는 중이면 그것을 기다린다). 못 받으면 거부된다(다시 부르면 다시 받는다)
 *  - DidakoWalks.onFull(fn): 글이 채워지면 한 번 부른다(이미 채워졌으면 바로)
 * 글이 채워지기 전에 편의 본문(read·look·p·stay·notes)은 빈 값이다. 본문을 보이는 화면은 full()을 보고 load()를 기다린 뒤 그린다.
 * 연재와 편 객체는 그대로 두고 칸만 채우므로(Object.assign) 앞서 들고 있던 연재·편이 그대로 이어진다.
 */
(function () {
  const keep = window.WALKS = window.WALKS || [];
  const here = (document.currentScript && document.currentScript.src) || '';
  const SRC = here.replace(/walks-load\.js(?:\?.*)?$/, 'walks-data.js');
  keep.forEach(w => (w.eps || []).forEach(ep => { ['read', 'look', 'stay'].forEach(k => { if (!(k in ep)) ep[k] = ''; }); ['p', 'notes'].forEach(k => { if (!(k in ep)) ep[k] = []; }); }));
  let done = false, loading = null;
  const subs = [];
  function merge(list) {
    const order = new Map(list.map((w, i) => [w.id, i])), byId = new Map(keep.map(w => [w.id, w]));
    list.forEach(fw => {
      const w = byId.get(fw.id);
      if (!w) { keep.push(fw); return; }
      Object.keys(fw).forEach(k => { if (k !== 'eps') w[k] = fw[k]; });
      const byN = new Map(w.eps.map(e => [e.n, e])), pos = new Map(fw.eps.map((e, i) => [e.n, i]));
      fw.eps.forEach(fe => { const e = byN.get(fe.n); if (e) Object.assign(e, fe); else w.eps.push(fe); });
      w.eps.sort((a, b) => (pos.has(a.n) ? pos.get(a.n) : 1e9) - (pos.has(b.n) ? pos.get(b.n) : 1e9));
    });
    keep.sort((a, b) => (order.has(a.id) ? order.get(a.id) : 1e9) - (order.has(b.id) ? order.get(b.id) : 1e9));
  }
  function load() {
    if (done) return Promise.resolve();
    if (loading) return loading;
    return (loading = new Promise((ok, bad) => {
      const s = document.createElement('script');
      s.src = SRC;
      s.onload = () => {
        const list = window.WALKS;
        window.WALKS = keep;   // 데이터 파일이 window.WALKS를 새 배열로 바꿔 놓으니 원래 배열을 돌려놓고 칸만 채운다
        s.remove();
        if (!Array.isArray(list)) { loading = null; bad(new Error('walks')); return; }
        merge(list);
        done = true; window.WALKS_FULL = true; loading = null;
        subs.splice(0).forEach(fn => { try { fn(); } catch (e) { /* 한 곳의 오류가 다른 곳을 막지 않게 */ } });
        ok();
      };
      s.onerror = () => { s.remove(); loading = null; bad(new Error('walks')); };
      document.head.appendChild(s);
    }));
  }
  // 첫 화면이 뜬 뒤 쉴 때 미리 받아 둔다(데이터 절약을 켠 기기는 필요할 때만 받는다)
  function warm() {
    const c = navigator.connection;
    if (done || (c && c.saveData)) return;
    const go = () => load().catch(() => { /* 필요할 때 다시 받는다 */ });
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 8000 }); else setTimeout(go, 3000);
  }
  if (document.readyState === 'complete') setTimeout(warm, 1500); else addEventListener('load', () => setTimeout(warm, 1500));
  window.DidakoWalks = { full: () => done, load, onFull: fn => { if (done) setTimeout(fn, 0); else subs.push(fn); } };
})();
