// 디다코 공동체 서버(Supabase)의 답을 지금 화면(데모)이 쓰는 자료 모양으로 바꾸는 얇은 층(코이데 koinonia-api.js 방식).
// 화면(DOM)은 건드리지 않는다. 서버 함수는 supabase/002_didako_community.sql·003_didako_community_care.sql·004_didako_community_book.sql·005_didako_base_book.sql·032_didako_base_book_print.sql·034_didako_base_guides.sql에 있다.
// 서버에서 온 글(공동체 이름, 사람 이름, 모임장이 쓴 교재)은 남이 쓴 글이다. 여기서는 모양만 지키고(문자열·숫자), 화면에 넣을 때 esc()를 거친다.
window.DidakoCm = (() => {
  const str = v => (v == null ? '' : String(v));
  const num = (v, d) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
  const list = v => (Array.isArray(v) ? v : []);
  const rpc = (name, args) => window.DidakoSb.rpc(name, args);
  // 서버의 공동체 한 줄(mine의 list 한 칸) + 자세히(info, 있을 때만) + 기기에 있던 옛 모양(old) → 화면의 공동체 모양
  // blocks: 내가 이 공동체에서 차단한 지체 번호들(서버 040). null이면 기기에 있던 것(old)을 그대로 둔다
  function toGroup(row, info, old, blocks) {
    const r = row || {}, o = old || {}, i = info || null;
    const role = str(i ? i.role : r.role) === '모임장' ? 'leader' : 'member';
    // 사람과 신청: 자세히가 있으면 그것으로, 없으면 옛 것. members는 모임장을 뺀 이름, mids는 같은 순서의 사람 번호
    let members = list(o.members).map(str), mids = list(o.mids).map(str), pending = list(o.pending).map(p => ({ name: str(p && p.name), id: str(p && p.id) }));
    if (i) {
      const rest = list(i.members).filter(m => m && str(m.role) !== '모임장');
      members = rest.map(m => str(m.name)); mids = rest.map(m => str(m.id));
      pending = list(i.asks).map(p => ({ name: str(p && p.name), id: str(p && p.id) }));
    }
    const leaderRow = i ? list(i.members).find(m => m && str(m.role) === '모임장') : null;
    let invite = o.invite || null;
    if (i) invite = i.token ? { code: str(i.token), made: (Date.parse(str(i.expires)) || Date.now() + 7 * 86400000) - 7 * 86400000 } : null;
    const state = str(i ? i.state : r.state) || '열림';
    const g = {
      id: str(r.id || (i && i.id)), name: str(i ? i.name : r.name), role,
      me: str(i ? i.me : r.me), leader: str(i ? i.lead : r.lead), leaderId: leaderRow ? str(leaderRow.id) : str(o.leaderId),
      blocks: blocks ? list(blocks).map(str) : list(o.blocks).map(str),
      members, mids, pending, n: Number.isInteger(r.n) ? r.n : null,
      book: str(i ? i.book : r.book) || str(o.book), no: num(i ? i.no : r.no, num(o.no, 1)),
      ends: str(i ? i.endsOn : r.endsOn), church: '', invite,
      wait: str(r.status) === '요청', state, eraseOn: str(i ? i.eraseOn : r.eraseOn),
      canWrite: i ? i.canWrite === true : (typeof o.canWrite === 'boolean' && state === str(o.state) ? o.canWrite : state === '열림')
    };
    return g;
  }
  // ── 모임장이 쓴 교재 ──
  // 서버의 교재 한 줄(data: 교재 한 권 전체 + 과별 질문 자료 guides)을 화면의 교재 모양으로 바꾼다.
  // 화면 속성(id="q-…", data-… )에 들어가는 번호는 안전한 글자만 남기고, 모르는 칸은 버린다. 글은 화면에 넣을 때 esc()를 거친다
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const safeId = (v, d) => (/^[A-Za-z0-9_-]{1,64}$/.test(str(v)) ? str(v) : d);
  const strs = v => list(v).map(str).slice(0, 20);
  let idSerial = 0;
  const freshId = () => 'q' + Date.now().toString(36) + (++idSerial);
  function toQuestion(q) {
    const o = { id: safeId(q.id, freshId()), t: str(q.t), vs: strs(q.vs) };
    if (q.kind === 'read') { o.kind = 'read'; o.h = str(q.h); } else { o.sub = str(q.sub); o.lead = str(q.lead); }
    // 읽을 글의 앱 파일 그림 칸(D-73·D-76): 그대로 들고 온다. 그릴 때(readImages) 파일 이름·크기 규칙으로 다시 거른다
    if (o.kind === 'read' && Array.isArray(q.imgs)) o.imgs = q.imgs.filter(isObj).slice(0, 6);
    return o;
  }
  function toGuide(g) {
    return {
      guide: str(g.guide),
      stages: list(g.stages).filter(isObj).slice(0, 30).map(st => ({ name: str(st.name), qs: list(st.qs).filter(isObj).slice(0, 100).map(toQuestion) })),
      triple: list(g.triple).filter(isObj).slice(0, 6).map(t => ({ id: safeId(t.id, freshId()), who: str(t.who), t: str(t.t) }))
    };
  }
  // 반환: { b: 교재, guides: { 과 번호: 질문 자료 } }
  function toOwnBook(row) {
    const r = row || {}, d = isObj(r.data) ? r.data : {}, id = str(r.id), cv = isObj(d.cover) ? d.cover : {};
    const motif = /^[a-z0-9-]{1,32}$/.test(str(cv.motif)) ? str(cv.motif) : 'cord', color = /^[a-z0-9-]{1,32}$/.test(str(cv.color)) ? str(cv.color) : 'paper';
    const b = {
      id, title: str(d.title), kind: str(d.kind) || '자유 모임', period: str(d.period), coverName: str(d.coverName), range: str(d.range),
      level: ['1', '2', '3', '4', '5', 'easy', 'normal', 'hard'].includes(str(d.level)) ? str(d.level) : '', levelNote: str(d.levelNote).slice(0, 30),
      start: str(d.start), end: str(d.end), source: str(d.source), closed: d.closed === true, edited: d.edited === true,
      cover: { motif, color }, updatedAt: str(r.updatedAt),
      lessons: list(d.lessons).filter(isObj).slice(0, 300).map(L => ({
        no: num(L.no, 0), name: str(L.name), ref: str(L.ref), date: str(L.date), iso: str(L.iso), intro: str(L.intro), body: str(L.body), wrap: str(L.wrap),
        useText: L.useText === true, text: str(L.text), fs: ['s', 'm', 'l'].includes(L.fs) ? L.fs : 'm', state: str(L.state) || 'upcoming'
      })).filter(L => L.no >= 1 && L.no <= 999)
    };
    const guides = {}, gm = isObj(d.guides) ? d.guides : {};
    b.lessons.forEach(L => { if (isObj(gm[L.no])) guides[L.no] = toGuide(gm[L.no]); });
    return { b, guides };
  }
  // 서버의 교재 목록 → { books: [화면 교재…](새 교재가 앞), guides: { '교재id:과번호': 질문 자료 } }
  function toOwn(rows) {
    const out = { books: [], guides: {} };
    list(rows).filter(isObj).forEach(row => {
      if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(str(row.id))) return;
      const { b, guides } = toOwnBook(row);
      out.books.unshift(b);
      Object.keys(guides).forEach(no => { out.guides[b.id + ':' + no] = guides[no]; });
    });
    return out;
  }
  // 서버의 디다코 교재 목록(앱 관리자가 쓴 교재 + 숨김 표시) → { books: [화면 교재…](새 교재가 앞), guides: { '교재id:과번호': 질문 자료 }, hidden: [숨긴 교재 id…] }.
  // data가 있는 줄은 모임장 교재와 같은 방법으로 바꾸고 디다코 교재 표시(group, baseOwn)를 붙인다. data 없이 숨김만 있는 줄(앱에 들어 있는 교재)은 hidden에만 들어간다
  function toBase(rows) {
    const out = toOwn(list(rows).filter(row => isObj(row) && isObj(row.data)));
    out.books.forEach(b => { b.group = 'didako'; b.baseOwn = true; });
    out.hidden = list(rows).filter(row => isObj(row) && row.hidden === true && /^[a-z0-9][a-z0-9-]{0,63}$/.test(str(row.id))).map(row => str(row.id));
    out.removed = list(rows).filter(row => isObj(row) && row.removed === true && /^[a-z0-9][a-z0-9-]{0,63}$/.test(str(row.id))).map(row => str(row.id));
    // 숨김이 아닌 줄이 있는 교재(앱 관리자가 공개했거나 고친 교재). 앱 파일에서 "처음엔 숨김"인 교재는 이 줄이 있어야 보인다
    out.shown = list(rows).filter(row => isObj(row) && row.hidden === false && row.removed !== true && /^[a-z0-9][a-z0-9-]{0,63}$/.test(str(row.id))).map(row => str(row.id));
    return out;
  }
  // 기본 교재 본문(질문 자료, supabase/034): 서버의 { guides: { 과 번호: 질문 자료 }, updatedAt }를 { '교재id:과번호': 질문 자료 }로 바꾼다.
  // 과 번호가 1~999 숫자가 아니거나 모양이 틀린 칸은 버린다. 글은 화면에 넣을 때 esc()를 거친다
  function toBaseGuides(res, bookId) {
    const out = {}, gm = isObj(res) && isObj(res.guides) ? res.guides : {};
    Object.keys(gm).forEach(no => { if (/^[1-9][0-9]{0,2}$/.test(no) && isObj(gm[no])) out[bookId + ':' + Number(no)] = toGuide(gm[no]); });
    return out;
  }
  return {
    toGroup, toOwn, toOwnBook, toBase, toBaseGuides,
    mine: () => rpc('didako_cm_mine', {}),
    info: id => rpc('didako_cm_info', { p_id: str(id) }),
    create: ({ name, me, months, book, no }) => rpc('didako_cm_create', { p_name: str(name), p_person: str(me), p_months: months ? num(months, null) : null, p_book: str(book), p_no: num(no, 1) }),
    peek: token => rpc('didako_cm_peek', { p_token: str(token) }),
    join: (token, me) => rpc('didako_cm_join', { p_token: str(token), p_person: str(me) }),
    decide: (id, memberId, ok) => rpc('didako_cm_decide', { p_id: str(id), p_member: str(memberId), p_ok: ok === true }),
    remove: (id, memberId) => rpc('didako_cm_remove', { p_id: str(id), p_member: str(memberId) }),
    renew: id => rpc('didako_cm_renew', { p_id: str(id) }),
    now: (id, book, no) => rpc('didako_cm_now', { p_id: str(id), p_book: str(book), p_no: num(no, 1) }),
    leave: id => rpc('didako_cm_leave', { p_id: str(id) }),
    handoff: (id, memberId) => rpc('didako_cm_handoff', { p_id: str(id), p_member: str(memberId) }),
    end: id => rpc('didako_cm_end', { p_id: str(id) }),
    rename: (id, name) => rpc('didako_cm_rename', { p_id: str(id), p_name: str(name) }),
    books: id => rpc('didako_cm_books', { p_id: str(id) }),
    bookSave: (id, bookId, data) => rpc('didako_cm_book_save', { p_id: str(id), p_book: str(bookId), p_data: data }),
    bookDel: (id, bookId) => rpc('didako_cm_book_del', { p_id: str(id), p_book: str(bookId) }),
    baseMe: () => rpc('didako_base_me', {}),
    baseList: () => rpc('didako_base_list', {}),
    baseSave: (bookId, data) => rpc('didako_base_save', { p_book: str(bookId), p_data: data }),
    baseHide: (bookId, on) => rpc('didako_base_hide', { p_book: str(bookId), p_on: on === true }),
    baseDelete: bookId => rpc('didako_base_delete', { p_book: str(bookId) }),
    baseRevert: bookId => rpc('didako_base_revert', { p_book: str(bookId) }),
    // 기본 교재 본문(질문 자료): 받기는 열람 자격이 있는 사람, 올리기와 점검은 앱 관리자만(서버가 검사한다)
    baseGuides: bookId => rpc('didako_base_guides', { p_book: str(bookId) }),
    baseGuidesSeed: (bookId, guides) => rpc('didako_base_guides_seed', { p_book: str(bookId), p_guides: guides }),
    baseGuidesStatus: () => rpc('didako_base_guides_status', {}),
    basePrintList: () => rpc('didako_base_print_list', {}),
    basePrintSave: (bookId, info) => rpc('didako_base_print_save', { p_book: str(bookId), p_info: info }),
    report: (id, reason, note) => rpc('didako_cm_report', { p_id: str(id), p_reason: str(reason), p_note: str(note) }),
    // 지체 차단·신고(supabase/040). blocks는 서버에 040이 아직 없으면 null(차단 없음으로 본다)
    block: (id, memberId) => rpc('didako_cm_block', { p_id: str(id), p_member: str(memberId) }),
    unblock: (id, memberId) => rpc('didako_cm_unblock', { p_id: str(id), p_member: str(memberId) }),
    blocks: id => rpc('didako_cm_blocks', { p_id: str(id) }).then(r => (Array.isArray(r) ? r.map(str) : []), () => null),
    reportMember: (id, memberId, reason, note) => rpc('didako_cm_report_member', { p_id: str(id), p_member: str(memberId), p_reason: str(reason), p_note: str(note) })
  };
})();
