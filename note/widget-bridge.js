/* 아이폰 앱(native/didako) 안에서만 일하는 작은 다리.
   노트에서 고른 색 테마와 화면 모드를 앱에 알려 주면, 앱이 홈 화면 위젯에 전해서 위젯 색이 노트와 같아진다.
   오늘의 질문에 대답했는지도 "대답한 날짜" 하나(yyyy-MM-dd, 안 했으면 빈 값)로 알려서 위젯 문구가 바뀌게 한다(2026-12-01).
   사파리·홈 화면 앱(웹)에는 앱이 만든 통로(window.webkit.messageHandlers.didakoWidget)가 없어서 아무 일도 하지 않는다.
   보내는 것은 색 테마 이름, 화면 모드 이름, 대답한 날짜뿐이다. 대답 글·기록·메모·이름·로그인 정보는 보내지 않는다(AGENTS.md 데이터와 비밀값). */
(function () {
  var h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.didakoWidget;
  if (!h) return;
  var ACCENTS = ['green', 'amber', 'blue', 'rose', 'ink', 'paper'], MODES = ['auto', 'light', 'dark'], last = '';
  // 노트가 이 기기에 적어 둔 화면 설정(didako-note-display)을 읽어서, 바뀌었을 때만 보낸다
  function sync() {
    try {
      var d = JSON.parse(localStorage.getItem('didako-note-display') || '{}');
      var accent = ACCENTS.indexOf(d.accent) >= 0 ? d.accent : 'paper', mode = MODES.indexOf(d.mode) >= 0 ? d.mode : 'auto';
      var answeredOn = '';
      try { answeredOn = typeof window.DidakoWidgetState === 'function' ? String(window.DidakoWidgetState() || '') : ''; } catch (e) { answeredOn = ''; }   // 노트가 아직 준비되지 않았으면 빈 값
      if (!/^(\d{4}-\d{2}-\d{2})?$/.test(answeredOn)) answeredOn = '';
      var key = accent + '/' + mode + '/' + answeredOn;
      if (key === last) return;
      last = key;
      h.postMessage({ accent: accent, mode: mode, answeredOn: answeredOn });
    } catch (e) { /* 보내지 못해도 노트는 그대로 쓴다 */ }
  }
  window.DidakoWidget = { sync: sync };
  // 앱을 다시 열거나 닫을 때도 한 번 보낸다(다른 기기에서 받은 대답이 들어왔을 수 있다). 바뀐 것이 없으면 아무것도 보내지 않는다
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('pagehide', sync);
  sync();
})();
