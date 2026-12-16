// ① 따라 하기 연습은 화면 없이 바로 시작한다. 시작 화면을 그리기 전에 <body> 첫머리에서 불러온다.
// ② 새 창으로 노트를 켜면 마지막으로 쓴 공동체·교회에 바로 간다. 초대·로그인 등 특별한 주소는 그대로 둔다.
// ③ 이 창에서 보던 곳에 따라 시작(main)·전환(switch)·조용히(quiet)를 고른다. 관리 화면은 조용히 둔다.
// ④ 새로 켤 때(main, 노트·교회·공동체 어디서든)는 홈 화면 아이콘과 같은 타일 안에서 말씀의 리본이 펼쳐지고 끝이 접힌다(1.16초, 1.3초 머묾. 2026-12-16 새 로고).
//    전환은 종이 위 리본이 펼쳐지거나(노트) 세 겹 끈(교회·공동체)이다(1.5초). 움직임 줄이기는 0.6초이고 처음부터 완성 그림이다.
//    새 창으로 켤 때(main)만 맨 아래에 만든 곳 코이노비아 로고를 작게 둔다. 전환 화면에는 두지 않는다.
// ⑤ hide()는 첫 화면이 다 그려진 뒤 닫고, didakoPlace.used/going은 곳 이름과 공동체 id만 기억한다. 개인 기록은 담지 않는다.
(() => {
  const me = document.currentScript;
  const requested = me && me.dataset.place;
  const place = ['note', 'community', 'church'].includes(requested) ? requested : 'note';
  const demo = new URLSearchParams(location.search).has('demo');
  const prefix = demo ? 'didako-demo-' : 'didako-';
  const validId = id => typeof id === 'string' && /^[\w-]{1,64}$/.test(id);
  const readLocal = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const writeLocal = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* 기억하지 못해도 화면은 연다 */ } };
  const readPlace = () => { try { return sessionStorage.getItem('didako-place'); } catch (e) { return null; } };
  const writePlace = value => { try { sessionStorage.setItem('didako-place', value); } catch (e) { /* 이 창에서만 기억한다 */ } };
  const unboot = () => document.documentElement.classList.remove('booting');
  window.didakoPlace = {
    used(value, id) {
      if (!['note', 'community', 'church'].includes(value)) return;
      writeLocal(prefix + 'last-place', value);
      if (value === 'community' && validId(id)) writeLocal(prefix + 'last-circle', id);
    },
    going(value) { if (['note', 'community', 'church'].includes(value)) writePlace(value); },
    // 로그아웃·계정 바꿈: 마지막으로 쓴 곳 기억을 지운다. 안 지우면 다음에 앱을 켤 때 앞 계정이 쓰던 공동체·교회로 바로 가 버린다(2026-12-01, 아이폰 앱 확인)
    forget() { ['didako-', 'didako-demo-'].forEach(p => { try { localStorage.removeItem(p + 'last-place'); localStorage.removeItem(p + 'last-circle'); } catch (e) { /* 못 지워도 로그아웃은 계속 */ } }); }
  };
  if (new URLSearchParams(location.search).has('tutorial')) {
    unboot(); window.didakoSplash = { hide() {} }; window.didakoPlace = { used() {}, going() {}, forget() {} }; return;
  }
  const prev = readPlace();
  // 세 앱의 함께하는 곳 링크는 그대로 둔다. 데모 안에서 링크가 ?demo를 생략해도
  // 같은 출처의 앞 화면이 데모였다면 데모 주소를 이어받는다(개인 기록은 건드리지 않는다).
  if (!demo && location.search === '' && prev && prev !== place) {
    let fromDemo = false;
    try {
      const from = new URL(document.referrer), here = new URL(location.href);
      fromDemo = from.origin === here.origin && from.searchParams.has('demo') &&
        /\/(?:note|community|app)\/(?:index\.html)?$/.test(from.pathname);
    } catch (e) { /* 앞 주소가 없으면 일반 주소 그대로 연다 */ }
    if (fromDemo) {
      try { location.replace(location.pathname + '?demo' + location.hash); return; }
      catch (e) { /* 이동할 수 없으면 이 주소로 연다 */ }
    }
  }
  if (!prev && place === 'note' && (location.search === '' || location.search === '?demo') &&
      (location.hash === '' || location.hash === '#/today')) {
    const last = readLocal(prefix + 'last-place'), id = readLocal(prefix + 'last-circle');
    const cmLogin = !!(readLocal('didako-cm-sbh') || readLocal('didako-note-sb'));
    const churchLogin = !!(readLocal('didako-token') && readLocal('didako-church-url'));
    let to = '';
    if (last === 'community' && validId(id) && (demo || cmLogin))
      to = '../community/' + (demo ? '?demo&c=' : '?c=') + encodeURIComponent(id);
    else if (last === 'church' && (demo || churchLogin)) to = '../app/' + (demo ? '?demo' : '');
    if (to) { try { location.replace(to); return; } catch (e) { /* 열 수 없으면 노트로 */ } }
  }
  let mode = !prev ? 'main' : prev === place ? 'quiet' : 'switch';
  if (place === 'church' && (location.hash.startsWith('#admin') || location.hash.startsWith('#church-admin'))) mode = 'quiet';
  writePlace(place);
  if (mode === 'quiet') { unboot(); window.didakoSplash = { hide() {} }; return; }
  const css = `.splash { position: fixed; inset: 0; z-index: 60; background: var(--page); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .5em; padding: 24px; text-align: center; transition: opacity .25s ease-out; }
.splash.out { opacity: 0; pointer-events: none; }
/* 처음 켤 때: 홈 화면 아이콘과 같은 타일을 화면 한가운데에(아이폰 앱 실행 화면의 빈 타일과 같은 자리), 이름은 그 아래.
   타일 바탕은 가만히 있고 안의 리본이 펼쳐진 뒤 아래 didako 레터링이 떠오른다(2026-12-16 레터링 아이콘). 코이데 app/splash.js와 같은 크기·자리 */
.fl-tile { display: block; width: 112px; height: 112px; border-radius: 25px; overflow: hidden; flex: none; }
.fl-tile svg { display: block; width: 100%; height: 100%; }
.fl-text { position: absolute; left: 0; right: 0; top: calc(50% + 76px); display: flex; flex-direction: column; align-items: center; gap: .5em; padding: 0 24px; }
@media (prefers-reduced-motion: no-preference) {
  .fd-sweep { animation: fd-sweep .82s cubic-bezier(.38, .06, .28, 1) both; }
  .fd-drop { animation: fd-drop .46s .70s cubic-bezier(.22, .74, .29, 1) both; transform-origin: 396px 136px; }
  .fd-word { animation: fd-word .45s .9s cubic-bezier(.2, .7, .3, 1) both; }
  .sw-note .fd-sweep { animation-duration: .7s; animation-delay: .1s; }
  .sw-note .fd-drop { animation-delay: .6s; transform-origin: 13.99px 4.23px; }
}
@keyframes fd-sweep { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
@keyframes fd-word { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@keyframes fd-drop { from { clip-path: inset(0 0 100% 0); transform: scaleY(.55); } to { clip-path: inset(0); transform: scaleY(1); } }
.splash-name { margin: 0; font-family: var(--f-display); font-size: 1.6em; font-weight: 700; color: var(--ink); }
.splash-sub { margin: 0; color: var(--ink-2); font-size: .9em; }
.sp-in { animation: sp-in .45s cubic-bezier(.2, .7, .3, 1) both; }
.sp-in.d1 { animation-delay: 1s; } .sp-in.d2 { animation-delay: 1.12s; }
@keyframes sp-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
/* 시작 화면 맨 아래: 만든 곳 코이노비아 로고(매듭 + KOINOBIA). 보조 글자색 한 가지로 작게, 이름보다 늦게 나타난다 */
.splash-by { position: absolute; left: 0; right: 0; bottom: calc(40px + env(safe-area-inset-bottom, 0px)); display: flex; align-items: center; justify-content: center; gap: 7px; color: var(--ink-2); animation: sp-in .45s cubic-bezier(.2, .7, .3, 1) .35s both; }
.splash-by svg { display: block; } .splash-by .by-knot { width: 18px; height: 18px; } .splash-by .wm { height: 11px; width: auto; }
@media (max-height: 420px) { .splash-by { display: none; } }
@media (prefers-reduced-motion: reduce) { .splash { transition: none; } .sp-in, .splash-by { animation: none; } }
.sw-in { animation: sp-in .45s cubic-bezier(.2, .7, .3, 1) both; }
.sw-in.d1 { animation-delay: .12s; } .sw-in.d2 { animation-delay: .22s; }
.sw-note { width: 76px; height: 92px; border-radius: 12px; border: 2px solid var(--line-strong); background: var(--surface); display: grid; place-items: center; margin-bottom: .4em; position: relative; }
.sw-note::before, .sw-note::after { content: ''; position: absolute; left: 14px; right: 14px; height: 6px; border-radius: 3px; background: var(--surface-2); }
.sw-note::before { bottom: 22px; } .sw-note::after { bottom: 12px; right: 30px; }
.sw-note svg { width: 34px; height: 34px; margin-bottom: 18px; }
.sw-cord { position: relative; width: 240px; max-width: 100%; height: 64px; margin-bottom: .4em; }
.sw-cord svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; fill: none; stroke-linecap: round; stroke-linejoin: round; animation: sw-wipe .9s cubic-bezier(.4, 0, .2, 1) both; }
.sw-name { margin: 0; font-family: var(--f-display); font-size: 1.6em; font-weight: 700; color: var(--ink); animation: sw-in .45s cubic-bezier(.2, .7, .3, 1) .12s both; }
.sw-sub { margin: 0; color: var(--ink-2); font-size: .9em; animation: sw-in .45s cubic-bezier(.2, .7, .3, 1) .22s both; }
@keyframes sw-wipe { from { clip-path: inset(-10px 100% -10px -10px); } to { clip-path: inset(-10px); } }
@keyframes sw-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .sw-in, .sw-cord svg, .sw-name, .sw-sub { animation: none; } }
/* 작은 선물 · 분위기 팩(2026-12-16): 매달 동참하는 분의 처음 시작 화면 바탕에 계절 그림. 그림은 가운데를 비워 두어 로고가 하늘 위에 뜬다.
   로고는 초록·갈색 타일 바탕과 레터링 없이 크림색 심볼과 금빛 반짝이만 그림 위에 그린다(사용자: 분위기에 맞게, 레터링 없이 심볼로, 별 표시는 남기기). 밝은 하늘에서도 보이게 부드러운 그림자를 깐다.
   이름·소개 글은 그림을 가리지 않게 감추고, 맨 아래 코이노비아 로고는 흰색으로 */
.splash.gift { background: var(--page); }
.gift-bg { position: absolute; inset: 0; background-position: center; background-size: cover; background-repeat: no-repeat; }
.splash.gift .fl-tile { position: relative; width: 148px; height: 148px; border-radius: 0; overflow: visible; filter: drop-shadow(0 2px 3px rgba(40, 28, 16, .35)) drop-shadow(0 6px 18px rgba(40, 28, 16, .3)); }
.splash.gift .fl-tile svg { overflow: visible; }
.splash.gift .fl-tile svg > rect { display: none; }
.splash.gift .fd-word { display: none; }
/* 레터링을 빼면 i 위 금빛 반짝이도 빠지므로, 심볼 아이콘(icons/icon-small.svg)과 같은 자리에 금빛 반짝이를 둔다. 그림이 다 그려진 뒤 살짝 피어난다 */
.fd-star { display: none; }
.splash.gift .fd-star { display: inline; }
.splash.gift .fd-star path { transform-box: fill-box; transform-origin: center; }
@media (prefers-reduced-motion: no-preference) { .splash.gift .fd-star path { animation: gift-star .5s 1.05s cubic-bezier(.2, .7, .3, 1.3) both; } }
@keyframes gift-star { from { opacity: 0; transform: scale(.2) rotate(-30deg); } to { opacity: 1; transform: none; } }
.splash.gift .splash-name, .splash.gift .splash-sub { display: none; }
.splash.gift .splash-by { color: #fff; filter: drop-shadow(0 1px 2px rgba(0, 0, 0, .4)); }
@media (prefers-reduced-motion: no-preference) { .gift-bg { animation: gift-in 2s cubic-bezier(.2, .7, .3, 1) both; } }
@keyframes gift-in { from { opacity: 0; transform: scale(1.06); } 40% { opacity: 1; } to { opacity: 1; transform: none; } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  // 시작 화면 타일: 홈 화면 아이콘(icons/icon.svg)과 같은 그림(위 말씀의 리본 + 아래 didako 레터링). 움직임은 위 CSS(fd-)가 맡는다
  const TILE = '<svg viewBox="0 0 512 512"><defs><linearGradient id="fd-bg" x2=".82" y2="1"><stop stop-color="#805837"/><stop offset="1" stop-color="#52341f"/></linearGradient><filter id="fd-shade" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="6" stdDeviation="6" flood-opacity=".15"/></filter><linearGradient id="fd-fold" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#cfac84"/><stop offset=".46" stop-color="#fff3df"/></linearGradient></defs><rect width="512" height="512" fill="url(#fd-bg)"/><g filter="url(#fd-shade)"><path class="fd-drop" fill="url(#fd-fold)" d="M351 136H420Q441 136 441 174V312Q441 329 428 318L403 298Q396 292 389 298L364 318Q351 329 351 312Z"/><path class="fd-sweep" fill="#fff3df" d="M-5 364C143 366 205 100 361 100C414 100 441 114 441 174V195C423 163 325 176 249 236S116 400 -5 396Z"/></g><g class="fd-star" transform="translate(400 398) scale(1.25 1.42)"><path fill="#EBC98E" d="M0 -47C5 -14 11 -6 38 0C11 6 5 14 0 47C-5 14 -11 6 -38 0C-11 -6 -5 -14 0 -47Z"/></g><g class="fd-word"><g transform="translate(133.76 468.00) scale(0.04100)"><path d="M649 -199 630 -200V-1151Q630 -1190 622.5 -1206.0Q615 -1222 598 -1233L589 -1239Q565 -1255 555.0 -1271.0Q545 -1287 545 -1312Q545 -1341 562.0 -1362.0Q579 -1383 622 -1401L801 -1474Q852 -1495 881.0 -1502.5Q910 -1510 935 -1510Q972 -1510 990.5 -1487.0Q1009 -1464 1009 -1427V-266Q1009 -217 1015.0 -200.0Q1021 -183 1031 -173L1041 -164Q1061 -146 1072.5 -128.0Q1084 -110 1084 -81Q1084 -43 1061.5 -21.5Q1039 0 1001 0H810Q747 0 698.0 -47.0Q649 -94 649 -155ZM30 -417Q30 -576 85.5 -687.5Q141 -799 240.0 -857.5Q339 -916 469 -916Q573 -916 648.5 -869.0Q724 -822 782 -726L680 -602Q649 -666 617.5 -689.0Q586 -712 548 -712Q510 -712 481.5 -683.5Q453 -655 437.0 -599.5Q421 -544 421 -462Q421 -375 439.0 -319.5Q457 -264 488.5 -238.0Q520 -212 560 -212Q600 -212 634.0 -240.0Q668 -268 694 -332L759 -258Q685 -128 592.5 -54.0Q500 20 375 20Q273 20 195.0 -33.5Q117 -87 73.5 -185.5Q30 -284 30 -417Z M1585 -834V-266Q1585 -217 1590.5 -199.5Q1596 -182 1607 -173L1617 -164Q1638 -147 1649.0 -128.5Q1660 -110 1660 -81Q1660 -43 1637.5 -21.5Q1615 0 1577 0H1214Q1176 0 1153.5 -21.5Q1131 -43 1131 -81Q1131 -110 1142.0 -128.5Q1153 -147 1174 -164L1184 -173Q1195 -182 1200.5 -199.5Q1206 -217 1206 -266V-558Q1206 -597 1198.5 -613.0Q1191 -629 1174 -640L1165 -646Q1141 -662 1131.0 -678.0Q1121 -694 1121 -719Q1121 -748 1138.0 -769.0Q1155 -790 1198 -808L1377 -881Q1428 -902 1457.5 -909.5Q1487 -917 1511 -917Q1548 -917 1566.5 -894.0Q1585 -871 1585 -834Z M2319 -199 2300 -200V-1151Q2300 -1190 2292.5 -1206.0Q2285 -1222 2268 -1233L2259 -1239Q2235 -1255 2225.0 -1271.0Q2215 -1287 2215 -1312Q2215 -1341 2232.0 -1362.0Q2249 -1383 2292 -1401L2471 -1474Q2522 -1495 2551.0 -1502.5Q2580 -1510 2605 -1510Q2642 -1510 2660.5 -1487.0Q2679 -1464 2679 -1427V-266Q2679 -217 2685.0 -200.0Q2691 -183 2701 -173L2711 -164Q2731 -146 2742.5 -128.0Q2754 -110 2754 -81Q2754 -43 2731.5 -21.5Q2709 0 2671 0H2480Q2417 0 2368.0 -47.0Q2319 -94 2319 -155ZM1700 -417Q1700 -576 1755.5 -687.5Q1811 -799 1910.0 -857.5Q2009 -916 2139 -916Q2243 -916 2318.5 -869.0Q2394 -822 2452 -726L2350 -602Q2319 -666 2287.5 -689.0Q2256 -712 2218 -712Q2180 -712 2151.5 -683.5Q2123 -655 2107.0 -599.5Q2091 -544 2091 -462Q2091 -375 2109.0 -319.5Q2127 -264 2158.5 -238.0Q2190 -212 2230 -212Q2270 -212 2304.0 -240.0Q2338 -268 2364 -332L2429 -258Q2355 -128 2262.5 -54.0Q2170 20 2045 20Q1943 20 1865.0 -33.5Q1787 -87 1743.5 -185.5Q1700 -284 1700 -417Z M3320 -160V-188L3285 -190V-704Q3285 -738 3270.5 -758.0Q3256 -778 3228 -778Q3209 -778 3194.0 -767.5Q3179 -757 3179 -738V-691Q3179 -610 3130.0 -567.5Q3081 -525 2989 -525Q2903 -525 2863.0 -561.5Q2823 -598 2823 -662Q2823 -727 2876.0 -785.0Q2929 -843 3035.0 -879.5Q3141 -916 3299 -916Q3492 -916 3578.0 -845.0Q3664 -774 3664 -650V-259Q3664 -246 3670.5 -234.5Q3677 -223 3695 -223Q3704 -223 3710.5 -226.0Q3717 -229 3723 -233Q3728 -236 3734.5 -238.5Q3741 -241 3749 -241Q3769 -241 3780.0 -222.5Q3791 -204 3791 -179Q3791 -132 3762.0 -86.0Q3733 -40 3679.5 -10.0Q3626 20 3552 20Q3453 20 3386.5 -31.0Q3320 -82 3320 -160ZM2793 -207Q2793 -344 2903.5 -420.0Q3014 -496 3208 -496Q3250 -496 3286.0 -491.0Q3322 -486 3344 -476L3307 -363Q3291 -374 3278.0 -378.0Q3265 -382 3247 -382Q3213 -382 3192.5 -355.5Q3172 -329 3172 -285Q3172 -241 3193.5 -216.0Q3215 -191 3254 -191Q3277 -191 3295.0 -200.0Q3313 -209 3320 -219L3342 -109Q3305 -48 3226.5 -14.0Q3148 20 3057 20Q2933 20 2863.0 -44.0Q2793 -108 2793 -207Z M3896 0Q3858 0 3835.5 -21.5Q3813 -43 3813 -81Q3813 -110 3824.0 -128.5Q3835 -147 3856 -164L3866 -173Q3877 -182 3882.5 -199.5Q3888 -217 3888 -266V-1151Q3888 -1190 3880.5 -1206.0Q3873 -1222 3856 -1233L3847 -1239Q3823 -1255 3813.0 -1271.0Q3803 -1287 3803 -1312Q3803 -1341 3820.0 -1362.0Q3837 -1383 3880 -1401L4059 -1474Q4110 -1495 4139.0 -1502.5Q4168 -1510 4193 -1510Q4230 -1510 4248.5 -1487.0Q4267 -1464 4267 -1427V-266Q4267 -214 4271.0 -194.0Q4275 -174 4287 -163L4299 -152Q4331 -123 4331 -81Q4331 0 4257 0ZM4152 -436 4460 -690Q4471 -699 4471.0 -709.5Q4471 -720 4459 -731L4445 -744Q4429 -758 4422.5 -774.0Q4416 -790 4416 -812Q4416 -851 4440.0 -873.5Q4464 -896 4506 -896H4806Q4844 -896 4866.5 -874.5Q4889 -853 4889 -815Q4889 -779 4866.0 -749.0Q4843 -719 4778 -711Q4744 -707 4718.0 -696.0Q4692 -685 4654 -654L4210 -293ZM4542 -675 4810 -236Q4823 -215 4834.5 -201.5Q4846 -188 4862 -174Q4896 -144 4907.5 -123.0Q4919 -102 4919 -76Q4919 -41 4896.5 -20.5Q4874 0 4836 0H4439Q4407 0 4386.0 -22.0Q4365 -44 4365 -81Q4365 -102 4371.0 -116.5Q4377 -131 4391 -145L4403 -157Q4417 -171 4413.5 -189.5Q4410 -208 4389 -244L4264 -460Z M5447 -916Q5595 -916 5704.0 -856.0Q5813 -796 5873.0 -690.0Q5933 -584 5933 -445Q5933 -318 5870.5 -213.0Q5808 -108 5695.5 -45.5Q5583 17 5433 17Q5286 17 5176.5 -43.0Q5067 -103 5007.0 -209.0Q4947 -315 4947 -454Q4947 -582 5009.5 -686.5Q5072 -791 5184.5 -853.5Q5297 -916 5447 -916ZM5512 -171Q5538 -178 5551.0 -211.0Q5564 -244 5560.0 -308.0Q5556 -372 5530 -473Q5505 -575 5477.5 -633.0Q5450 -691 5422.0 -713.0Q5394 -735 5368 -728Q5342 -721 5329.0 -688.0Q5316 -655 5320.5 -591.0Q5325 -527 5350 -426Q5376 -325 5403.0 -266.5Q5430 -208 5458.0 -186.0Q5486 -164 5512 -171Z" fill="#fff3df"/><path d="M1390.5 -1848.01C1444.894704 -1551.6286 1499.289408 -1481.8917999999999 1730.4669 -1412.155C1499.289408 -1342.4182 1444.894704 -1272.6814 1390.5 -976.3C1336.105296 -1272.6814 1281.710592 -1342.4182 1050.5331 -1412.155C1281.710592 -1481.8917999999999 1336.105296 -1551.6286 1390.5 -1848.01Z" fill="#EBC98E"/></g></g></svg>';
  // 종이 위 작은 리본(노트 전환 화면): 마크(#i-didako)와 같은 그림을 펼쳐 그린다. 접힌 곳 그늘은 쪽마다 있는 i-didako-fold
  const RIBBON = '<svg viewBox="0 0 16 16" aria-hidden="true"><g class="fd-drop"><path d="M12.47 4.23H14.79Q15.50 4.23 15.50 5.51V10.15Q15.50 10.72 15.06 10.35L14.22 9.68Q13.99 9.48 13.75 9.68L12.91 10.35Q12.47 10.72 12.47 10.15Z" fill="var(--accent)"/><path d="M12.47 4.23H14.79Q15.50 4.23 15.50 5.51V10.15Q15.50 10.72 15.06 10.35L14.22 9.68Q13.99 9.48 13.75 9.68L12.91 10.35Q12.47 10.72 12.47 10.15Z" fill="url(#i-didako-fold)"/></g><path class="fd-sweep" d="M0.50 11.90C5.48 11.97 7.56 3.02 12.81 3.02C14.59 3.02 15.50 3.49 15.50 5.51V6.22C14.90 5.14 11.60 5.58 9.04 7.59S4.57 13.11 0.50 12.98Z" fill="var(--accent)"/></svg>';
  // 앱 관리 전환 화면(showAdSplash)과 같은 세 가닥 엮임. 이 부품은 앱 코드보다 먼저 돈다.
  const STRAND = ['var(--accent)', 'var(--accent-mid)', 'var(--ink-2)'];
  function braidPaths(len, amp, periods, vert, sw, ol, cols, n, sub) {
    ol = ol == null ? 3 : ol; cols = cols || STRAND; n = n || periods * 22; sub = sub || 1;
    const ph = [0, 2 * Math.PI / 3, 4 * Math.PI / 3], out = [], f = v => v.toFixed(2);
    for (let i = 0; i < n; i++) {
      ph.map((p, k) => {
        const pts = [];
        for (let m = 0; m <= sub; m++) { const t = (i + m / sub) / n; pts.push([len * t, amp * Math.sin(t * periods * 2 * Math.PI + p)]); }
        const tm = (i + .5) / n;
        return { k, pts, z: Math.cos(tm * periods * 2 * Math.PI + p) };
      }).sort((a, b) => a.z - b.z).forEach(o => {
        const d = o.pts.map((q, m) => (m ? 'L' : 'M') + (vert ? `${f(q[1])} ${f(q[0])}` : `${f(q[0])} ${f(q[1])}`)).join('');
        out.push(`<path d="${d}" stroke="var(--cord-bg, var(--page))" stroke-width="${sw + ol}" stroke-linecap="butt"/><path d="${d}" stroke="${cols[o.k]}" stroke-width="${sw}" stroke-linecap="round"/>`);
      });
    }
    return out.join('');
  }
  const braidH = (w, h, per, sw) => `<svg viewBox="0 ${-h / 2} ${w} ${h}" aria-hidden="true">${braidPaths(w, h / 2 - sw, per, false, sw)}</svg>`;
  const first = `<span class="fl-tile">${TILE}</span><div class="fl-text"><p class="splash-name">디다코</p><p class="splash-sub">말씀 앞에서 묻고, 품고, 알게 되는 곳</p></div>`;
  const noteSwitch = `<span class="sw-note sw-in">${RIBBON}</span><p class="splash-name sw-in d1">디다코 노트</p><p class="splash-sub sw-in d2">말씀 앞에서 묻고, 품고, 알게 되는 곳</p>`;
  const name = place === 'community' ? '디다코 공동체' : '디다코 교회';
  const sub = place === 'community' ? '공동체와 말씀을 함께 읽어요.' : '말씀을 함께 읽고 나누고 간직해요';
  const joined = `<div class="sw-cord">${braidH(240, 64, 2.5, 5)}</div><p class="sw-name">${name}</p><p class="sw-sub">${sub}</p>`;
  // 코이노비아 로고(대문 koinobia 저장소의 tabs.js LOGO·WORDMARK를 옮겨 옴. 매듭은 2026-11-22 띠 모양. 로고가 바뀌면 코이데 splash.js와 같이 바꾼다).
  const by = mode === 'main' ? '<div class="splash-by"><svg class="by-knot" viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(-1.15 -1.35) scale(0.20083)" fill="currentColor"><path d="M199.83 412.89 C194.17 414.99 188.52 416.70 182.97 418.05 C177.42 419.39 171.95 420.36 166.63 420.97 C161.32 421.58 156.15 421.83 151.18 421.75 C146.21 421.67 141.45 421.26 136.93 420.55 C132.41 419.84 128.15 418.84 124.17 417.59 C120.19 416.34 116.49 414.85 113.10 413.16 C109.71 411.47 106.62 409.59 103.82 407.56 C101.03 405.54 98.54 403.37 96.33 401.10 C94.11 398.83 92.17 396.45 90.48 393.98 C88.80 391.50 87.35 388.94 86.13 386.27 C84.92 383.61 83.92 380.84 83.14 377.95 C82.36 375.07 81.80 372.05 81.48 368.90 C81.15 365.75 81.06 362.46 81.23 359.02 C81.39 355.58 81.83 352.00 82.56 348.29 C83.29 344.58 84.32 340.75 85.67 336.81 C87.03 332.88 88.71 328.85 90.74 324.77 C92.77 320.69 95.15 316.56 97.88 312.42 C100.61 308.28 103.70 304.14 107.13 300.06 C110.57 295.97 114.36 291.93 118.49 287.99 C122.62 284.05 127.09 280.22 131.88 276.54 C136.66 272.85 141.76 269.32 147.15 265.99 C152.54 262.65 158.21 259.51 164.13 256.61 C170.05 253.72 176.22 251.05 182.59 248.67 C188.96 246.28 195.53 244.16 202.26 242.35 C208.99 240.54 215.88 239.03 222.86 237.84 C229.85 236.65 236.93 235.78 244.07 235.25 C251.20 234.72 258.38 234.52 265.54 234.67 C272.71 234.82 279.86 235.30 286.95 236.13 C294.03 236.95 301.04 238.11 307.93 239.60 L312.63 205.10 C304.77 203.44 296.79 202.09 288.74 201.07 C280.69 200.04 272.57 199.33 264.42 198.95 C256.28 198.57 248.10 198.52 239.94 198.80 C231.78 199.07 223.63 199.68 215.55 200.62 C207.46 201.56 199.43 202.83 191.51 204.43 C183.59 206.02 175.77 207.95 168.09 210.20 C160.42 212.45 152.90 215.02 145.57 217.90 C138.24 220.79 131.10 223.98 124.20 227.48 C117.30 230.97 110.64 234.76 104.26 238.84 C97.87 242.91 91.77 247.27 85.99 251.88 C80.22 256.50 74.76 261.37 69.67 266.48 C64.59 271.59 59.86 276.93 55.55 282.48 C51.24 288.03 47.33 293.78 43.88 299.70 C40.42 305.61 37.42 311.70 34.91 317.90 C32.40 324.11 30.38 330.43 28.89 336.82 C27.40 343.21 26.45 349.66 26.06 356.09 C25.66 362.53 25.84 368.96 26.59 375.28 C27.34 381.60 28.68 387.82 30.58 393.84 C32.48 399.85 34.96 405.66 37.96 411.16 C40.96 416.66 44.49 421.85 48.49 426.65 C52.48 431.45 56.93 435.87 61.75 439.83 C66.57 443.80 71.76 447.32 77.24 450.37 C82.72 453.42 88.49 456.01 94.46 458.12 C100.44 460.23 106.62 461.87 112.95 463.05 C119.28 464.23 125.76 464.95 132.33 465.23 C138.90 465.51 145.56 465.34 152.28 464.75 C158.99 464.16 165.76 463.15 172.53 461.73 C179.31 460.31 186.10 458.48 192.87 456.27 C199.63 454.05 206.37 451.45 213.06 448.49 C219.74 445.52 226.37 442.18 232.90 438.50 Z"/><path d="M389.91 278.24 C394.56 282.10 398.86 286.13 402.80 290.27 C406.75 294.40 410.32 298.65 413.51 302.95 C416.69 307.25 419.50 311.60 421.91 315.95 C424.32 320.29 426.35 324.62 427.99 328.89 C429.63 333.15 430.90 337.35 431.81 341.42 C432.72 345.49 433.27 349.44 433.50 353.22 C433.74 357.00 433.66 360.62 433.30 364.05 C432.94 367.48 432.31 370.72 431.45 373.78 C430.59 376.83 429.50 379.70 428.20 382.40 C426.90 385.10 425.40 387.63 423.71 390.01 C422.01 392.40 420.11 394.65 418.00 396.77 C415.88 398.88 413.56 400.88 410.99 402.74 C408.42 404.60 405.62 406.32 402.56 407.89 C399.50 409.47 396.18 410.88 392.60 412.10 C389.02 413.32 385.19 414.35 381.10 415.14 C377.02 415.94 372.69 416.49 368.14 416.78 C363.59 417.06 358.82 417.07 353.87 416.77 C348.93 416.48 343.80 415.87 338.54 414.94 C333.28 414.01 327.89 412.74 322.41 411.13 C316.94 409.53 311.38 407.57 305.80 405.27 C300.22 402.97 294.61 400.32 289.02 397.32 C283.44 394.32 277.89 390.98 272.42 387.30 C266.95 383.62 261.56 379.61 256.31 375.29 C251.05 370.96 245.93 366.33 241.00 361.41 C236.07 356.48 231.31 351.28 226.79 345.82 C222.27 340.37 217.98 334.67 213.95 328.75 C209.92 322.84 206.17 316.72 202.71 310.45 C199.25 304.17 196.10 297.73 193.27 291.18 C190.44 284.64 187.94 277.98 185.78 271.27 L153.55 284.45 C156.05 292.09 158.87 299.67 162.01 307.16 C165.14 314.64 168.59 322.03 172.34 329.27 C176.08 336.52 180.12 343.62 184.44 350.55 C188.76 357.48 193.36 364.23 198.22 370.77 C203.07 377.30 208.19 383.62 213.53 389.68 C218.88 395.75 224.46 401.55 230.24 407.07 C236.03 412.59 242.01 417.82 248.18 422.73 C254.34 427.64 260.67 432.22 267.15 436.45 C273.63 440.68 280.24 444.55 286.96 448.04 C293.68 451.53 300.50 454.64 307.39 457.33 C314.27 460.03 321.22 462.32 328.19 464.17 C335.16 466.02 342.15 467.44 349.11 468.40 C356.07 469.36 363.00 469.87 369.86 469.90 C376.71 469.93 383.48 469.49 390.11 468.57 C396.74 467.64 403.22 466.22 409.50 464.32 C415.77 462.41 421.84 460.01 427.61 457.13 C433.38 454.25 438.86 450.89 443.96 447.08 C449.06 443.27 453.78 439.00 458.03 434.35 C462.29 429.69 466.08 424.65 469.34 419.29 C472.60 413.94 475.34 408.29 477.50 402.43 C479.66 396.57 481.26 390.51 482.28 384.36 C483.31 378.20 483.76 371.94 483.66 365.67 C483.56 359.39 482.92 353.11 481.76 346.88 C480.60 340.65 478.93 334.47 476.79 328.40 C474.64 322.33 472.03 316.36 468.99 310.53 C465.94 304.70 462.47 299.01 458.60 293.49 C454.73 287.97 450.47 282.62 445.85 277.46 C441.23 272.31 436.25 267.34 430.96 262.59 C425.66 257.83 420.03 253.30 414.12 248.99 C408.21 244.69 402.01 240.62 395.55 236.80 Z"/><path d="M178.26 180.96 C179.28 175.00 180.61 169.26 182.22 163.77 C183.84 158.29 185.73 153.08 187.86 148.17 C189.99 143.25 192.36 138.65 194.91 134.39 C197.47 130.13 200.21 126.21 203.08 122.65 C205.95 119.10 208.95 115.90 212.02 113.08 C215.10 110.26 218.24 107.81 221.40 105.71 C224.55 103.62 227.73 101.88 230.88 100.47 C234.03 99.07 237.15 97.99 240.22 97.21 C243.30 96.43 246.33 95.94 249.31 95.72 C252.30 95.49 255.24 95.52 258.16 95.80 C261.08 96.08 263.97 96.60 266.86 97.37 C269.75 98.14 272.64 99.16 275.53 100.45 C278.43 101.74 281.33 103.31 284.22 105.18 C287.11 107.04 289.99 109.21 292.84 111.69 C295.69 114.18 298.50 116.99 301.22 120.13 C303.95 123.27 306.60 126.74 309.12 130.54 C311.64 134.34 314.03 138.46 316.25 142.90 C318.46 147.33 320.51 152.07 322.33 157.10 C324.15 162.12 325.75 167.42 327.10 172.96 C328.44 178.51 329.53 184.30 330.33 190.28 C331.12 196.27 331.63 202.45 331.83 208.78 C332.02 215.12 331.90 221.60 331.45 228.17 C331.00 234.75 330.22 241.42 329.10 248.13 C327.99 254.85 326.53 261.60 324.74 268.33 C322.94 275.07 320.81 281.78 318.35 288.43 C315.88 295.07 313.09 301.64 309.98 308.08 C306.88 314.53 303.46 320.84 299.75 326.97 C296.04 333.11 292.04 339.06 287.79 344.78 C283.53 350.50 279.02 356.00 274.29 361.22 L301.82 382.54 C307.18 376.56 312.34 370.32 317.25 363.86 C322.16 357.41 326.84 350.73 331.24 343.86 C335.64 337.00 339.78 329.94 343.62 322.74 C347.46 315.53 351.00 308.17 354.24 300.70 C357.47 293.23 360.38 285.64 362.96 277.98 C365.54 270.32 367.78 262.58 369.66 254.82 C371.55 247.05 373.09 239.25 374.26 231.46 C375.42 223.67 376.23 215.89 376.65 208.16 C377.07 200.44 377.12 192.78 376.78 185.21 C376.45 177.65 375.72 170.18 374.62 162.87 C373.51 155.56 372.01 148.40 370.13 141.44 C368.25 134.48 365.99 127.72 363.34 121.21 C360.69 114.70 357.67 108.44 354.27 102.49 C350.87 96.54 347.10 90.90 342.99 85.62 C338.87 80.34 334.40 75.43 329.61 70.95 C324.82 66.47 319.71 62.42 314.34 58.86 C308.96 55.30 303.30 52.24 297.45 49.73 C291.60 47.22 285.55 45.26 279.39 43.91 C273.23 42.55 266.96 41.79 260.70 41.64 C254.43 41.49 248.17 41.95 242.02 43.01 C235.86 44.06 229.82 45.71 223.97 47.90 C218.12 50.09 212.48 52.83 207.09 56.05 C201.71 59.27 196.59 62.97 191.78 67.09 C186.96 71.21 182.45 75.75 178.26 80.64 C174.07 85.53 170.21 90.78 166.69 96.33 C163.16 101.88 159.97 107.73 157.12 113.84 C154.28 119.95 151.77 126.32 149.62 132.90 C147.46 139.48 145.64 146.27 144.18 153.24 C142.71 160.20 141.59 167.34 140.82 174.61 C140.05 181.88 139.62 189.29 139.55 196.79 Z"/></g></svg><svg class="wm" viewBox="0 -26 6024 752" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="14" stroke-linejoin="round"><path d="M0 700H91V454L204 333L470 700H574L262 271L516 0H466L91 394V0H0Z"/><path d="M1778 0V700H1869V0Z"/><path d="M2823 0V535H2819L2264 -12H2259V700H2305V165H2309L2864 712H2869V0Z"/><path d="M4153 700H4404Q4471 700 4517.0 682.5Q4563 665 4591.0 637.0Q4619 609 4631.5 573.5Q4644 538 4644 502Q4644 445 4619.5 411.0Q4595 377 4561.0 359.0Q4527 341 4491.0 335.0Q4455 329 4433 328V324Q4468 324 4499.0 310.5Q4530 297 4553.5 275.5Q4577 254 4591.0 225.5Q4605 197 4605 165Q4605 137 4593.0 108.0Q4581 79 4556.5 55.0Q4532 31 4493.5 15.5Q4455 0 4403 0H4153ZM4244 656V350H4354Q4403 350 4439.0 363.0Q4475 376 4498.5 398.0Q4522 420 4533.5 449.0Q4545 478 4545 510Q4545 545 4532.5 572.0Q4520 599 4499.0 618.0Q4478 637 4449.5 646.5Q4421 656 4389 656ZM4244 306V44H4366Q4405 44 4432.5 55.0Q4460 66 4477.5 84.0Q4495 102 4503.0 125.0Q4511 148 4511 171Q4511 200 4499.5 225.0Q4488 250 4467.5 268.0Q4447 286 4420.5 296.0Q4394 306 4364 306Z"/><path d="M4964 0V700H5055V0Z"/><path d="M5345 700 L5681 -12 L6017 700 L5921.4 700 L5681 190.6 L5440.6 700Z"/></g><g fill="none" stroke="currentColor" stroke-width="105"><circle cx="1096" cy="350" r="316.5"/><circle cx="3511" cy="350" r="316.5"/></g></svg></div>' : '';
  const inner = (mode === 'main' ? first : place === 'note' ? noteSwitch : joined) + by;
  // 작은 선물 · 분위기 팩(2026-12-16): 매달 동참하는 분(앱 아이콘을 고를 수 있는 분)은 처음 시작 화면 바탕에 계절 그림이 깔린다.
  //  family-support.js가 이 기기에 {free: 고를 수 있나, pack: 'koide'(들판과 계절) | 'didako'(성경 땅) | 'off'(기본)}를 적어 둔다. 고르지 않았으면 이 앱의 팩
  const giftUrl = (() => {
    try {
      const g = JSON.parse(localStorage.getItem('family-gift') || 'null');
      if (!g || !g.free) return '';
      const pack = g.pack || 'didako'; if (pack !== 'koide' && pack !== 'didako') return '';
      const m = new Date().getMonth() + 1, season = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
      return new URL('img/gift/' + pack + '-' + season + '.webp', me.src).href;
    } catch (e) { return ''; }
  })();
  const gift = mode === 'main' && giftUrl;
  me.insertAdjacentHTML('afterend', `<div id="splash" class="splash${gift ? ' gift' : ''}" aria-hidden="true">${gift ? `<div class="gift-bg" style="background-image:url('${gift}')"></div>` : ''}${inner}</div>`);
  let at = performance.now(), painted = false;
  // 첫 화면을 다 그린 뒤 불러도 정한 머무는 시간은 시작 화면이 실제로 처음 그려진 때부터 센다(2026-12-16).
  //  처음 접속처럼 불러올 것이 많으면 첫 그림이 늦게 나와, 읽은 때부터 세면 리본이 펼쳐지기도 전에 닫혔다. 그린 때 움직임도 처음부터 다시
  requestAnimationFrame(() => { painted = true; at = performance.now(); const s = document.getElementById('splash'); if (s) s.getAnimations({ subtree: true }).forEach(a => { a.currentTime = 0; }); });
  window.didakoSplash = {
    hide() {
      const s = document.getElementById('splash'); if (!s || s.classList.contains('out')) return unboot();
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const stay = calm ? 600 : mode === 'main' ? 1700 : 1500; // 처음 켤 때는 리본 뒤 레터링까지 보이게 1.7초(2026-12-16)
      const go = () => { if (!painted && !document.hidden) return setTimeout(go, 50); const left = stay - (performance.now() - at); if (left > 16) return setTimeout(go, left); s.classList.add('out'); unboot(); setTimeout(() => s.remove(), calm ? 0 : 300); };
      go();
    }
  };
})();
