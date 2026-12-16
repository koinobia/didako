// 제본용 PDF(2026-11-26): 교재 한 권을 B5 책 한 권의 본문과 표지(표1~표4, 책등)로 엮는다.
// 이 파일은 글을 얹을 HTML과 CSS만 만든다. 화면(DOM)은 건드리지 않는다. 앱 관리자 화면(#bind-교재)이 부르고,
// 쪽 나누기와 인쇄는 book-print.html이 한다(vendor/paged.polyfill.min.js, 쪽 나누기 도구). 본문은 시범 PDF와 같은 모양이다.
window.DidakoBookPrint = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const cssStr = s => String(s == null ? '' : s).replace(/[\\"\n\r]/g, ' ');
  const COLORS = { green: '#2B6A62', amber: '#A9561B', blue: '#2F5D95', rose: '#A8435C', ink: '#33332F', paper: '#6B4A2E',
    butter: '#9F6B0C', sky: '#1F4C8E', lavender: '#6A3E91', sage: '#2A6A3F' };   // 뒤 네 색은 디다코 기본 교재 전용(2026-11-30). 표지 바탕은 BASIC_BG로 정한다
  const BASIC_BG = { butter: '#F6E7BE', sky: '#C8DAEE', lavender: '#E2D6EE', sage: '#CEE2D0' };
  const PAGE = { w: 176, h: 250, bleed: 3 };   // B5
  // 제작 과정 부록 쪽(2026-12-03, 사용자): AI로 만든 교재의 투명성을 위해 책 맨 끝에 1쪽으로 싣는다.
  // 앱 제본 기능으로 만들 때는 컬러, 책(크라운판)으로 낼 때는 흑백으로 넣는다. 제본 화면의 [제작 과정 쪽]에서 컬러·흑백·넣지 않기를 고른다(opts.aip: 'color'|'bw'|'none').
  // 고르지 않았을 때 처음 값은 모든 교재가 컬러다(2026-12-03 사용자: 앱 쪽에도 넣어 줘). 안 넣으려면 제본 화면에서 [넣지 않기]를 고른다.
  // 부록은 늘 책의 마지막 쪽이다. 4의 배수로 맞추려고 더하는 메모 쪽은 부록 앞에 들어간다.
  const aipDefault = () => 'color';
  const AI_PAGE_SVG = { color: `<svg class="aip-fig" viewBox="-1 -1 146 120.7" xmlns="http://www.w3.org/2000/svg"><defs><marker id="ai" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#2E261C"/></marker><marker id="aa" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#A9561B"/></marker><marker id="ag" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#2B6A62"/></marker></defs><path d="M7 5V114.2" stroke="#D8C9B6" stroke-width=".6"/><rect x="14" y="0" width="130" height="9" rx="2" fill="#A9561B" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="4.5" r="3" fill="#2E261C"/><text class="sans" x="7" y="5.55" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >1</text><text x="17.5" y="5.5" font-size="3.1" fill="#fff" font-weight="700" text-anchor="start" >기획</text><text class="sans" x="26.5" y="5.4" font-size="2.2" fill="#fff" font-weight="500" text-anchor="start" >이준유</text><text x="120" y="5.45" font-size="2.5" fill="#fff" font-weight="400" text-anchor="end" >주제, 신학적 방향, 과 구성, 질문의 틀</text><text class="sans" x="141" y="6.3" font-size="2.3" fill="#fff" font-weight="600" text-anchor="end" >사람</text><rect x="14" y="12" width="130" height="9" rx="2" fill="#2E261C" stroke="#2E261C" stroke-width=".35"/><circle cx="7" cy="16.5" r="3" fill="#A9561B"/><text class="sans" x="7" y="17.55" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >2</text><text x="17.5" y="17.5" font-size="3.1" fill="#fff" font-weight="700" text-anchor="start" >계획과 분배</text><text class="sans" x="38.5" y="17.4" font-size="2.2" fill="#E9C9A8" font-weight="500" text-anchor="start" >Claude Opus</text><text x="114" y="17.45" font-size="2.5" fill="#d8cdbd" font-weight="400" text-anchor="end" >일을 나누어 각 AI에게 맡김</text><text class="sans" x="141" y="17.9" font-size="2.0" fill="#E9C9A8" font-weight="600" text-anchor="end" >Orchestrator</text><rect x="14" y="24.5" width="130" height="60" rx="3" fill="#FFFAF4" stroke="#A9561B" stroke-width=".35" stroke-dasharray="1.6 1.1"/><text class="sans" x="18" y="29.1" font-size="2.4" fill="#A9561B" font-weight="600" text-anchor="start" >Loop Engineering</text><text x="41" y="29.1" font-size="2.4" fill="#A9561B" font-weight="500" text-anchor="start" >기준에 이를 때까지 되풀이</text><rect x="18" y="32.0" width="104" height="8.4" rx="2" fill="#fff" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="36.2" r="3" fill="#A9561B"/><text class="sans" x="7" y="37.25" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >3</text><text x="21.5" y="37.2" font-size="3.1" fill="#2E261C" font-weight="700" text-anchor="start" >출처 수집</text><text class="sans" x="39.5" y="37.1" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >Claude Sonnet 1</text><text x="119" y="37.150000000000006" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >공신력 있는 공개 문헌과 사이트에서</text><path d="M70 40.5V41.8" stroke="#A9561B" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="41.9" width="104" height="8.4" rx="2" fill="#fff" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="46.1" r="3" fill="#A9561B"/><text class="sans" x="7" y="47.15" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >4</text><text x="21.5" y="47.1" font-size="3.1" fill="#2E261C" font-weight="700" text-anchor="start" >원고 작성</text><text class="sans" x="39.5" y="47.0" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >Claude Sonnet 2</text><text x="119" y="47.050000000000004" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >해설과 질문의 초안</text><path d="M70 50.4V51.7" stroke="#A9561B" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="51.8" width="104" height="8.4" rx="2" fill="#fff" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="56.0" r="3" fill="#A9561B"/><text class="sans" x="7" y="57.05" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >5</text><text x="21.5" y="57.0" font-size="3.1" fill="#2E261C" font-weight="700" text-anchor="start" >원고 검토</text><text class="sans" x="39.5" y="56.9" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >Claude Sonnet 3</text><text x="119" y="56.95" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >사실 관계, 성경 장절, 구성</text><path d="M70 60.3V61.599999999999994" stroke="#A9561B" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="61.699999999999996" width="104" height="8.4" rx="2" fill="#fff" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="65.89999999999999" r="3" fill="#A9561B"/><text class="sans" x="7" y="66.94999999999999" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >6</text><text x="21.5" y="66.89999999999999" font-size="3.1" fill="#2E261C" font-weight="700" text-anchor="start" >교열·교정</text><text class="sans" x="39.5" y="66.8" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >Claude Haiku</text><text x="119" y="66.85" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >맞춤법과 문장</text><path d="M70 70.19999999999999V71.5" stroke="#A9561B" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="71.6" width="104" height="8.4" rx="2" fill="#fff" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="75.8" r="3" fill="#A9561B"/><text class="sans" x="7" y="76.85" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >7</text><text x="21.5" y="76.8" font-size="3.1" fill="#2E261C" font-weight="700" text-anchor="start" >검토</text><text class="sans" x="30.5" y="76.7" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >Claude Opus</text><text x="119" y="76.75" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >계획에 비춰 보고 미흡하면 되돌림</text><path d="M122.2 75.8H131.5V36.2H122.2" fill="none" stroke="#A9561B" stroke-width=".5" marker-end="url(#aa)"/><g transform="translate(138.6 56.3) rotate(90)"><text x="0" y="0" font-size="2.3" fill="#A9561B" font-weight="600" text-anchor="middle" >못 미치면 처음으로</text></g><rect x="14" y="87.3" width="130" height="8.4" rx="2" fill="#E8F1EF" stroke="#2B6A62" stroke-width=".35"/><circle cx="7" cy="91.5" r="3" fill="#2B6A62"/><text class="sans" x="7" y="92.55" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >8</text><text x="17.5" y="92.5" font-size="3.1" fill="#2B6A62" font-weight="700" text-anchor="start" >삽화·디자인</text><text class="sans" x="38.5" y="92.4" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >Codex-Sol</text><text x="141" y="92.45" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >그림과 표지를 따로 만들어 각 과에 배치</text><rect x="14" y="97.2" width="130" height="8.4" rx="2" fill="#F6F2EC" stroke="#D8C9B6" stroke-width=".35"/><circle cx="7" cy="101.4" r="3" fill="#6e6355"/><text class="sans" x="7" y="102.45" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >9</text><text x="17.5" y="102.4" font-size="3.1" fill="#2E261C" font-weight="700" text-anchor="start" >저장소</text><text class="sans" x="29.5" y="102.30000000000001" font-size="2.2" fill="#6e6355" font-weight="500" text-anchor="start" >GitHub</text><text x="141" y="102.35000000000001" font-size="2.5" fill="#3a3126" font-weight="400" text-anchor="end" >모든 단계의 원고와 고친 기록을 보관</text><path d="M79 105.7V109.0" stroke="#2E261C" stroke-width=".5" marker-end="url(#ai)"/><rect x="14" y="109.2" width="130" height="9" rx="2" fill="#A9561B" stroke="#A9561B" stroke-width=".35"/><circle cx="7" cy="113.7" r="3" fill="#2E261C"/><text class="sans" x="7" y="114.75" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >10</text><text x="17.5" y="114.7" font-size="3.1" fill="#fff" font-weight="700" text-anchor="start" >편집·수정</text><text class="sans" x="35.5" y="114.60000000000001" font-size="2.2" fill="#fff" font-weight="500" text-anchor="start" >이준유</text><text x="120" y="114.65" font-size="2.5" fill="#fff" font-weight="400" text-anchor="end" >전체 원고를 읽고 고쳐서 확정</text><text class="sans" x="141" y="115.5" font-size="2.3" fill="#fff" font-weight="600" text-anchor="end" >사람</text></svg>`,
    bw: `<svg class="aip-fig" viewBox="-1 -1 146 120.7" xmlns="http://www.w3.org/2000/svg"><defs><marker id="ai" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#111"/></marker><marker id="aa" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#111"/></marker><marker id="ag" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="3.2" markerHeight="3.2" orient="auto"><path d="M0 0L6 3L0 6z" fill="#333"/></marker></defs><path d="M7 5V114.2" stroke="#999" stroke-width=".6"/><rect x="14" y="0" width="130" height="9" rx="2" fill="#111" stroke="#111" stroke-width=".35"/><circle cx="7" cy="4.5" r="3" fill="#111"/><text class="sans" x="7" y="5.55" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >1</text><text x="17.5" y="5.5" font-size="3.1" fill="#fff" font-weight="700" text-anchor="start" >기획</text><text class="sans" x="26.5" y="5.4" font-size="2.2" fill="#fff" font-weight="500" text-anchor="start" >이준유</text><text x="120" y="5.45" font-size="2.5" fill="#fff" font-weight="400" text-anchor="end" >주제, 신학적 방향, 과 구성, 질문의 틀</text><text class="sans" x="141" y="6.3" font-size="2.3" fill="#fff" font-weight="600" text-anchor="end" >사람</text><rect x="14" y="12" width="130" height="9" rx="2" fill="#e2e2e2" stroke="#111" stroke-width=".35"/><circle cx="7" cy="16.5" r="3" fill="#111"/><text class="sans" x="7" y="17.55" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >2</text><text x="17.5" y="17.5" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >계획과 분배</text><text class="sans" x="38.5" y="17.4" font-size="2.2" fill="#444" font-weight="500" text-anchor="start" >Claude Opus</text><text x="114" y="17.45" font-size="2.5" fill="#222" font-weight="400" text-anchor="end" >일을 나누어 각 AI에게 맡김</text><text class="sans" x="141" y="17.9" font-size="2.0" fill="#444" font-weight="600" text-anchor="end" >Orchestrator</text><rect x="14" y="24.5" width="130" height="60" rx="3" fill="#fafafa" stroke="#111" stroke-width=".35" stroke-dasharray="1.6 1.1"/><text class="sans" x="18" y="29.1" font-size="2.4" fill="#111" font-weight="600" text-anchor="start" >Loop Engineering</text><text x="41" y="29.1" font-size="2.4" fill="#111" font-weight="500" text-anchor="start" >기준에 이를 때까지 되풀이</text><rect x="18" y="32.0" width="104" height="8.4" rx="2" fill="#fff" stroke="#111" stroke-width=".35"/><circle cx="7" cy="36.2" r="3" fill="#111"/><text class="sans" x="7" y="37.25" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >3</text><text x="21.5" y="37.2" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >출처 수집</text><text class="sans" x="39.5" y="37.1" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >Claude Sonnet 1</text><text x="119" y="37.150000000000006" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >공신력 있는 공개 문헌과 사이트에서</text><path d="M70 40.5V41.8" stroke="#111" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="41.9" width="104" height="8.4" rx="2" fill="#fff" stroke="#111" stroke-width=".35"/><circle cx="7" cy="46.1" r="3" fill="#111"/><text class="sans" x="7" y="47.15" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >4</text><text x="21.5" y="47.1" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >원고 작성</text><text class="sans" x="39.5" y="47.0" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >Claude Sonnet 2</text><text x="119" y="47.050000000000004" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >해설과 질문의 초안</text><path d="M70 50.4V51.7" stroke="#111" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="51.8" width="104" height="8.4" rx="2" fill="#fff" stroke="#111" stroke-width=".35"/><circle cx="7" cy="56.0" r="3" fill="#111"/><text class="sans" x="7" y="57.05" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >5</text><text x="21.5" y="57.0" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >원고 검토</text><text class="sans" x="39.5" y="56.9" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >Claude Sonnet 3</text><text x="119" y="56.95" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >사실 관계, 성경 장절, 구성</text><path d="M70 60.3V61.599999999999994" stroke="#111" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="61.699999999999996" width="104" height="8.4" rx="2" fill="#fff" stroke="#111" stroke-width=".35"/><circle cx="7" cy="65.89999999999999" r="3" fill="#111"/><text class="sans" x="7" y="66.94999999999999" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >6</text><text x="21.5" y="66.89999999999999" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >교열·교정</text><text class="sans" x="39.5" y="66.8" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >Claude Haiku</text><text x="119" y="66.85" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >맞춤법과 문장</text><path d="M70 70.19999999999999V71.5" stroke="#111" stroke-width=".5" marker-end="url(#aa)"/><rect x="18" y="71.6" width="104" height="8.4" rx="2" fill="#fff" stroke="#111" stroke-width=".35"/><circle cx="7" cy="75.8" r="3" fill="#111"/><text class="sans" x="7" y="76.85" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >7</text><text x="21.5" y="76.8" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >검토</text><text class="sans" x="30.5" y="76.7" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >Claude Opus</text><text x="119" y="76.75" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >계획에 비춰 보고 미흡하면 되돌림</text><path d="M122.2 75.8H131.5V36.2H122.2" fill="none" stroke="#111" stroke-width=".5" marker-end="url(#aa)"/><g transform="translate(138.6 56.3) rotate(90)"><text x="0" y="0" font-size="2.3" fill="#111" font-weight="600" text-anchor="middle" >못 미치면 처음으로</text></g><rect x="14" y="87.3" width="130" height="8.4" rx="2" fill="#ececec" stroke="#333" stroke-width=".35"/><circle cx="7" cy="91.5" r="3" fill="#333"/><text class="sans" x="7" y="92.55" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >8</text><text x="17.5" y="92.5" font-size="3.1" fill="#333" font-weight="700" text-anchor="start" >삽화·디자인</text><text class="sans" x="38.5" y="92.4" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >Codex-Sol</text><text x="141" y="92.45" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >그림과 표지를 따로 만들어 각 과에 배치</text><rect x="14" y="97.2" width="130" height="8.4" rx="2" fill="#f4f4f4" stroke="#999" stroke-width=".35"/><circle cx="7" cy="101.4" r="3" fill="#555"/><text class="sans" x="7" y="102.45" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >9</text><text x="17.5" y="102.4" font-size="3.1" fill="#111" font-weight="700" text-anchor="start" >저장소</text><text class="sans" x="29.5" y="102.30000000000001" font-size="2.2" fill="#555" font-weight="500" text-anchor="start" >GitHub</text><text x="141" y="102.35000000000001" font-size="2.5" fill="#333" font-weight="400" text-anchor="end" >모든 단계의 원고와 고친 기록을 보관</text><path d="M79 105.7V109.0" stroke="#111" stroke-width=".5" marker-end="url(#ai)"/><rect x="14" y="109.2" width="130" height="9" rx="2" fill="#111" stroke="#111" stroke-width=".35"/><circle cx="7" cy="113.7" r="3" fill="#111"/><text class="sans" x="7" y="114.75" font-size="2.9" fill="#fff" font-weight="700" text-anchor="middle" >10</text><text x="17.5" y="114.7" font-size="3.1" fill="#fff" font-weight="700" text-anchor="start" >편집·수정</text><text class="sans" x="35.5" y="114.60000000000001" font-size="2.2" fill="#fff" font-weight="500" text-anchor="start" >이준유</text><text x="120" y="114.65" font-size="2.5" fill="#fff" font-weight="400" text-anchor="end" >전체 원고를 읽고 고쳐서 확정</text><text class="sans" x="141" y="115.5" font-size="2.3" fill="#fff" font-weight="600" text-anchor="end" >사람</text></svg>` };
  const aiPageHtml = mode => `<section class="aip ${mode}"><p class="kick">부록  제작 과정</p><h1>디다코 교재는 이렇게 만들었습니다</h1>
      <p class="intro">디다코 교재는 생성형 인공지능 Claude(Anthropic)와 Codex(OpenAI)와 함께 만듭니다. 누구나 따라 해 볼 수 있도록, 어떤 도구가 어느 단계에 어떻게 쓰였고 사람이 어느 부분에서 확인했는지 밝히고자 합니다.</p>
      <div class="tech"><div><b>Orchestrator Agent</b><span>지휘 역할의 AI가 일을 나누어 여러 AI에게 맡기고, 돌아온 결과를 모아 살핍니다.</span></div><div><b>Loop Engineering</b><span>쓰고 검토하고 고치는 일을 기준에 이를 때까지 되풀이합니다.</span></div><div><b>Human-in-the-Loop</b><span>처음 기획과 마지막 확인은 반드시 사람이 맡습니다.</span></div></div>
      ${AI_PAGE_SVG[mode]}
      <p class="note">AI는 틀릴 수 있습니다. 그래서 출처와 성경 장절은 검토 단계에서 다시 맞춰 보고, 마지막에는 사람이 읽고 고칩니다. 그래도 잘못이 보이면 알려 주세요. 사용한 모델은 2026년 12월을 기준으로 적었습니다.</p>
      <p class="close">인공지능의 도움으로 하나님 나라가 더 넓게 확장되기를 소망합니다.</p></section>`;
  const AI_PAGE_CSS = `
.aip { page: front; break-before: page; break-inside: avoid; --a-ink: #111; --a-sub: #444; --a-acc: #111; color: var(--a-ink); }
.aip.color { --a-ink: #2E261C; --a-sub: #6e6355; --a-acc: #A9561B; }
.aip .kick { font: 600 7.5pt/1 'IBM Plex Sans KR'; letter-spacing: .14em; color: var(--a-acc); }
.aip h1 { font: 700 17pt/1.3 'Gowun Batang'; margin: 2.6mm 0 0; word-break: keep-all; }
.aip .intro { font: 400 9pt/1.8 'Gowun Batang'; margin-top: 3.6mm; word-break: keep-all; }
.aip .tech { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; margin-top: 4mm; }
.aip .tech div { border-top: .5mm solid var(--a-acc); padding-top: 1.8mm; }
.aip .tech b { display: block; font: 600 8.2pt/1.3 'IBM Plex Sans KR'; }
.aip .tech span { display: block; font: 400 7.7pt/1.6 'Gowun Batang'; margin-top: 1mm; color: var(--a-sub); word-break: keep-all; }
.aip .aip-fig { display: block; width: 100%; height: auto; margin-top: 4mm; }
.aip .aip-fig text { font-family: 'Gowun Batang', serif; } .aip .aip-fig .sans { font-family: 'IBM Plex Sans KR', sans-serif; }
.aip .note { font: 400 7.8pt/1.7 'Gowun Batang'; color: var(--a-sub); margin-top: 3mm; word-break: keep-all; }
.aip .close { text-align: center; font: 700 9.8pt/1.7 'Gowun Batang'; margin-top: 4mm; word-break: keep-all; color: var(--a-acc); }`;
  // 책 정보의 처음 값. 서버에 맡긴 값(info)이 있으면 그것이 우선이다
  // 지은이 소개(표2)와 만든 과정(표3)은 모든 교재에 같은 글로 시작하고, 책 정보 화면에서 교재마다 고친다(2026-11-28, 사용자)
  // 지은이 표기는 판권과 앞표지·책등이 같은 글을 쓴다. 출판 플랫폼 검수에서 '앞표지나 책등에 저자명 누락'으로 반려돼(2026-12-07, 사용자) 앞표지에도 넣는다
  const AUTHOR_DEFAULT = '이준유 with Claude.ai', OLD_AUTHOR = '이준유 + Claude.ai';
  const BIO_DEFAULT = '이준유\n교육데이터과학전공 석사학위를 마친 뒤 학습과학전공 박사과정 중에 있습니다. 에듀테크 기업에서 학습 경험을 설계하고 교육 데이터를 분석하는 일을 하고 있습니다. 이 책에서는 학습과학의 관점에서 흐름을 짜고, 소그룹이 함께 묻고 답할 수 있도록 교재를 설계했습니다. 서울 동작구에 소재한 대한예수교장로회(합동) 소속 교회에 속해 있으며, 서로를 위해 기도할 수 있도록 돕는 앱인 \'코이데\'와, 성경을 함께 묻고 나눌 수 있도록 돕는 앱인 \'디다코\'를 만들고 있습니다.\nClaude.ai\nAnthropic이 만든 인공지능으로, 이준유와 함께 이 책의 원고를 썼습니다.';
  // 만든 과정은 한 줄이 한 단계다. '제목 | 설명'으로 쓰고, 줄 앞에 +를 붙이면 앞 단계와 나란히 서며, ※로 시작하면 아래 덧붙임 글이다
  const PROCESS_DEFAULT = '기획 | 이준유가 교재의 주제와 신학적 방향, 과 구성, 질문의 틀을 설계합니다.\n원고 | 공신력 있는 학술서와 연구 논문, 신학 도서를 바탕으로 자료를 모으고, Claude.ai 에이전트가 과별 원고를 나누어 맡아 본문 해설과 질문을 초안으로 작성합니다.\n+그림 | 원고의 장면과 개념에 맞춘 삽화와 지도를 별도 작업으로 제작해 각 과에 배치합니다.\n검토 | 작성과 분리된 에이전트가 원고의 사실 관계, 성경 장절 참조, 구성의 일관성을 2~3회 되풀이해 교차 검토합니다.\n수정 및 게재 | 이준유가 전체 원고를 읽고 교정한 뒤 디다코 교재로 확정합니다.';
  // 처음 초안 글 그대로 저장된 것은 고치지 않은 것으로 보고 새 글로 바꿔 보인다(2026-11-29)
  const OLD_BIO = '이준유\n학습과학을 전공하는 박사과정에 있으며, 서울 동작구에 있는 대한예수교장로회(합동) 소속 교회에 속해 있습니다. 교회 소그룹이 성경을 함께 묻고 나눌 수 있도록 돕는 앱 디다코를 만들고 있습니다.\nClaude.ai\nAnthropic이 만든 인공지능입니다. 이 책의 원고를 이준유와 함께 썼습니다.', OLD_PROCESS = '기획 | 이준유가 교재의 주제, 방향, 질문의 틀을 정합니다.\n원고 | Claude.ai 에이전트가 과마다 나눠 초안을 씁니다.\n+그림 | 원고에 맞는 그림을 따로 만들어 붙입니다.\n검토 | 다른 에이전트가 원고와 구성을 따로 살핍니다.\n고치기 | 이준유가 읽고 고칩니다.\n앱에 싣기 | 디다코에 올려 앱 화면에서 확인합니다.\n감수 | 교역자 감수를 받습니다. (아직 받기 전입니다)\n※ 성경 본문은 싣지 않고 장절만 적었습니다. 각자 성경을 펴서 읽어 주세요.';
  const OLD_BIO2 = '이준유\n교육데이터과학전공 석사학위를 마친 뒤 학습과학전공 박사과정 중에 있습니다. 현재 에듀테크 기업에서 근무 중이며, 서울 동작구에 소재한 대한예수교장로회(합동) 소속 교회에 속해 있습니다. 서로를 위해 기도할 수 있도록 돕는 앱인 \'코이데\'와, 성경을 함께 묻고 나눌 수 있도록 돕는 앱인 \'디다코\'를 만들고 있습니다.\nClaude.ai\nAnthropic이 만든 인공지능으로, 이준유와 함께 이 책의 원고를 썼습니다.';
  const OLD_PROCESS2 = '기획 | 이준유가 교재의 주제와 신학적 방향, 과 구성, 질문의 틀을 설계합니다.\n원고 | Claude.ai 에이전트가 과별 원고를 나누어 맡아 본문 해설과 질문을 초안으로 작성합니다.\n+그림 | 원고의 장면과 개념에 맞춘 삽화와 지도를 별도 작업으로 제작해 각 과에 배치합니다.\n검토 | 작성과 분리된 에이전트가 원고의 사실 관계, 성경 장절 참조, 구성의 일관성을 교차 검토합니다.\n고치기 | 이준유가 전체를 읽고 고친 뒤, 앱 화면에서 직접 확인하여 교재로 확정합니다.';
  const INFO_DEFAULT = { publisher: '', madeAt: '', isbn: '', blurb: '', review: false, guide: true, lines: 2, spine: '', author: AUTHOR_DEFAULT, bio: BIO_DEFAULT, process: PROCESS_DEFAULT };
  // 교재마다 처음부터 들어 있는 표4 소개 글. 서버에 맡긴 글이 있으면 그것이 우선이다
  // 2026-12-08: 출판 플랫폼(퍼플)에 낼 뒤표지가 비지 않게 기본 교재 모두에 처음 글을 넣었다. 첫 줄은 크게 보이는 물음, 둘째 줄은 책 소개
  const BLURB = {
    'hebrew-eyes': '성경이 처음 들렸던 세계의 사람들은 하나님과 세상과 사람을 어떻게 보았을까요?\n그 눈을 하나씩 빌려 구약 성경을 다시 읽어 봅니다.',
    'trinity': '아버지와 아들과 성령, 세 분이시면서 한 분이신 하나님을 어떻게 고백할 수 있을까요?\n헤르만 바빙크의 『하나님의 큰 일』을 길잡이 삼아, 성경이 보여 주는 삼위일체 하나님을 함께 읽습니다.',
    'family': '온 가족이 둘러앉아 성경을 펴면 어떤 이야기가 시작될까요?\n창조에서 새 하늘과 새 땅까지, 아이와 어른이 함께 읽고 묻고 기도하는 가정예배의 첫걸음입니다.',
    'jesus-walk': '예수님은 길 위에서 사람들을 만나셨습니다.\n누가복음을 따라 예수님과 함께 걸으며, 그분이 멈추시고 머무신 자리에서 우리 가정의 이야기를 나눕니다.',
    'second-temple': '말라기와 마태복음 사이, 그 시간에는 무슨 일이 있었을까요?\n포로에서 돌아와 성전을 다시 세운 때부터 그 성전이 무너진 70년까지, 신약 성경이 열리는 세계를 따라갑니다.',
    'feasts': '하나님은 왜 한 해의 달력에 절기를 새겨 두셨을까요?\n안식일과 유월절에서 초막절과 희년까지, 레위기 23장의 절기를 따라 그리스도 안에서 이루어진 약속을 읽습니다.',
    'gospel': '복음은 무엇이고, 나와 어떤 상관이 있을까요?\n하나님과 사람, 죄와 십자가, 성령과 교회까지, 처음 성경을 펴는 분도 편하게 따라올 수 있도록 복음의 큰 줄기를 차근차근 짚어 봅니다.',
    'lords-prayer': '예수님이 가르쳐 주신 기도를 한 줄씩 천천히 드려 볼까요?\n익숙해서 빨리 지나쳤던 주기도문의 한 줄 한 줄에 머물며 기도를 다시 배웁니다.',
    'creeds': '교회는 왜 믿음을 짧은 글로 고백해 왔을까요?\n사도신경과 니케아, 콘스탄티노플, 칼케돈, 아타나시우스 신경을 따라 온 교회가 함께 지켜 온 고백을 읽고, 그 고백대로 사는 길을 생각합니다.',
    'church-path-1': '오순절에 태어난 교회는 어떻게 온 세상으로 퍼져 갔을까요?\n박해와 공의회, 교부와 수도사의 시대를 지나 1054년까지, 한 교회로 걸어온 첫 천 년을 따라갑니다.',
    'church-path-2': '동과 서로 갈라선 뒤에도 교회는 서로를 찾았습니다.\n수도원과 대학, 십자군과 공의회, 보통 사람들의 신앙생활까지, 1517년에 이르는 중세 교회의 두 갈래 길을 걷습니다.',
    'church-path-3': '1517년의 질문은 교회를 어떻게 바꾸었을까요?\n루터와 칼뱅, 재세례파와 영국 교회, 트렌트 공의회와 청교도까지, 한 교회가 여러 집이 되어 간 종교개혁의 시대를 읽습니다.',
    'church-path-4': '오늘의 교회들은 서로 무엇이 같고 무엇이 다를까요?\n가톨릭과 정교회에서 장로교, 감리교, 오순절 교회까지, 저마다의 고백과 예배를 그 교회의 말로 들어 봅니다.',
    'church-path-5': '복음은 어떻게 이 땅에 닿았을까요?\n책으로 먼저 닿은 믿음과 한글 성경, 평양의 사경회와 고난의 시대를 지나, 오늘 이웃 앞에 선 한국 교회의 길을 함께 걷습니다.',
    'heresy': '무엇이 바른 믿음이고, 어디서부터 어긋나는 걸까요?\n성경과 하나님, 그리스도와 성령, 구원과 교회의 뼈대를 차례로 세우고, 그 뼈대에서 벗어난 길을 분별하는 눈을 기릅니다.',
    'hebrew-basics': '구약 성경의 첫 장을 히브리어로 읽어 볼까요?\n글자와 모음 점에서 낱말의 뿌리와 동사까지 한 걸음씩 익혀, 창세기 1장을 원문으로 소리 내어 읽습니다.',
    'greek-basics': '요한복음의 첫 장을 헬라어로 읽어 볼까요?\n글자와 숨표에서 관사와 동사까지 한 걸음씩 익혀, 요한복음 1장을 원문으로 읽습니다.'
  };
  const infoOf = (bookId, saved) => {
    const i = Object.assign({}, INFO_DEFAULT, saved || {});
    if (!String(i.blurb || '').trim() && BLURB[bookId]) i.blurb = BLURB[bookId];
    if (i.author === OLD_AUTHOR) i.author = AUTHOR_DEFAULT;
    if (i.bio === OLD_BIO || i.bio === OLD_BIO2) i.bio = BIO_DEFAULT;
    if (i.process === OLD_PROCESS || i.process === OLD_PROCESS2) i.process = PROCESS_DEFAULT;
    i.lines = [0, 2, 3].includes(Number(i.lines)) ? Number(i.lines) : 2;
    return i;
  };
  const splitTitle = t => { const m = String(t || '').split(/:\s+/); return m.length > 1 ? [m[0], m.slice(1).join(': ')] : [String(t || ''), '']; };
  const splitHead = h => { const m = String(h || '').split(/\s·\s/); return m.length > 1 ? [m[0], m.slice(1).join(' · ')] : ['', h || '']; };
  const todayText = d => `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;

  // ── ISBN과 바코드(EAN-13) ──
  const digits = s => String(s || '').replace(/\D/g, '');
  const ean13Ok = d => d.length === 13 && ((10 - d.slice(0, 12).split('').reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0) % 10) % 10) === Number(d[12]);
  // 입력한 ISBN에서 바코드에 쓸 13자리를 뽑는다. 하이픈·공백·'ISBN' 글자는 무시하고, 10자리 옛 번호는 978을 붙여 13자리로 바꾸며,
  // 13자리 뒤에 부가기호(5자리 등)가 붙어 있으면 앞 13자리만 쓴다. 올바른 번호가 아니면 빈 글자를 돌려준다
  const isbn13 = s => {
    const t = String(s || '').replace(/isbn/gi, '').replace(/[\s-]/g, '');
    if (/^\d{9}[\dXx]$/.test(t)) {
      const sum = t.split('').reduce((a, c, i) => a + (/x/i.test(c) ? 10 : Number(c)) * (10 - i), 0);
      if (sum % 11) return '';
      const b = '978' + t.slice(0, 9);
      return b + ((10 - b.split('').reduce((a, c, i) => a + Number(c) * (i % 2 ? 3 : 1), 0) % 10) % 10);
    }
    const d = digits(t).slice(0, 13);
    return ean13Ok(d) && /^97[89]/.test(d) ? d : '';
  };
  const isbnOk = s => !!isbn13(s);
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  const R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  const PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  function barcodeSvg(isbn) {
    const d = isbn13(isbn); if (!d) return '';
    let bits = '101';
    for (let i = 0; i < 6; i++) bits += (PAR[d[0]][i] === 'L' ? L : G)[d[i + 1]];
    bits += '01010';
    for (let i = 0; i < 6; i++) bits += R[d[i + 7]];
    bits += '101';
    const guard = new Set([0, 1, 2, 45, 46, 47, 48, 49, 92, 93, 94]);
    let bars = '';
    for (let i = 0; i < bits.length; i++) if (bits[i] === '1') bars += `<rect x="${i + 11}" y="4" width="1" height="${guard.has(i) ? 58 : 52}"/>`;
    return `<svg viewBox="0 0 117 74" xmlns="http://www.w3.org/2000/svg"><rect width="117" height="74" fill="#fff"/><g fill="#000">${bars}</g>`
      + `<g font-family="IBM Plex Sans KR, sans-serif" font-size="8.4" fill="#000"><text x="2" y="69">${d[0]}</text><text x="${11 + 3}" y="69" textLength="42" lengthAdjust="spacing">${d.slice(1, 7)}</text><text x="${11 + 50}" y="69" textLength="42" lengthAdjust="spacing">${d.slice(7)}</text></g></svg>`;
  }
  // 표지 바탕색(#rrggbb): 표지 CSS의 color-mix(in srgb, 포인트색 16%, #F7F8F6)와 같은 값. 상징 그림을 이 색 위에 눌러 붙일 때 쓴다(투명 그림이 PDF에서 흰 격자선을 만들지 않게)
  const coverBg = book => {
    const key = (book.cover || {}).color;
    if (BASIC_BG[key]) return BASIC_BG[key];
    const A = COLORS[key] || COLORS.amber, F = [0xF7, 0xF8, 0xF6];
    const a = [1, 3, 5].map(i => parseInt(A.slice(i, i + 2), 16));
    return '#' + a.map((v, i) => Math.round(v * .16 + F[i] * .84).toString(16).padStart(2, '0')).join('');
  };
  // 책등 폭(mm): 직접 정한 값이 있으면 그것, 없으면 종이 한 장(2쪽) 0.1mm와 표지 0.4mm로 셈한다(모조지 80g 가정)
  const spineOf = (pages, info) => { const n = Number(info.spine); return n > 0 ? n : Math.max(3, +(pages / 2 * 0.1 + 0.4).toFixed(1)); };

  // ── 본문 ──
  // opts: { book, lessons: [{no,name,ref,intro,wrap,stages,triple}], info, md(text→html), imgBase, today, memo, logoHtml, symbolSrc }
  //  새 앞표지 그림이 있는 기본 교재는 symbolSrc를 비워 보낸다(속표지에 예전 상징 그림을 넣지 않는다, 2026-12-02)
  function body(opts) {
    const { book, lessons, md, imgBase, logoHtml } = opts, info = infoOf(book.id, opts.info), memo = Number(opts.memo) || 0;
    const color = COLORS[(book.cover || {}).color] || COLORS.amber;
    const titleText = cssStr(book.title);
    const lines = info.lines > 0 ? `<div class="lines" style="--n:${info.lines}"></div>` : '';
    const vsHtml = vs => (Array.isArray(vs) && vs.filter(x => String(x || '').trim()).length ? `<p class="vs">${esc(vs.filter(x => String(x || '').trim()).join(', '))}</p>` : '');
    const pieces = q => {
      const paragraphs = String(q.t || '').replace(/\r\n?/g, '\n').split('\n\n'), placed = new Map(), out = [];
      (Array.isArray(q.imgs) ? q.imgs.slice(0, 6) : []).forEach(img => {
        if (!img || !/^[a-z0-9-]{1,60}\.(jpg|png)$/.test(img.src || '') || !(img.w >= 100 && img.h >= 100)) return;
        const pos = Math.min(Math.max(0, Math.trunc(Number(img.after) || 0)), paragraphs.length);
        if (!placed.has(pos)) placed.set(pos, []); placed.get(pos).push(img);
      });
      for (let i = 0; i <= paragraphs.length; i++) {
        if (i) out.push(md(paragraphs[i - 1]));
        (placed.get(i) || []).forEach(img => out.push(`<figure style="--r:${(img.w / img.h).toFixed(4)}"><img src="${esc(imgBase + String(img.src).replace(/\.jpg$/, '.webp'))}" alt="${esc(img.alt || '')}">${img.cap ? `<figcaption>${esc(img.cap)}</figcaption>` : ''}</figure>`));
      }
      return out.join('');
    };
    let anyNotes = false, anyTriple = false;
    const lessonHtml = Ls => {
      const [main, sub] = splitTitle(Ls.name);
      let qn = 0, notes = '';
      const stages = (Ls.stages || []).map(st => {
        const items = (st.qs || []).map(q => {
          if (!String(q.t || '').trim()) return '';
          if (q.kind === 'read') {
            if (q.h === '각주') { notes = md(q.t); anyNotes = true; return ''; }
            const [lab, title] = splitHead(q.h);
            return `<section class="read">${lab ? `<p class="lab">${esc(lab)}</p>` : ''}${title ? `<h3>${esc(title)}</h3>` : ''}<div class="md">${pieces(q)}</div>${vsHtml(q.vs)}</section>`;
          }
          qn += 1;
          return `<div class="q"><span class="n">${qn}</span><div><p class="t">${esc(q.t)}</p>${q.sub ? `<p class="help">${esc(q.sub)}</p>` : ''}${vsHtml(q.vs)}${lines}</div></div>`;
        }).join('');
        return items.trim() ? `<h4 class="stage">${esc(st.name)}</h4>${items}` : '';
      }).join('');
      const tri = (Ls.triple || []).filter(t => String(t.t || '').trim());
      if (tri.length) anyTriple = true;
      const triple = tri.length ? `<h4 class="stage">깊이 묵상하기</h4><p class="deep-lead">오늘 말씀에서 삼위일체 하나님을 묵상해요.</p>${tri.map(t => `<div class="q tri"><span class="who">${esc(t.who)}</span><div><p class="t">${esc(t.t)}</p>${lines}</div></div>`).join('')}` : '';
      const wrap = String(Ls.wrap || '').trim() ? `<div class="wrap"><p class="lab">마무리</p><p>${esc(Ls.wrap)}</p></div>` : '';
      return `<section class="lesson" id="L${Ls.no}">
        <header class="opener"><p class="no">제 ${Ls.no} 과</p><h2>${esc(main)}</h2>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}${String(Ls.ref || '').trim() ? `<p class="ref">${esc(Ls.ref)}</p>` : ''}${String(Ls.intro || '').trim() ? `<p class="intro">${esc(Ls.intro)}</p>` : ''}</header>
        ${stages}${triple}${wrap}${notes ? `<div class="notes"><p class="lab">각주</p>${notes}</div>` : ''}</section>`;
    };
    const lessonsHtml = lessons.map(lessonHtml).join('');
    const toc = `<section class="toc"><h1>차례</h1><ol>${lessons.map(Ls => { const [main, sub] = splitTitle(Ls.name); return `<li><span class="tn">제${Ls.no}과</span><span class="tt">${esc(main)}${sub ? `<small>${esc(sub)}</small>` : ''}${String(Ls.ref || '').trim() ? `<small>${esc(Ls.ref)}</small>` : ''}</span><a class="tp2" href="#L${Ls.no}"></a></li>`; }).join('')}</ol></section>`;
    const stageNames = ((lessons[0] && lessons[0].stages) || []).filter(s => (s.qs || []).some(q => String(q.t || '').trim())).map(s => s.name);
    const guide = info.guide ? `<section class="guide"><h1>이 책을 읽는 법</h1><ol>
      <li><span><b>성경을 곁에 펴 놓고 읽어요.</b> 이 책은 성경 본문을 싣지 않고 장절만 알려 드려요. 과의 제목 밑에 있는 본문을 먼저 직접 읽어요.</span></li>
      ${stageNames.length ? `<li><span><b>한 과는 이렇게 이어져요.</b> ${esc(stageNames.join(', '))} 순서로 읽어 가요.</span></li>` : ''}
      <li><span><b>질문은 먼저 스스로 생각해요.</b> ${info.lines > 0 ? '질문 밑 줄에 떠오른 생각을 적어도 좋고, 모임에서 나누어도 좋아요.' : '떠오른 생각을 모임에서 나누어도 좋아요.'} 맞는 답을 찾는 시험이 아니에요.</span></li>
      ${anyTriple ? '<li><span><b>깊이 묵상하기는 천천히 해요.</b> 과마다 끝에 아버지, 아들, 성령 하나님을 따라 말씀을 묵상하는 세 질문이 있어요.</span></li>' : ''}
      </ol>${anyNotes ? '<p class="small">각주는 과 끝에 모아 두었어요. 더 읽고 싶을 때 책 이름을 찾아보세요.</p>' : ''}</section>` : '';
    const madeAt = String(info.madeAt || '').trim() || todayText(opts.today || new Date());
    const rightsLines = [
      `<p><b>${esc(book.title)}</b></p>`, '<div class="sep"></div>',
      '<p>성경 본문은 싣지 않았습니다. 각 과의 본문은 각자 성경에서 펴서 읽습니다.</p>',
      info.review ? '<p>이 책은 감수 전 시범 인쇄본입니다.</p>' : '', '<div class="sep"></div>',
      String(info.author || '').trim() ? `<p>지은이 ${esc(info.author)}</p>` : '',
      String(info.publisher || '').trim() ? `<p>펴낸 곳 ${esc(info.publisher)}</p>` : '', `<p>만든 날 ${esc(madeAt)}</p>`,
      String(info.isbn || '').trim() ? `<p>ISBN ${esc(info.isbn)}</p>` : ''
    ].join('');
    const front = `
      <section class="front half"><h1>${esc(book.title)}</h1></section>
      <section class="front tpage"><div class="tp"><div class="top"><h1>${esc(book.title)}</h1></div>${opts.symbolSrc ? `<img class="sym" src="${esc(opts.symbolSrc)}" alt="">` : ''}<div class="logo">${logoHtml || ''}</div></div></section>
      <section class="front rights"><div class="rr">${rightsLines}</div></section>`;
    const aipMode = ['color', 'bw', 'none'].includes(opts.aip) ? opts.aip : aipDefault(book.id);
    const aiHtml = aipMode === 'none' ? '' : aiPageHtml(aipMode);
    const memoHtml = Array.from({ length: memo }, () => '<section class="memo"><p>메모</p><div class="grid"></div></section>').join('');
    const pageRules = `
@page { size: ${PAGE.w}mm ${PAGE.h}mm; margin: 22mm 16mm 24mm 22mm;
  @top-left { content: ""; font: 400 7.6pt 'IBM Plex Sans KR'; color: #8a8378; vertical-align: bottom; padding-bottom: 6mm; }
  @top-right { content: ""; font: 400 7.6pt 'IBM Plex Sans KR'; color: #8a8378; vertical-align: bottom; padding-bottom: 6mm; }
  @bottom-left { content: ""; font: 500 8.4pt 'IBM Plex Sans KR'; color: #6b6458; vertical-align: top; padding-top: 7mm; }
  @bottom-right { content: ""; font: 500 8.4pt 'IBM Plex Sans KR'; color: #6b6458; vertical-align: top; padding-top: 7mm; } }
@page :left { margin-left: 16mm; margin-right: 22mm; }
@page :right { margin-left: 22mm; margin-right: 16mm; }
@page lesson:left { @top-left { content: "${titleText}"; } @bottom-left { content: counter(page); } }
@page lesson:right { @top-right { content: string(lt); } @bottom-right { content: counter(page); } }
@page lesson:first { @top-right { content: ""; } }
@page memo:left { @bottom-left { content: counter(page); } }
@page memo:right { @bottom-right { content: counter(page); } }`;   // 과의 첫 쪽은 늘 오른쪽 쪽이라 :first 하나로 충분하다. 첫 쪽에는 머리말만 빼고 쪽 번호는 넣는다(2026-11-26, 사용자). 메모 쪽도 쪽 번호를 넣는다
    const css = `${pageRules}
:root { --ac: ${color}; --ink: #1d1a16; --mut: #5f594f; --line: #cfc7b8; --tint: color-mix(in srgb, ${color} 9%, #fff); }
* { box-sizing: border-box; }
html { font: 400 10.4pt/1.88 'Gowun Batang', serif; color: var(--ink); -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; }
p { margin: 0; }
.lab { break-after: avoid; font: 600 7.8pt/1.4 'IBM Plex Sans KR'; letter-spacing: .12em; color: var(--ac); margin: 0 0 1.4mm; }
.front { page: front; break-before: page; }
.half { display: flex; flex-direction: column; justify-content: center; height: 196mm; text-align: center; break-before: auto; }
.half h1 { font: 700 17pt/1.5 'Gowun Batang'; word-break: keep-all; margin: 0; }
.tpage { break-before: right; }
.tp { height: 196mm; display: flex; flex-direction: column; text-align: center; }
.tp .top { margin-top: 48mm; }
.tp h1 { font: 700 26pt/1.4 'Gowun Batang'; margin: 0; word-break: keep-all; text-wrap: balance; }
.tp .sym { width: 34mm; height: 34mm; margin: 14mm auto 0; object-fit: contain; }
.tp .logo { margin-top: auto; color: #33332f; display: flex; justify-content: center; align-items: center; gap: 2.6mm; }
.logo .k { width: 8.5mm; height: 8.5mm; } .logo .wm { height: 3.1mm; width: auto; }
.rights .rr { height: 196mm; display: flex; flex-direction: column; justify-content: flex-end; font: 400 8.4pt/1.85 'IBM Plex Sans KR'; color: var(--mut); }
.rights b { color: var(--ink); font-weight: 600; }
.rights .sep { height: .5mm; width: 12mm; background: var(--ac); margin: 4mm 0; }
.toc { page: front; break-before: right; }
.toc h1, .guide h1 { font: 700 15pt 'Gowun Batang'; margin: 0 0 8mm; }
.toc ol { list-style: none; margin: 0; padding: 0; }
.toc li { display: grid; grid-template-columns: 14mm 1fr auto; column-gap: 2mm; align-items: baseline; padding: 2.1mm 0; border-bottom: .2mm solid var(--line); break-inside: avoid; }
.toc .tn { font: 600 8.4pt 'IBM Plex Sans KR'; color: var(--ac); }
.toc .tt { font: 700 10pt/1.5 'Gowun Batang'; word-break: keep-all; }
.toc .tt small { display: block; font: 400 8.2pt/1.4 'IBM Plex Sans KR'; color: var(--mut); margin-top: .6mm; }
.toc .tp2 { font: 500 8.4pt 'IBM Plex Sans KR'; color: var(--mut); text-decoration: none; }
.toc .tp2::after { content: target-counter(attr(href), page); }
.guide { page: front; break-before: right; }
.guide ol { margin: 0 0 6mm; padding: 0; list-style: none; counter-reset: s; }
.guide li { counter-increment: s; display: grid; grid-template-columns: 8mm 1fr; margin: 0 0 3.4mm; font-size: 10pt; line-height: 1.75; }
.guide li::before { content: counter(s); font: 600 9pt 'IBM Plex Sans KR'; color: var(--ac); }
.guide .small { font: 400 8.8pt/1.8 'IBM Plex Sans KR'; color: var(--mut); border-top: .2mm solid var(--line); padding-top: 4mm; }
.lesson { page: lesson; break-before: right; }
.opener { padding: 12mm 0 6mm; }
.opener .no { font: 600 8.6pt 'IBM Plex Sans KR'; letter-spacing: .32em; color: var(--ac); }
.opener .no::after { content: ''; display: block; width: 12mm; height: .5mm; background: var(--ac); margin-top: 3.4mm; }
.opener h2 { font: 700 21pt/1.4 'Gowun Batang'; margin: 7mm 0 0; word-break: keep-all; text-wrap: balance; string-set: lt content(text); }
.opener .sub { font: 400 13.2pt/1.5 'Gowun Batang'; color: var(--mut); margin-top: 1.6mm; word-break: keep-all; }
.opener .ref { font: 700 10.4pt 'Gowun Batang'; color: var(--ac); margin-top: 5mm; }
.opener .intro { font: 400 9.8pt/1.85 'Gowun Batang'; color: var(--mut); margin-top: 3mm; word-break: keep-all; }
h4.stage { font: 600 8.4pt/1.4 'IBM Plex Sans KR'; letter-spacing: .14em; color: var(--ac); margin: 9mm 0 3.4mm; padding-bottom: 1.6mm; border-bottom: .3mm solid var(--ac); break-after: avoid; }
.q { display: grid; grid-template-columns: 8mm 1fr; margin: 4.6mm 0 0; break-inside: avoid; }
.q .n { font: 700 10.4pt 'Gowun Batang'; color: var(--ac); }
.q .who { font: 600 8.4pt/2 'IBM Plex Sans KR'; color: var(--ac); white-space: nowrap; }
.q.tri { grid-template-columns: 14mm 1fr; }
.q .t { font-weight: 700; word-break: keep-all; line-height: 1.7; }
.q .help { font: 400 8.6pt/1.65 'IBM Plex Sans KR'; color: var(--mut); margin-top: .8mm; word-break: keep-all; }
.vs { font: 500 8.4pt/1.6 'IBM Plex Sans KR'; color: var(--ac); margin-top: .8mm; }
.vs::before { content: '읽을 곳  '; color: var(--mut); font-weight: 400; }
.lines { height: calc(var(--n) * 8mm); margin-top: 1mm; background-image: repeating-linear-gradient(to bottom, transparent 0 7.7mm, #bdb5a6 7.7mm 8mm); }
.deep-lead { font: 400 9.6pt 'Gowun Batang'; color: var(--mut); margin-bottom: 1mm; }
.read { margin: 5.4mm 0 0; }
.read h3 { font: 700 11pt/1.55 'Gowun Batang'; margin: 0 0 1.6mm; break-after: avoid; word-break: keep-all; }
.md p { text-align: justify; word-break: keep-all; orphans: 2; widows: 2; }
.md p { text-indent: 1em; }   /* 소제목·인용·목록·표 다음 문단도, 묶음의 첫 문단도 들여쓴다(2026-11-27, 사용자) */
.md strong { font-weight: 700; }
.md em { font-style: normal; font-weight: 400; background: linear-gradient(transparent 62%, color-mix(in srgb, var(--ac) 18%, transparent) 62%); }
.md blockquote { margin: 2.4mm 0; padding: .6mm 0 .6mm 4mm; border-left: .6mm solid var(--ac); color: #3d382f; }
.md ul, .md ol { margin: 1.6mm 0; padding-left: 5.4mm; } .md li { margin: .6mm 0; }
.md h4 { font: 700 10.4pt 'Gowun Batang'; margin: 3mm 0 1mm; }
.md table { width: 100%; border-collapse: collapse; margin: 3mm 0; font: 400 8.8pt/1.6 'IBM Plex Sans KR'; }
.md th { background: var(--tint); font-weight: 600; text-align: left; }
.md th, .md td { border: .2mm solid var(--line); padding: 1.5mm 2.2mm; vertical-align: top; word-break: keep-all; }
.md tr { break-inside: avoid; }
.md .md-tw { overflow: visible; break-inside: avoid; }   /* 표가 쪽 끝에서 갈라지면 표 전체를 다음 쪽으로 넘긴다(2026-11-27, 사용자) */
.md table { break-inside: avoid; }
figure { margin: 4.4mm auto; text-align: center; break-inside: avoid; }
figure img { display: block; margin: 0 auto; width: min(100%, calc(100mm * var(--r)), 138mm); height: auto; max-height: 104mm; object-fit: contain; }
figcaption { font: 400 8.2pt/1.6 'IBM Plex Sans KR'; color: var(--mut); margin-top: 1.8mm; }
.wrap { margin: 8mm 0 0; padding: 3.4mm 4.4mm; background: var(--tint); border-left: .8mm solid var(--ac); break-inside: avoid; }
.wrap p:last-child { font: 400 9.6pt/1.8 'Gowun Batang'; word-break: keep-all; }
.notes { break-inside: avoid; margin-top: 8mm; padding-top: 3mm; border-top: .2mm solid var(--line); font: 400 7.9pt/1.7 'IBM Plex Sans KR'; color: var(--mut); }
.notes p { text-align: left; }
.notes ol { margin: 0; padding-left: 4.6mm; } .notes li { margin: 0 0 1mm; text-align: left; }
.notes em { background: none; font-style: italic; }
.memo { page: memo; break-before: page; }
.memo .grid { height: 186mm; background-image: repeating-linear-gradient(to bottom, transparent 0 7.7mm, #d9d2c5 7.7mm 8mm); }
.memo p { font: 600 8.4pt 'IBM Plex Sans KR'; letter-spacing: .14em; color: var(--ac); margin-bottom: 4mm; }${AI_PAGE_CSS}`;
    return { css, html: `${front}${toc}${guide}${lessonsHtml}${memoHtml}${aiHtml}`, title: `${book.title} 본문 B5` };
  }

  // 새 앞표지 그림 속 제목 자리(그림 높이에 대한 비율, 2026-12-08). 지은이를 제목 바로 아래에 두 줄(이름 크게, with Claude.ai 작게)로 얹으려고 아래쪽에 있는 제목은 lift만큼 올린다.
  //  t0~t1: 제목 글줄이 차지하는 높이, lift: 제목을 올릴 양(0이면 그대로), au: 지은이 묶음의 가운뎃 높이. 표에 없는 그림이면 로고 아래에 지은이를 한 줄로 둔다
  //  아래 제목 책의 au는 올린 제목 밑(.812)과 로고 위(.911)의 한가운데, 위 제목 책은 제목 밑 7.7mm 아래에 둔다(2026-12-08, 사용자가 시안 3안을 고름)
  const FB = { t0: .816, t1: .862, lift: .05, au: .8615 }, FT1 = { t0: .093, t1: .139, lift: 0, au: .187 }, FT2 = { t0: .093, t1: .205, lift: 0, au: .253 };
  // 그림 속 제목과 로고의 가운데 줄은 그림 폭의 51.8% 자리다(종이 가운데보다 약 5mm 오른쪽). 지은이도 이 줄에 맞춘다
  const FACE_AXIS = .518, FACE_RATIO = 900 / 1268;
  // 지은이 글줄 색: 그림 속 제목 글자색(표지 색 이름별로 그림에서 잰 값)
  const FACE_INK = { sky: '#1d3b66', butter: '#714f0b', lavender: '#4c3067', sage: '#234d2d' };
  const FACE_LAYOUT = { creeds: FB, feasts: FB, gospel: FB, 'greek-basics': FB, 'hebrew-basics': FB, 'hebrew-eyes': FB, heresy: FB, 'second-temple': FB,
    trinity: { t0: .75, t1: .862, lift: .05, au: .8615 }, 'church-path-1': FT1, 'church-path-2': FT1, family: FT1, 'jesus-walk': FT1, 'lords-prayer': FT1,
    'church-path-3': FT2, 'church-path-4': FT2, 'church-path-5': FT2 };
  // 앞표지 그림 한 장 위에 제목을 올려 붙이고 지은이를 얹는다. 올릴 제목은 그림에서 그 글줄 띠를 오려 위에 다시 붙이고, 원래 자리는 바로 아래의 빈 바탕 띠로 덮는다
  function faceHtml(faceSrc, author, H, W, B, ink) {
    const m = /([a-z0-9-]+)\.webp(?:\?|$)/.exec(String(faceSrc || '')), L = m && FACE_LAYOUT[m[1]];
    const img = `<img class="face" src="${esc(faceSrc)}" alt="">`;
    if (!L) return `${img}<div class="au onface">${esc(author)}</div>`;
    const mm = f => (f * H).toFixed(2) + 'mm', pad = .004;
    // 조각: 그림의 [from] 높이부터 hgt만큼을 표지의 [at] 높이에 붙인다(그림은 표지에 가운데 맞춤으로 꽉 차게 깔려 있어 세로 위치가 그대로 맞는다)
    const piece = (at, from, hgt) => `<div class="fp" style="top:${mm(at)};height:${mm(hgt)}"><img src="${esc(faceSrc)}" alt="" style="top:-${mm(from)};height:${H}mm"></div>`;
    let parts = '';
    if (L.lift > 0) {
      const c0 = L.t0 - pad, c1 = L.t1 + pad, hs = .026, src = L.t1 + pad + .002;   // src~src+hs: 제목 아래 빈 바탕(로고 위)
      for (let y = c0; y < c1; y += hs) parts += piece(y, src, hs);
      parts += piece(c0 - L.lift, c0, c1 - c0);
    }
    // 지은이 두 줄: 'with' 앞은 이름(크게), 'with'부터는 작게. 'with'가 없으면 이름 한 줄
    const k = author.search(/\swith\s/i), nm = k < 0 ? author : author.slice(0, k).trim(), sub = k < 0 ? '' : author.slice(k).trim();
    const iw = H * FACE_RATIO, axis = ((W + B - iw) / 2 + FACE_AXIS * iw).toFixed(2);
    return `${img}${parts}<div class="au2" style="top:${mm(L.au)};left:${axis}mm;color:${ink}"><p class="nm">${esc(nm)}</p>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>`;
  }

  // ── 표지: 표4, 책등, 표1이 이어진 바깥 펼침면과 표2, 표3이 이어진 안쪽 펼침면 ──
  // opts: { book, info, pages, logoHtml, symbolSrc, faceSrc, guides(보기용 재단선·안내) }
  //  faceSrc: 디다코 기본 교재의 새 앞표지 그림(제목과 로고가 그림 안에 있다, 2026-12-02). 있으면 표1을 그 그림 한 장으로 채우고 제목·상징·권 번호를 따로 얹지 않는다
  function cover(opts) {
    const { book, logoHtml } = opts, info = infoOf(book.id, opts.info), W = PAGE.w, H = PAGE.h, B = PAGE.bleed;
    const A = COLORS[(book.cover || {}).color] || COLORS.amber;
    const spine = spineOf(opts.pages, info), spreadW = +(B + W + spine + W + B).toFixed(1), spreadH = H + 2 * B;
    const [tMain, tSub] = splitTitle(book.title);
    // 표2(지은이)와 표3(만든 과정)의 글: 한 줄이 짧고 문장으로 끝나지 않으면 이름 줄로 보인다
    const lineHtml = t => String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => (x.length <= 20 && !/[.!?]$|[다요]$/.test(x) ? `<p class="nm">${esc(x)}</p>` : `<p>${esc(x)}</p>`)).join('');
    // 만든 과정을 흐름도로 그린다: 단계 상자를 화살표로 잇고, +줄은 앞 단계와 나란히 놓는다
    const flowHtml = t => {
      const rows = [], notes = [];
      String(t || '').split(/\n+/).map(x => x.trim()).filter(Boolean).forEach(line => {
        if (line.startsWith('※')) { notes.push(line.replace(/^※\s*/, '')); return; }
        const par = line.startsWith('+'), body = line.replace(/^\+\s*/, ''), k = body.indexOf('|');
        const node = { t: (k < 0 ? body : body.slice(0, k)).trim(), d: (k < 0 ? '' : body.slice(k + 1)).trim() };
        if (par && rows.length) rows[rows.length - 1].push(node); else rows.push([node]);
      });
      if (!rows.length && !notes.length) return '';
      const flow = rows.map((r, ri) => `<div class="fl-row">${r.map(n => `<div class="fl-node"><span class="n">${String(ri + 1).padStart(2, '0')}</span><b>${esc(n.t)}</b>${n.d ? `<span class="d">${esc(n.d)}</span>` : ''}</div>`).join('')}</div>`).join('<div class="fl-arr"></div>');
      return `<div class="fl">${flow}</div>${notes.map(x => `<p class="fl-note">${esc(x)}</p>`).join('')}`;
    };
    const authorName = String(info.author || '').trim(), bioHtml = lineHtml(info.bio), processHtml = flowHtml(info.process);
    const bar = barcodeSvg(info.isbn), isbnText = String(info.isbn || '').trim().replace(/^isbn[\s:]*/i, '');
    const g = true;   // 보기용 재단선·표 이름·바코드 자리는 화면에만 보이고 인쇄에서는 빠진다
    const st = Math.min(13, Math.max(8, spine * 1.3)).toFixed(1);
    const sa = Math.min(9, Math.max(7, spine * .95)).toFixed(1);   // 책등 지은이 글자 크기
    // 지은이는 앞표지에 늘 넣고, 책등은 글자가 읽힐 만큼 두꺼울 때(6mm 이상)만 더 넣는다
    // 책등이 5mm보다 얇으면 제목과 매듭도 넣지 않는다. 인쇄소 재단 오차(약 1mm)에 글자가 앞뒤 표지로 넘어가기 때문이다(2026-12-08)
    const frontAuthor = authorName || AUTHOR_DEFAULT, spineAuthor = spine >= 6 ? `<div class="spine-a">${esc(frontAuthor)}</div>` : '';
    const css = `
@page { size: ${spreadW}mm ${spreadH}mm; margin: 0; }
* { box-sizing: border-box; } html, body { margin: 0; } p { margin: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; font-family: 'Gowun Batang', serif; }
.spread { position: relative; width: ${spreadW}mm; height: ${spreadH}mm; break-after: page; overflow: hidden; background: ${coverBg(book)}; }
.spread:last-child { break-after: auto; }
.panel { position: absolute; top: 0; height: ${spreadH}mm; overflow: hidden; }
.pL { left: 0; width: ${B + W}mm; } .pS { left: ${B + W}mm; width: ${spine}mm; } .pR { left: ${(B + W + spine).toFixed(1)}mm; width: ${W + B}mm; }
.f1 .name { position: absolute; left: 12%; right: 12%; top: ${B + 26}mm; text-align: center; color: #2E261C; }
.f1 h1 { font: 700 34pt/1.38 'Gowun Batang'; margin: 0; word-break: keep-all; text-wrap: balance; color: color-mix(in srgb, ${A} 72%, #1b1b1b); }
.f1 .st { font: 400 13pt/1.6 'Gowun Batang'; margin-top: 7mm; color: #4a4137; }
.f1 img { position: absolute; left: 25%; width: 52%; top: 42%; }
.f1 img.face { left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; }
/* 앞표지 지은이: 그림 속 로고 바로 아래(그림 높이 96%), 재단선 안쪽 폭에서 가운데. 그림 없는 표지는 로고 위에 둔다 */
.f1 .au { position: absolute; left: 0; width: ${W}mm; transform: translateY(-50%); text-align: center; font: 400 15pt/1 'Gowun Batang'; letter-spacing: .05em; color: color-mix(in srgb, ${A} 70%, #1b1b1b); white-space: nowrap; }
.f1 .au.onface { top: calc(${spreadH}mm * .964); transform: translateY(-50%); }
.f1 .fp { position: absolute; left: 0; width: 100%; overflow: hidden; }
.f1 .fp img { position: absolute; left: 50%; transform: translateX(-50%); width: auto; max-width: none; }
.f1 .au.plain { bottom: ${B + 14 + 9 + 5}mm; }
.f1 .au2 { position: absolute; transform: translate(-50%, -50%); text-align: center; white-space: nowrap; }
.f1 .au2 .nm { font: 700 15.5pt/1 'Gowun Batang'; letter-spacing: .14em; margin-right: -.14em; }
.f1 .au2 .sub { font: 400 9.5pt/1 'Gowun Batang'; letter-spacing: .08em; margin-right: -.08em; opacity: .75; margin-top: 2.6mm; }
.f1 .no { position: absolute; left: 12%; right: 12%; top: 79%; text-align: center; font: 700 60pt/1 'Gowun Batang'; color: color-mix(in srgb, ${A} 72%, #1b1b1b); }
.f1 .brand { position: absolute; left: 12%; right: 12%; bottom: ${B + 14}mm; display: flex; justify-content: center; align-items: center; gap: 3mm; color: #33332f; }
.k { width: 9mm; height: 9mm; } .wm { height: 3.4mm; width: auto; }
.f4 .blurb { position: absolute; left: ${B + 20}mm; right: 28mm; top: ${B + 56}mm; font: 400 11pt/2 'Gowun Batang'; color: #2E261C; word-break: keep-all; }
.f4 .blurb .q1 { font: 700 15pt/1.7 'Gowun Batang'; color: color-mix(in srgb, ${A} 72%, #1b1b1b); display: block; margin-bottom: 7mm; word-break: keep-all; }
.f4 .brand { position: absolute; left: ${B + 20}mm; bottom: ${B + 14}mm; display: flex; align-items: center; gap: 2.4mm; color: #33332f; }
.f4 .brand .k { width: 7.4mm; height: 7.4mm; } .f4 .brand .wm { height: 2.8mm; }
.f4 .bc { position: absolute; right: 26mm; bottom: ${B + 14}mm; width: 46mm; height: 29mm; }
.f4 .bc svg { display: block; width: 100%; height: 100%; }
.f4 .bt { position: absolute; right: 26mm; bottom: ${B + 14 + 30.5}mm; width: 70mm; text-align: right; font: 500 7.6pt/1.4 'IBM Plex Sans KR'; color: #33332f; letter-spacing: .02em; }
.f4 .bcg { position: absolute; right: 26mm; bottom: ${B + 14}mm; width: 46mm; height: 26mm; border: .3mm dashed #a69c8c; display: grid; place-items: center; font: 400 7pt/1.5 'IBM Plex Sans KR'; color: #a69c8c; text-align: center; }
.pS { background: color-mix(in srgb, ${A} 52%, #F7F8F6); }
.spine-t { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(90deg); white-space: nowrap; font: 700 ${st}pt 'Gowun Batang'; color: #2E1A0C; }
.spine-a { position: absolute; left: 50%; top: ${B + 12}mm; transform: translateX(-50%); writing-mode: vertical-rl; text-orientation: sideways; white-space: nowrap; font: 400 ${sa}pt 'Gowun Batang'; color: #2E1A0C; }
.spine-k { position: absolute; left: 50%; bottom: ${B + 10}mm; transform: translateX(-50%); width: ${Math.min(7, Math.max(2, spine - 2)).toFixed(1)}mm; color: #2E1A0C; }
.spine-k .k { width: 100%; height: auto; } .spine-k .wm { display: none; }
.in { background: color-mix(in srgb, ${A} 7%, #fff); }
.in .brand { position: absolute; left: 0; right: 0; bottom: ${B + 14}mm; display: flex; justify-content: center; align-items: center; gap: 2.4mm; color: #8a8378; }
.in .brand .k { width: 7mm; height: 7mm; } .in .brand .wm { height: 2.6mm; }
.in .tx { position: absolute; top: ${B + 40}mm; font: 400 10.4pt/1.95 'Gowun Batang'; color: #2E261C; word-break: keep-all; }
.in .tx .lab2 { font: 600 7.6pt/1.4 'IBM Plex Sans KR'; letter-spacing: .3em; color: ${A}; margin-bottom: 4mm; }
.in .tx .ttl { font: 700 15pt/1.6 'Gowun Batang'; color: color-mix(in srgb, ${A} 72%, #1b1b1b); margin-bottom: 7mm; }
.in .tx p + p { margin-top: 2.6mm; } .in .tx p.nm { font-weight: 700; margin-top: 6mm; color: color-mix(in srgb, ${A} 72%, #1b1b1b); } .in .tx .lab2 + .ttl + p.nm { margin-top: 0; }
.in .fl { margin-top: 5mm; } .in .fl-row { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 3mm; }
.in .fl-node { background: #fff; border: .3mm solid color-mix(in srgb, ${A} 35%, #fff); border-left: 1.2mm solid ${A}; border-radius: 1.6mm; padding: 3.4mm 4mm 3.6mm; break-inside: avoid; }
.in .fl-node .n { display: block; font: 600 6.4pt/1.2 'IBM Plex Sans KR'; letter-spacing: .22em; color: ${A}; margin-bottom: .6mm; }
.in .fl-node b { display: block; font: 700 11pt/1.5 'Gowun Batang'; color: #2E261C; }
.in .fl-node .d { display: block; font: 400 9.2pt/1.65 'Gowun Batang'; color: #4a4137; margin-top: 1mm; }
.in .fl-arr { height: 6mm; position: relative; }
.in .fl-arr::before { content: ""; position: absolute; left: 50%; top: 0; width: .3mm; height: 4mm; margin-left: -.15mm; background: ${A}; }
.in .fl-arr::after { content: ""; position: absolute; left: 50%; top: 3.6mm; margin-left: -1.1mm; border: 1.1mm solid transparent; border-top: 1.5mm solid ${A}; border-bottom: 0; }
.in .fl-note { margin-top: 5mm; font: 400 8.6pt/1.7 'Gowun Batang'; color: #6b6458; }
.in .t2 { left: ${B + 20}mm; right: 20mm; } .in .t3 { left: 20mm; right: ${B + 20}mm; }
.in .tag { position: absolute; left: 0; right: 0; top: ${B + 14}mm; text-align: center; font: 600 7.6pt 'IBM Plex Sans KR'; letter-spacing: .3em; color: ${A}; }
.g { position: absolute; pointer-events: none; }
@media print { .g, .tag, .bcg { display: none !important; } }`;
    const guideHtml = `<div class="g" style="left:${B}mm;top:${B}mm;width:${spreadW - 2 * B}mm;height:${H}mm;outline:.25mm dashed #e11"></div><div class="g" style="left:${B + W}mm;top:0;width:0;height:100%;border-left:.25mm dashed #36c"></div><div class="g" style="left:${(B + W + spine).toFixed(1)}mm;top:0;width:0;height:100%;border-left:.25mm dashed #36c"></div>`;
    const blurb = String(info.blurb || '').trim();
    const bl = blurb.split(/\n+/).filter(Boolean);
    const outside = `<section class="spread">
      <div class="panel pL f4"><div class="blurb">${bl.length ? `<span class="q1">${esc(bl[0])}</span>${bl.slice(1).map(x => `<p>${esc(x)}</p>`).join('')}` : ''}</div>
        <div class="brand">${logoHtml || ''}</div>${isbnText ? `<p class="bt">ISBN ${esc(isbnText)}</p>` : ''}${bar ? `<div class="bc">${bar}</div>` : g ? `<div class="bcg">${isbnText ? '입력한 ISBN이 올바르지 않아 바코드를 그리지 않았어요.<br>끝자리(확인 숫자)를 다시 봐 주세요.' : 'ISBN과 바코드 자리'}</div>` : ''}</div>
      <div class="panel pS">${spine >= 5 ? `<div class="spine-t">${esc(book.title)}</div>${spineAuthor}<div class="spine-k">${logoHtml || ''}</div>` : ''}</div>
      ${opts.faceSrc ? `<div class="panel pR f1">${faceHtml(opts.faceSrc, frontAuthor, spreadH, W, B, FACE_INK[(book.cover || {}).color] || `color-mix(in srgb, ${A} 70%, #1b1b1b)`)}</div>${g ? guideHtml : ''}</section>` : `<div class="panel pR f1"><div class="name"><h1>${esc(tMain)}</h1>${tSub ? `<p class="st">${esc(tSub)}</p>` : ''}</div>
        ${opts.symbolSrc ? `<img src="${esc(opts.symbolSrc)}" alt="">` : ''}${Number((book.cover || {}).no) > 0 ? `<div class="no">${Math.floor(Number(book.cover.no))}</div>` : ''}<div class="au plain">${esc(frontAuthor)}</div><div class="brand">${logoHtml || ''}</div></div>${g ? guideHtml : ''}</section>`}`;
    const inside = `<section class="spread in">
      <div class="panel pL in">${g ? '<p class="tag">표 2</p>' : ''}${authorName || bioHtml ? `<div class="tx t2"><p class="lab2">지은이</p>${authorName ? `<p class="ttl">${esc(authorName)}</p>` : ''}${bioHtml}</div>` : ''}</div>
      <div class="panel pS" style="background:color-mix(in srgb, ${A} 14%, #fff)"></div>
      <div class="panel pR in">${g ? '<p class="tag">표 3</p>' : ''}${processHtml ? `<div class="tx t3"><p class="lab2">만든 과정</p>${processHtml}</div>` : ''}<div class="brand">${logoHtml || ''}</div></div>${g ? guideHtml : ''}</section>`;
    return { css, html: outside + inside, title: `${book.title} 표지 B5`, spine, spreadW, spreadH };
  }

  return { body, cover, infoOf, aipDefault, spineOf, coverBg, isbnOk, isbn13, barcodeSvg, splitTitle, INFO_DEFAULT };
})();
