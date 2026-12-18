/* 그장면 관리 화면 시안 — 언어 · 밝기 · 고르기 · 눌러 보기. 서버로 보내는 것은 없고, 이 탭에서만 기억한다. */
(() => {
  const R = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const en = () => R.dataset.lang === 'en';
  const T = (ko, e) => `<span lang="ko">${ko}</span><span lang="en">${e}</span>`;
  const TP = (s) => { const [a, b] = s.split('|'); return T(a, b || a) };
  const ic = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const ss = { get(k) { try { return sessionStorage.getItem(k) } catch { return null } }, set(k, v) { try { sessionStorage.setItem(k, v) } catch { } } };
  const won = (n) => n.toLocaleString('ko-KR');

  /* 언어와 밝기(지금 시안과 같은 열쇠 = gj-lang · gj-theme) */
  const paint = () => {
    const l = R.dataset.lang; R.lang = l;
    for (const a of ['aria-label', 'placeholder']) $$(`[data-${a}-${l}]`).forEach((e) => e.setAttribute(a, e.getAttribute(`data-${a}-${l}`)));
    $$('option[data-ko]').forEach((e) => { e.textContent = e.dataset[l] });
    $$('[data-val-ko]').forEach((e) => { if (!e.dataset.ed) e.value = e.dataset[l === 'en' ? 'valEn' : 'valKo'] });
    document.title = document.body.dataset[l === 'en' ? 'titleEn' : 'titleKo'];
    $$('[data-lang-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.langTo === l));
    $$('[data-theme-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.themeTo === R.dataset.theme));
    $$('.th-l').forEach((e) => { e.hidden = R.dataset.theme !== 'light' }); $$('.th-d').forEach((e) => { e.hidden = R.dataset.theme !== 'dark' });
    left(); calc(); scene();
  };
  const keep = (k, v) => { try { localStorage.setItem(k, v) } catch { } };
  const lang = (v) => { R.dataset.lang = v; keep('gj-lang', v); paint() };
  const theme = (v) => { R.dataset.theme = v; keep('gj-theme', v); paint() };
  { const u = new URL(location.href); ['theme', 'lang'].forEach((k) => u.searchParams.delete(k)); if (u.href !== location.href) history.replaceState(null, '', u) }
  $$('input,textarea').forEach((e) => e.addEventListener('input', () => { e.dataset.ed = 1 }));

  let tid; const toast = (h) => { const e = $('.toast'); e.innerHTML = h; e.classList.add('on'); clearTimeout(tid); tid = setTimeout(() => e.classList.remove('on'), 4200) };
  const DRAFT = T('시안이라 실제로 하지 않습니다.', 'Draft: nothing really happens.');

  /* 카드 끝 = 상태 글 한 줄 + 할 일 단추 닫기 */
  const finish = (card, msg, keepBtns) => {
    if (!card) return toast(TP(msg));
    const st = $('.st_', card); if (st) { st.hidden = false; st.className = 'st_ note b'; st.innerHTML = `${ic('check')}<span>${TP(msg)}</span>` }
    if (!keepBtns) $$('.ac_ button,.ac_ a,[data-shipf],[id^="sh-"],[id^="rp-"],[id^="re-"],[id^="rv-"],[id^="rj-"],[id^="rf-"],[id^="cx-"],[id^="lt-"],[id^="stop-"],[id^="pc-"],[id^="lg-"],[id^="qk-"],[id^="tk-"],[data-reply],[data-tog],[data-quick]', card).forEach((b) => { if (b.matches('[data-soon]')) return; b.hidden = true });
    $$('textarea,.fd', card).forEach((e) => { if (!keepBtns && e.closest('[data-card]') === card && e.matches('.fd') && e.querySelector('textarea')) e.hidden = true });
    toast(`${TP(msg)}`);
  };
  /* 빈 칸 보기 */
  const need = (box) => { let ok = true; $$('[data-req]', box).forEach((e) => { if (e.closest('[hidden]')) return; const bad = !e.value.trim(); e.closest('.fd')?.classList.toggle('bad', bad); if (bad && ok) { ok = false; e.focus() } });
    /* 둘 중 하나만 있으면 되는 칸(23 방송 시작일 · 예정 시기) */
    $$('[data-any]', box).forEach((g) => { if (g.closest('[hidden]')) return; const bad = !$$('input', g).some((e) => e.value.trim()), w = $('.fd:last-child', g); w.classList.toggle('bad', bad); if (bad && ok) { ok = false; $('input', w).focus() } });
    return ok };
  document.addEventListener('input', (e) => { const f = e.target.closest('.fd.bad'); if (f && e.target.value.trim()) f.classList.remove('bad'); const g = e.target.closest('[data-any]'); if (g && e.target.value.trim()) $('.bad', g)?.classList.remove('bad') });

  /* 고르기 줄 */
  const filt = (g, key) => {
    const b = $(`[data-fl="${g}"]`); if (!b) return;
    $$('[data-f]', b).forEach((x) => x.setAttribute('aria-pressed', x.dataset.f === key));
    $$(`[data-fls="${g}"] [data-g]`).forEach((x) => { x.hidden = key !== 'all' && !x.dataset.g.split(' ').includes(key) });
    const ap = $('#apply'); if (ap && !ap.dataset.d) ap.hidden = true;
    /* 메뉴 하나가 같은 쪽의 탭이면(분쟁 · 문의 · 업체 · 회원 · 주문) 지금 탭에 표시 */
    const pg = location.pathname.split('/').pop() || 'index.html', sl = $$('.side nav a'), m = sl.find((a) => a.getAttribute('href') === `${pg}?tab=${key}`) || sl.find((a) => a.getAttribute('href') === pg);
    if (m) { sl.forEach((a) => a.toggleAttribute('aria-current', false)); m.setAttribute('aria-current', 'page') }
    if (g === 'ld') { const r = $$('[data-fls="ld"] tr[data-g]').find((x) => !x.hidden); if (r) pickLead(+$('[data-lead]', r).dataset.lead) }
  };
  const tab = new URLSearchParams(location.search).get('tab');
  if (tab) { const b = $(`[data-f="${tab}"]`); if (b) filt(b.closest('[data-fl]').dataset.fl, tab) }
  /* 폰 메뉴(가로 넘김) = 지금 쪽이 보이게 */
  const nav = $('.side nav'), cur = nav && $('[aria-current]', nav); if (nav && cur && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, cur.offsetLeft - 16);
  $$('[data-fl]').forEach((b) => { const on = $('[data-f][aria-pressed=true]', b); if (on && !tab) filt(b.dataset.fl, on.dataset.f) });

  /* 03 문의 고르기 */
  function pickLead(i) { $$('[data-lead]').forEach((b) => { const on = +b.dataset.lead === i; b.setAttribute('aria-pressed', on); b.closest('tr').classList.toggle('on', on) }); $$('[data-leadv]').forEach((s) => { s.hidden = +s.dataset.leadv !== i }) }

  /* 숫자 줄이기(할 일 수) */
  const dec = (k, by = 1) => { const n = $(`[data-n="${k}"]`); if (n) n.textContent = Math.max(0, +n.textContent - by) };
  const inc = (k, by = 1) => { const n = $(`[data-n="${k}"]`); if (n) n.textContent = +n.textContent + by };

  /* 24 할 일 수(제목 옆 · 왼쪽 메뉴) = 탭 «새 신청» 수 */
  const todo = () => { const n = $('[data-fl="rq"] [data-n="new"]').textContent; $$('.hh .cnt,.side nav [aria-current] .cnt').forEach((x) => { x.textContent = n === '0' ? '' : n; if (!x.dataset.ariaLabelKo) return; x.dataset.ariaLabelKo = `할 일 ${n}`; x.dataset.ariaLabelEn = `${n} to do`; x.setAttribute('aria-label', en() ? `${n} to do` : `할 일 ${n}`) }) };

  /* 18 · 19 재고와 스위치 — 0 이면 자동 품절 */
  const prodState = (card) => {
    if (!card || !card.matches('[data-prod]')) return;
    const ins = $$('[data-stock]', card), sws = $$('[data-opsw]', card), ps = $('[data-psw]', card);
    const total = ins.reduce((a, i) => a + Math.max(0, +i.value || 0), 0);
    const anyOn = sws.length ? sws.some((s) => s.getAttribute('aria-checked') === 'true') : total > 0;
    const sum = $('[data-sum]', card); if (sum) sum.textContent = total;
    const on = ps ? ps.getAttribute('aria-checked') === 'true' && total > 0 && anyOn : total > 0;
    if (ps && total === 0) ps.setAttribute('aria-checked', 'false');
    const b = $('[data-stbd]', card); if (b) b.innerHTML = !on ? `<span class="bd k">${T('품절', 'Sold out')}</span>` : total <= 3 ? `<span class="bd w">${ic('alert')}${T('품절 임박', 'Almost out')}</span>` : `<span class="bd">${T('판매 중', 'On sale')}</span>`;
    const was = card.dataset.g.split(' ').find((x) => x === 'on' || x === 'out');
    const now = on ? 'on' : 'out';
    if (was && was !== now) { card.dataset.g = `all ${now}`; dec(was); inc(now) }
  };
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-stock]');
    if (s) { const v = Math.max(0, Math.floor(+s.value || 0)); s.value = v; const row = s.closest('[data-op]'), sw = row && $('[data-opsw]', row); if (sw) sw.setAttribute('aria-checked', v > 0); const card = s.closest('[data-prod]'); if (card) { const ps = $('[data-psw]', card); if (ps && v > 0 && ps.getAttribute('aria-checked') === 'false' && card.dataset.g.includes('out')) ps.setAttribute('aria-checked', 'true'); prodState(card); toast(v === 0 ? T('재고가 0이라 자동으로 품절이 됩니다. 손님 화면에 바로 반영됩니다.', 'Stock is 0, so it is sold out now. The shop updates right away.') : T('재고를 바꿨습니다. 손님 화면에 바로 반영됩니다.', 'Stock updated. The shop updates right away.')) } }
    if (e.target.matches('#c-n')) calc();
    if (e.target.matches('#i-cat')) { $$('#infof [data-cat]').forEach((x) => { x.hidden = x.dataset.cat !== e.target.value }); left() }
    if (e.target.closest('#infof')) left();
    /* 23 누가 볼 수 있나 · 22 비밀 유지 동의 */
    if (e.target.name === 'p-who') $('[data-whopick]').hidden = e.target.value !== 'pick';
    if (e.target.checked) e.target.closest('[data-ndaw]')?.classList.remove('bad');
  });

  /* 19 남은 필수 칸 */
  function left() {
    const f = $('#infof'); if (!f) return;
    const req = $$('[data-req]', f).filter((e) => !e.closest('[hidden]'));
    const n = req.filter((e) => !e.value.trim()).length;
    const out = $('[data-left-ko]', f);
    out.innerHTML = n ? `${ic('alert')} ${T(`필수 칸 ${n}개가 비어 있어 심사 요청을 할 수 없습니다`, `${n} required field${n > 1 ? 's are' : ' is'} empty, so you can’t ask for review yet`)}` : `${ic('check')} ${T('필수 칸을 다 채웠습니다. 심사 요청을 할 수 있습니다', 'All required fields are filled. You can ask for review')}`;
    $('[data-submit-info]').setAttribute('aria-disabled', n > 0);
    return n;
  }
  document.addEventListener('input', (e) => { if (e.target.closest('#infof')) left() });

  /* 05 문 = 제품 정보가 다 찼는지(이 탭에서만 기억) */
  const gate = () => { const g = $('#gate'); if (!g) return; const ok = ss.get('ga-info') === '1'; $('[data-info-no]', g).hidden = ok; $('[data-info-ok]', g).hidden = !ok; $('[data-submit-new]').setAttribute('aria-disabled', !ok) };
  gate();

  /* 04 요금 계산 */
  function calc() { const i = $('#c-n'), o = $('[data-calc]'); if (!i || !o || !window.GA) return; const n = Math.max(1, Math.floor(+i.value || 1)), u = Math.ceil(n / GA.rule.unit), f = u * GA.rule.perUnit; o.innerHTML = T(`${n}개 = 5개 묶음 ${u} → 월 ${won(f / 10000)}만 원`, `${n} products = ${u} × 5 → ₩${won(f)} a month`) }
  document.addEventListener('input', (e) => { if (e.target.matches('#c-n')) calc() });

  /* 06 세트 사진 — 고른 제품 · 누르면 번호 · 끌어 옮기기 · 미리보기 */
  const SC = { sp: 0, sel: -1, pv: false, st: null };
  if (window.GA && $('#sp')) { SC.st = GA.spaces.map((s) => s.items.map((x) => (x.pt ? [...x.pt] : null))); const f = SC.st[0].findIndex((p, i) => !p && !GA.spaces[0].items[i].hid); SC.sel = f }
  function scene() {
    const sp = $('#sp'); if (!sp || !window.GA) return;
    const S = GA.spaces[SC.sp], P = SC.st[SC.sp], L = en() ? 'en' : 'ko';
    const show = $('#sc-show'), other = show && show.value !== 'ansu';
    $('[data-sp-ph]', sp).innerHTML = `<span class="ph b2" role="img" aria-label="${(other ? (L === 'en' ? 'Set photo not uploaded yet' : '아직 올린 세트 사진 없음') : S.ph[L === 'en' ? 1 : 0]) + (L === 'en' ? ', image coming soon' : ', 이미지 준비 중')}"><b aria-hidden="true">${T('이미지 준비 중', 'Image coming soon')}</b><span class="d" aria-hidden="true">${other ? T('아직 올린 세트 사진이 없습니다', 'No set photo uploaded yet') : T(...S.ph)}</span></span>`;
    $$('.mk', sp).forEach((m) => m.remove());
    sp.classList.toggle('pv', SC.pv);
    let no = 0; const nums = S.items.map((x, i) => (P[i] && (!x.hid || !SC.pv) ? (x.hid ? '–' : ++no) : null));
    if (!other) S.items.forEach((x, i) => { if (!P[i] || (SC.pv && x.hid)) return; const m = document.createElement('button'); m.type = 'button'; m.className = 'mk' + (i === SC.sel && !SC.pv ? ' on' : '') + (x.hid ? ' hid' : ''); m.dataset.mk = i; m.style.left = P[i][0] + '%'; m.style.top = P[i][1] + '%'; m.textContent = nums[i]; m.setAttribute('aria-label', `${nums[i]}. ${x[L]}${x.hid ? (L === 'en' ? ' (hidden)' : ' (숨김)') : ''}`); sp.appendChild(m) });
    const tip = $('[data-tip]'), cur = S.items[SC.sel];
    tip.hidden = SC.pv || other || !cur || !!P[SC.sel] || cur.hid;
    if (cur) tip.innerHTML = T(`여기를 눌러 «${cur.ko}» 위치 찍기`, `Tap to pin “${cur.en}”`);
    const ul = $('#sc-list');
    ul.innerHTML = other ? `<li><p class="sub" style="padding:12px">${T('이 드라마는 세트 사진을 아직 올리지 않았습니다.', 'No set photos for this show yet.')}</p></li>` : S.items.length ? S.items.map((x, i) => `<li><button type="button" data-pick-item="${i}" aria-pressed="${i === SC.sel}"${SC.pv ? ' disabled' : ''}><span class="no_${P[i] && !x.hid ? '' : ' e'}">${P[i] ? nums[i] : '·'}</span><span class="ph pr" role="img" aria-label="${x[L]}"><b aria-hidden="true">${T('이미지 준비 중', 'Image coming soon')}</b></span><span><b>${T(x.ko, x.en)}</b><span class="sub">${T(x.bko, x.ben)} · ${x.hid ? T('숨김 · 매달 결제 실패 · 번호도 숨김', 'Hidden · failed monthly charge · number hidden') : P[i] ? T(`${nums[i]}번 위치 지정됨`, `Pinned as ${nums[i]}`) : i === SC.sel ? T('위치 찍는 중…', 'Pinning…') : T('아직 위치 없음 (아래 목록에만 보임)', 'Not pinned (list only)')}</span></span></button></li>`).join('') : `<li><p class="sub" style="padding:12px">${T('출연자 사진에는 아직 찍은 제품이 없습니다.', 'No products pinned on the cast photo yet.')}</p></li>`;
    const cap = $('[data-sp-cap]'); if (cap) cap.innerHTML = SC.pv ? T('손님 화면에서는 이렇게 보입니다 · 숨긴 제품과 위치 없는 제품은 번호가 없습니다', 'This is what shoppers see · Hidden and unpinned products have no number') : T('제품을 고른 뒤 사진을 누르면 그 자리에 번호가 찍힙니다 · 번호는 끌어서 옮기고, 고른 번호는 화살표 키로도 옮깁니다', 'Pick a product, then tap the photo to pin its number · Drag numbers to move them, or use the arrow keys');
  }
  const spot = (e) => { const r = $('#sp').getBoundingClientRect(); return [Math.round(Math.min(97, Math.max(3, (e.clientX - r.left) / r.width * 100)) * 10) / 10, Math.round(Math.min(95, Math.max(5, (e.clientY - r.top) / r.height * 100)) * 10) / 10] };
  let drag = null;
  document.addEventListener('pointerdown', (e) => {
    const sp = e.target.closest('#sp'); if (!sp || SC.pv) return;
    if ($('#sc-show')?.value !== 'ansu') return;
    const m = e.target.closest('.mk');
    if (m) { SC.sel = +m.dataset.mk; drag = { i: SC.sel, moved: false }; m.setPointerCapture?.(e.pointerId); scene(); $(`.mk[data-mk="${SC.sel}"]`)?.focus(); e.preventDefault(); return }
    const x = GA.spaces[SC.sp].items[SC.sel];
    if (!x) return toast(T('먼저 오른쪽 목록에서 제품을 고르세요.', 'Pick a product from the list first.'));
    if (x.hid) return toast(T('매달 결제가 안 돼 숨겨진 제품이라 번호를 찍지 않습니다.', 'This product is hidden for a failed monthly charge.'));
    SC.st[SC.sp][SC.sel] = spot(e); scene(); toast(T('위치를 찍었습니다. 끌어서 옮길 수 있습니다.', 'Pinned. Drag to move it.'));
  });
  document.addEventListener('pointermove', (e) => { if (!drag) return; drag.moved = true; SC.st[SC.sp][drag.i] = spot(e); const m = $(`.mk[data-mk="${drag.i}"]`); if (m) { m.style.left = SC.st[SC.sp][drag.i][0] + '%'; m.style.top = SC.st[SC.sp][drag.i][1] + '%' } });
  document.addEventListener('pointerup', () => { if (drag) { const moved = drag.moved; drag = null; scene(); $(`.mk[data-mk="${SC.sel}"]`)?.focus(); if (moved) toast(T('위치를 옮겼습니다.', 'Moved.')) } });
  document.addEventListener('keydown', (e) => {
    const m = e.target.closest?.('.mk'); if (!m || SC.pv) return;
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d) return;
    e.preventDefault(); const i = +m.dataset.mk, p = SC.st[SC.sp][i]; p[0] = Math.min(97, Math.max(3, p[0] + d[0])); p[1] = Math.min(95, Math.max(5, p[1] + d[1])); SC.sel = i; scene(); $(`.mk[data-mk="${i}"]`)?.focus();
  });
  document.addEventListener('change', (e) => { if (e.target.matches('#sc-show')) scene() });
  scene();

  /* 05 상세 이미지 순서 */
  const renum = () => $$('#ord [data-oi]').forEach((li, i, a) => { $('[data-k]', li).textContent = i + 1; $('.sub', li).innerHTML = T(`상세 이미지 ${li.dataset.n || i + 1}`, `Detail image ${li.dataset.n || i + 1}`); $('[data-mv="-1"]', li).disabled = !i; $('[data-mv="1"]', li).disabled = i === a.length - 1 });
  $$('#ord [data-oi]').forEach((li, i) => { li.dataset.n = i + 1 }); renum();

  /* 누르는 것 */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, h = (n) => b.hasAttribute('data-' + n);
    const card = b.closest('[data-card]');
    if (b.getAttribute('aria-disabled') === 'true' && !h('submit-new') && !h('submit-info')) { e.preventDefault(); if (h('noref')) toast(T('받은 지 7일 안의 단순 변심 환불은 거절할 수 없습니다.', 'A change-of-mind return within 7 days cannot be refused.')); return }
    if (d.langTo) lang(d.langTo); else if (h('lang-flip')) lang(en() ? 'ko' : 'en');
    else if (d.themeTo) theme(d.themeTo); else if (h('theme-flip')) theme(R.dataset.theme === 'dark' ? 'light' : 'dark');
    else if (h('soon')) toast(T('시안이라 아직 되지 않습니다.', 'Not available in this draft.'));
    else if (d.f) filt(b.closest('[data-fl]').dataset.fl, d.f);
    else if (d.tog) { const x = document.getElementById(d.tog); if (!x) return; x.hidden = !x.hidden; b.setAttribute('aria-expanded', !x.hidden); if (!x.hidden) $('input,textarea,select', x)?.focus() }
    else if (h('lead')) pickLead(+d.lead);
    /* 발송 처리 = 한 번 */
    else if (h('ship')) {
      const f = b.closest('[data-shipf]'); if (!need(f)) return;
      const c = b.closest('[data-card]'); const g = c.dataset.g;
      finish(c, '발송 처리했습니다. 손님 화면이 «배송 중»으로 바뀝니다|Marked as shipped. The shopper now sees “On the way”');
      if (g === 'new' || g === 'prep') { dec(g); inc('way'); c.classList.add('dim') }
    }
    else if (h('cancel')) { const c = b.closest('[data-card]'); finish(c, '주문을 취소하고 손님에게 알렸습니다. 결제한 돈은 모두 돌려줍니다|Order cancelled and shopper notified. Full refund issued'); dec('new'); c.classList.add('dim') }
    else if (h('late')) { const c = b.closest('[data-card]'), box = b.closest('[id^="lt-"]'); if (!need(box)) return; const v = $('input', box).value; finish(c, `손님에게 ${v.slice(5).replace('-', '.')}에 보낸다고 알렸습니다|Shopper told it ships on ${v.slice(5).replace('-', '.')}`, 1); box.hidden = true; c.dataset.g = 'prep'; dec('new'); inc('prep'); const f = $('[data-fl="od"] [aria-pressed=true]'); if (f) filt('od', f.dataset.f) }
    else if (h('refuse')) { const c = b.closest('[data-card]'), box = b.closest('[id^="rf-"]'); const r = $('input:checked', box); $('[data-er-rf]', box).style.display = r ? '' : 'flex'; if (!r) return; finish(c, '거절을 보냈습니다. 손님이 이의를 내면 그장면 관리자에게 넘어갑니다|Refusal sent. If the shopper objects, our team decides'); dec('ret') }
    /* 답변 · 반려 · 보완 = 빈 칸이면 막음 */
    else if (h('reply')) { const c = b.closest('[data-card]'); const box = b.closest('.stk,[data-card]'); if (!need(c)) return; finish(c, d.msg || '보냈습니다. 상대에게 알림이 갑니다|Sent. They will be notified'); if (c.dataset.g?.includes('todo')) { c.dataset.g = 'all done'; dec('todo'); inc('done') } if (c.dataset.g === 'ask') dec('ask') }
    else if (h('quick')) { const c = b.closest('[data-card]'), ta = $('textarea', c); ta.value = en() ? d.en : d.ko; ta.dataset.ed = 1; ta.closest('.fd').classList.remove('bad'); ta.focus() }
    else if (h('done')) { finish(card, d.done, h('keep')); if (b.closest('[data-g~="new"]') && b.closest('[data-fls="rq"]')) dec('new'); if (b.closest('[data-g~="talk"]') && b.closest('[data-fls="rq"]')) dec('talk'); if (card?.dataset.g === 'dis') dec('dis'); if (card?.dataset.g === 'late') dec('late'); if (card?.dataset.g === 'ret') dec('ret') }
    else if (h('legalsave')) { const c = b.closest('[data-card]'); if (!need(c)) return; const s = $('select', c), v = s.selectedIndex, lbl = [['확인 전', 'Not checked', 'g'], ['자문 중', 'In progress', 'k'], ['끝남', 'Done', 'ok']][v]; $('[data-lst]', c).innerHTML = `<span class="bd ${lbl[2]}">${ic(v === 0 ? 'alert' : v === 2 ? 'check' : 'scale')}${T(lbl[0], lbl[1])}</span>`; finish(c, '자문 결과를 적어 두었습니다|Advice recorded') }
    else if (h('payone')) { const tr = b.closest('tr'); $('[data-pst]', tr).innerHTML = `<span class="bd ok">${ic('check')}${T('입금 완료', 'Paid')}</span>`; b.hidden = true; toast(T(`${d.ko}에 입금 처리했습니다. 정산 입금 알림이 갑니다 (시안 · 실제 송금 없음)`, `Marked ${d.en} as paid. They get a payout notice (draft · no money sent)`)) }
    else if (h('stop')) { const c = b.closest('[data-card]'); $('[data-cst]', c).innerHTML = `<span class="bd w">${ic('alert')}${T('판매 정지', 'Suspended')}</span>`; $$(':scope > .ac_:not([data-after]), :scope > [id^="stop-"]', c).forEach((x) => { x.hidden = true }); $('[data-after]', c).hidden = false; toast(T('판매를 정지했습니다. 손님 화면에서 빠집니다.', 'Sales suspended. Removed from the shop.')) }
    else if (h('unstop')) { const c = b.closest('[data-card]'); $('[data-cst]', c).innerHTML = `<span class="bd ok">${ic('check')}${T('정상', 'OK')}</span>`; $('[data-after]', c).hidden = true; $$(':scope > .ac_:not([data-after])', c).forEach((x) => { x.hidden = false }); toast(T('다시 노출했습니다. 제품과 세트 사진 번호가 돌아옵니다.', 'Shown again. Products and set-photo numbers are back.')) }
    else if (h('paynow')) toast(T('결제는 결제대행사 창에서 합니다. 시안이라 열리지 않습니다.', 'You pay in the payment provider’s window. Not available in this draft.'))
    else if (h('payout')) { $$('tr[data-pay="due"] [data-pst]').forEach((x) => { x.innerHTML = `<span class="bd ok">${ic('check')}${T('입금 완료', 'Paid')}</span>` }); b.hidden = true; toast(T('입금 처리했습니다. 업체에 정산 입금 알림이 갑니다 (시안 · 실제 송금 없음)', 'Marked as paid. Sellers are notified (draft · no money moves)')) }
    else if (h('pay')) toast(T('PPL 비용 결제는 결제대행사 창에서 합니다. 시안이라 열리지 않습니다.', 'Placement fees are paid in the payment provider’s window. Not available in this draft.'))
    /* 22 · 24 협의 = 글 보내기 · 맞춘 조건 · 새 신청이면 «협의 중»으로 */
    else if (h('send')) {
      const k = b.closest('[data-tk]'), w = b.closest('[data-tkw]'); if (!need(w)) return;
      const ta = $('textarea', w), li = document.createElement('li'); li.className = 'me'; li.innerHTML = `<span class="sub fine">${T('보낸 글 · 방금', 'Sent · just now')}</span><p></p>`; $('p', li).textContent = ta.value.trim();
      $('[data-tkl]', k).appendChild(li); $('[data-tk0]', k)?.remove(); ta.value = ''; ta.focus();
      if (card.dataset.g === 'all new') { card.dataset.g = 'all talk'; $('[data-rst]', card).innerHTML = `<span class="bd">${ic('msg')}${T('협의 중', 'In talks')}</span>`; dec('new'); inc('talk'); todo() }
      toast(TP(d.send));
    }
    else if (h('term')) { const w = b.closest('[data-tkt]'); if (!need(w)) return; const x = $('[data-tkterm]', card); $('dd', x).textContent = $('input', w).value.trim(); x.hidden = false; toast(T('맞춘 조건을 저장했습니다. 브랜드 화면에도 보입니다.', 'Agreed terms saved. The brand sees them too.')) }
    /* 22 제안서 보기 = 동의해야 열림 */
    else if (h('nda')) { const w = b.closest('[data-ndaw]'), c = $('input', w), v = w.nextElementSibling; w.classList.toggle('bad', !c.checked); if (!c.checked) { c.focus(); return } w.hidden = true; v.hidden = false; v.focus() }
    /* 23 필요한 제품 줄 더하기 */
    else if (h('addnd')) { const l = $('#nds'), n = l.children.length + 1, r = $('#ndt').content.firstElementChild.cloneNode(true); $$('[id],[for]', r).forEach((x) => ['id', 'for', 'name', 'aria-describedby'].forEach((a) => { const v = x.getAttribute(a); if (v) x.setAttribute(a, v.replace('-0', '-' + n)) })); l.appendChild(r); paint(); $('input', r).focus() }
    /* 22 신청 */
    else if (d.pick) { const f = $('#apply'); f.hidden = false; $('[data-picked]', f).innerHTML = T(d.ko, d.en); f.dataset.d = d.pick; const s = $('#ap-sp'); s.replaceChildren(s.options[0], ...JSON.parse(d.sps).map(([k, e], i) => { const o = new Option(en() ? e : k, i + 1); o.dataset.ko = k; o.dataset.en = e; return o })); s.value = ''; f.scrollIntoView({ block: 'nearest' }); $('input', f).focus() }
    else if (h('unpick')) { const ap = $('#apply'); ap.hidden = true; delete ap.dataset.d }
    /* 05 가져오기 · 순서 */
    else if (h('fetch')) { const i = $('#n-url'), ok = /^https?:\/\/\S+\.\S+/.test(i.value.trim()); i.closest('.fd').classList.toggle('bad', !ok); if (!ok) { i.focus(); return } $('[data-fetched]').hidden = false; toast(T('상세 이미지 3장을 가져와 가로 폭을 맞췄습니다 (시안 · 실제로 가져오지 않음)', 'Imported 3 images and matched their width (draft · nothing fetched)')) }
    else if (h('addo')) { const ol = $('#ord'), li = $('#ordt').content.firstElementChild.cloneNode(true); li.dataset.n = ol.children.length + 1; ol.appendChild(li); renum(); toast(T('상세 이미지를 한 장 더했습니다 (시안)', 'Added a detail image (draft)')) }
    else if (d.mv) { const li = b.closest('[data-oi]'), to = +d.mv < 0 ? li.previousElementSibling : li.nextElementSibling; if (!to) return; +d.mv < 0 ? to.before(li) : to.after(li); renum(); $(`[data-mv="${d.mv}"]`, li).disabled ? $('[data-mv]:not([disabled])', li)?.focus() : b.focus() }
    else if (h('rmo')) { const li = b.closest('[data-oi]'), nx = li.nextElementSibling || li.previousElementSibling; li.remove(); renum(); ($('[data-rmo]', nx || document) || $('[data-addo]'))?.focus() }
    /* 06 */
    else if (d.sp !== undefined && b.closest('#sc-sp')) { SC.sp = +d.sp; $$('#sc-sp [data-sp]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const P = SC.st[SC.sp], S = GA.spaces[SC.sp]; SC.sel = S.items.findIndex((x, i) => !P[i] && !x.hid); if (SC.sel < 0) SC.sel = 0; scene() }
    else if (d.pickItem !== undefined) { SC.sel = +d.pickItem; scene(); $(`[data-pick-item="${SC.sel}"]`)?.focus() }
    else if (h('preview')) { SC.pv = !SC.pv; b.setAttribute('aria-pressed', SC.pv); scene() }
    /* 로그인 · 역할 */
    else if (d.role) { $$('[data-role]').forEach((x) => x.setAttribute('aria-pressed', x === b)) }
  });

  /* 보내기 */
  document.addEventListener('submit', (e) => {
    const f = e.target; e.preventDefault();
    if (f.id === 'lof') { if (!need(f)) return; const r = $('[data-role][aria-pressed=true]'); $$('input', f).forEach((i) => { i.value = '' }); location.href = r.dataset.home; return }
    if (f.id === 'apply') { const n = $$('input[name=ap]:checked', f).length; $('[data-er-ap]', f).style.display = n ? '' : 'flex'; if (!n) return; f.hidden = true; inc('mine'); toast(T('신청을 보냈습니다. 제작사가 수락 · 거절하면 알림이 갑니다.', 'Application sent. You will hear when the producer decides.')); return }
    if (f.id === 'newf') { if (!need(f)) return; if ($('[data-submit-new]').getAttribute('aria-disabled') === 'true') { toast(T('제품 정보 (품목별 필수)를 먼저 채워야 심사 요청을 할 수 있습니다.', 'Fill in the required product details first.')); $('#gate a')?.focus(); return } toast(T('저장하고 심사를 요청했습니다. 1~3일 걸립니다.', 'Saved and sent for review. It takes 1–3 days.')); return }
    if (f.id === 'infof') { const n = left(); if (n) { need(f); toast(T(`필수 칸 ${n}개가 비어 있습니다.`, `${n} required field(s) empty.`)); return } ss.set('ga-info', '1'); toast(`<span>${T('저장하고 심사를 요청했습니다. 1~3일 걸립니다.', 'Saved and sent for review. It takes 1–3 days.')}</span><a href="b-products.html">${T('제품 관리', 'Products')}</a>`); return }
    if (!need(f)) return;
    if (f.id === 'agrf') { toast(T('저장했습니다.', 'Saved.')); return }
    toast(T('보냈습니다. 시안이라 저장되지 않습니다.', 'Sent. Not saved in this draft.'));
  });

  /* 30 찾기 */
  const fi = $('#find'); if (fi) fi.addEventListener('input', () => { const q = fi.value.trim().toLowerCase(); let n = 0; const on = $('[data-fl="sr"] [aria-pressed=true]').dataset.f; $$('[data-fls="sr"] [data-find]').forEach((x) => { const hit = !q || x.dataset.find.toLowerCase().includes(q) || x.textContent.toLowerCase().includes(q); x.hidden = !(hit && (q ? true : x.dataset.g === on)); if (!x.hidden) n++ }); $('[data-none]').hidden = n > 0 });

  /* 맨 처음 */
  try { if (location.pathname.endsWith('b-info.html')) left() } catch { }
  paint();
})();
