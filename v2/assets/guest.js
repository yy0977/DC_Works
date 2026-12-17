/* 그장면 지시문판 손님 화면(12-16) — 포스터 줄 · 입점 문의 · 번호 카드 · 장바구니 · 결제 · 주문 · 앱. 서버로 보내는 것은 없다(값은 이 브라우저에만). */
(() => {
  const G = window.GJ, X = G.g, R = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const en = () => R.dataset.lang === 'en';
  const T = (ko, e) => `<span lang="ko">${ko}</span><span lang="en">${e}</span>`;
  const num = (n) => n.toLocaleString('ko-KR');
  const won = (n) => T(`${num(n)}원`, `₩${num(n)}`);
  const dots = (a) => `<span class="dt_"><span>${a.map((x) => `<span>${x}</span>`).join('')}</span></span>`;
  const ic = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const nm = (k) => T(G.items[k].ko, G.items[k].en);
  const ph = (k, c = 'pr') => `<span class="ph has ${c}" role="img" aria-label="${en() ? G.items[k].en + '' : G.items[k].ko + ''}"><img src="img/${k}.jpg" alt="" decoding="async"></span>`;
  const st = (s) => ({ get(k, d) { try { return JSON.parse(s().getItem(k)) ?? d } catch { return d } }, set(k, v) { try { s().setItem(k, JSON.stringify(v)) } catch { } }, del(k) { try { s().removeItem(k) } catch { } } });
  const LS = st(() => localStorage), SS = st(() => sessionStorage);
  const sold = (k) => X.sold.includes(k);
  const bn = (b) => T(`${G.brands[b][0]} (예시)`, `${G.brands[b][1]} (example)`);
  const fee = (b) => X.ship[b];
  const cart = () => LS.get('gj-cart', []).filter((x) => G.items[x.k]);
  const badge = () => { const n = cart().reduce((a, x) => a + x.q, 0); $$('[data-count]').forEach((e) => { e.textContent = n || '' }) };
  const saveCart = (c) => { LS.set('gj-cart', c); badge() };
  const signedIn = () => !!SS.get('gj-in', 0);
  const sign = () => { SS.set('gj-in', 1); R.dataset.in = 1 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const beh = () => (reduce.matches ? 'auto' : 'smooth');
  let tid; const toast = (h) => { const e = $('.toast'); if (!e) return; e.innerHTML = h; e.classList.add('on'); clearTimeout(tid); tid = setTimeout(() => e.classList.remove('on'), 4200) };
  const say = (ko, e) => toast(T(ko, e));
  const bad = (i) => { const w = i.closest('.fd,.ck'), b = !i.checkValidity(); w?.classList.toggle('bad', b); i.setAttribute('aria-invalid', b); return b };
  const check = (f) => { const l = $$('input[required],input[pattern],input[type=email],textarea[required],select[required]', f).filter(bad); const x = l[0]; (x?.matches('[data-fv]') ? $('[data-fpick]', x.closest('.fd')) : x)?.focus(); return !l.length };
  document.addEventListener('change', (e) => { const w = e.target.closest?.('.bad'); if (w && e.target.checkValidity()) { w.classList.remove('bad'); e.target.removeAttribute('aria-invalid') } });
  const sums = (l) => { const g = l.reduce((a, x) => a + G.items[x.k].price * x.q, 0), s = [...new Set(l.map((x) => G.items[x.k].brand))].reduce((a, b) => a + fee(b), 0); return { g, s, t: g + s, n: l.reduce((a, x) => a + x.q, 0) } };
  const byBrand = (l) => [...new Set(l.map((x) => G.items[x.k].brand))].map((b) => [b, l.filter((x) => G.items[x.k].brand === b)]);
  const feeT = (b, on = 1) => !on ? '—' : fee(b) ? won(fee(b)) : T('무료 (업체가 정한 조건)', 'Free (seller’s terms)');
  const line = (x) => `<div class="gol">${ph(x.k)}<div><a href="item-${x.k}.html"><b>${nm(x.k)}</b></a><span class="sub">${[x.o?.[0] ? T(...x.o) : '', T(`수량 ${x.q}`, `Qty ${x.q}`)].filter(Boolean).join(' · ')}</span></div><b class="num">${won(G.items[x.k].price * x.q)}</b></div>`;

  /* 로그인하면 보던 화면으로 돌아간다 = 로그인 단추에 지금 쪽을 붙임 · 받는 쪽은 이 사이트의 .html 만 */
  const me = location.pathname.split('/').pop() || 'index.html';
  const nextUrl = () => { const n = new URLSearchParams(location.search).get('next'); return n && /^[a-z0-9-]+\.html(\?[a-z0-9=&%-]*)?$/i.test(n) ? n : 'index.html' };
  const isLg = /^(login|join|login-company|password)\.html$/.test(me);
  $$('[data-next]').forEach((a) => { a.href = a.getAttribute('href').split('?')[0] + '?next=' + encodeURIComponent(isLg ? nextUrl() : me + location.search) });

  /* 01 포스터 줄 = 밀어 넘김 · 화살표 · 자동 넘김(마우스를 올리거나 포커스가 있으면 잠시 멈춤 · 손가락을 대거나 화살표를 누르면 멈춤 · 움직임 줄이기 = 꺼짐) */
  (() => {
    const r = $('#pst'); if (!r) return;
    const li = $$('li', r), dots = $$('.pst_d i'), pb = $('[data-pstp]'), w = r.closest('.pst'), pv = $('[data-pst="-1"]'), nx = $('[data-pst="1"]');
    let auto = !reduce.matches, hold = 0;
    const gap = () => (li[1] ? li[1].offsetLeft - li[0].offsetLeft : r.clientWidth);
    const end = () => r.scrollLeft >= r.scrollWidth - r.clientWidth - 4;
    const at = () => (end() ? li.length - 1 : Math.round(r.scrollLeft / gap()));
    const go = (i) => r.scrollTo({ left: Math.max(0, Math.min(i * gap(), r.scrollWidth - r.clientWidth)), behavior: beh() });
    const sync = () => { const i = at(); dots.forEach((d, j) => d.classList.toggle('on', j === i)); pv.disabled = r.scrollLeft < 4; nx.disabled = end() };
    const paint = () => { pb.setAttribute('aria-pressed', !auto) };
    const stop = () => { auto = false; paint() };
    r.addEventListener('scroll', sync, { passive: true }); new ResizeObserver(sync).observe(r);
    setInterval(() => { if (auto && !hold && !document.hidden) end() ? go(0) : go(at() + 1) }, 3800);
    w.addEventListener('mouseenter', () => { hold |= 1 }); w.addEventListener('mouseleave', () => { hold &= ~1 });
    w.addEventListener('focusin', () => { hold |= 2 }); w.addEventListener('focusout', () => { hold &= ~2 });
    r.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') stop() }); r.addEventListener('touchstart', stop, { passive: true });
    [pv, nx].forEach((b) => { b.onclick = () => { stop(); go(at() + +b.dataset.pst) } });
    pb.onclick = () => { auto = !auto; hold &= ~2; paint(); if (auto) say('포스터가 다시 저절로 넘어갑니다.', 'Posters will move on their own again.') };
    reduce.addEventListener?.('change', () => { if (reduce.matches) stop() });
    paint(); sync();
  })();

  /* 입점 문의 · 작은 폼 = 칸 살피기 → 보낸 듯 보임(보내지 않음) */
  $$('[data-gform]').forEach((f) => { f.onsubmit = (e) => { e.preventDefault(); if (!check(f)) return; if (f.id === 'pf') { f.hidden = true; const d = $('#pdone'); d.hidden = false; d.focus(); return } const n = $('[data-gok]', f); if (n) { n.hidden = false; n.focus() } } });
  const pick = (w, on) => { $('[data-fpick]', w).hidden = on; $('.fl', w).hidden = !on; const v = $('[data-fv]', w); v.checked = on; if (on) { w.classList.remove('bad'); v.removeAttribute('aria-invalid') } (on ? $('[data-funpick]', w) : $('[data-fpick]', w)).focus() };

  /* 02 드라마 = 번호 · 아래 제품 → 제품 카드(PC 왼쪽 · 폰 사진 아래) · 공간 탭은 내려도 위에 붙음 */
  const cardOf = (s, k) => $$('.pc', s).find((c) => c.dataset.pc === k);
  const shut = (s) => { $$('.pc', s).forEach((c) => { c.hidden = true }); $$('.nd', s).forEach((d) => d.setAttribute('aria-pressed', false)); $$('.prd', s.closest('.spb')).forEach((b) => b.classList.remove('on')); s.classList.remove('gopen') };
  const show = (s, k) => { $$('.pc', s).forEach((c) => { c.hidden = c.dataset.pc !== k }); $$('.nd', s).forEach((d) => d.setAttribute('aria-pressed', d.dataset.nd === k)); $$('.prd', s.closest('.spb')).forEach((b) => b.classList.toggle('on', b.dataset.pi === k)); s.classList.add('gopen') };
  const buyNow = (k) => { SS.set('gj-buy', [{ k, o: X.opt[k], q: 1 }]); location.href = 'checkout.html?buy' };
  (() => {
    const tabs = $$('[data-spt]'); if (!tabs.length) return;
    const secs = tabs.map((a) => $(a.getAttribute('href')));
    const spy = () => { const top = ($('.spt')?.offsetHeight || 0) + 24; let i = 0; secs.forEach((s, j) => { if (s.getBoundingClientRect().top <= top + 40) i = j }); tabs.forEach((a, j) => { if (j === i) { if (a.getAttribute('aria-current') !== 'true') { a.setAttribute('aria-current', 'true'); const p = a.parentElement; p.scrollTo({ left: a.offsetLeft - 16, behavior: beh() }) } } else a.removeAttribute('aria-current') }) };
    addEventListener('scroll', spy, { passive: true }); spy();
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const s = e.target.closest?.('[data-stg].gopen'); if (s) { const k = $('.pc:not([hidden])', s)?.dataset.pc; shut(s); $(`.nd[data-nd="${k}"]`, s)?.focus() } });
  })();

  /* 12 장바구니 = 업체별 묶음 · 배송비 업체마다 한 번 · 품절은 흐리게 · 자동으로 뺌 */
  const step = (q, i, max) => `<div class="st sml"><button type="button" data-gq="${i}" data-d="-1"${q < 2 ? ' disabled' : ''} aria-label="${en() ? 'One less' : '하나 빼기'}">${ic('minus')}</button><output class="num">${q}</output><button type="button" data-gq="${i}" data-d="1"${q >= max ? ' disabled' : ''} aria-label="${en() ? 'One more' : '하나 더하기'}">${ic('plus')}</button></div>`;
  const drawCart = () => {
    const box = $('#gcart'); if (!box) return; const c = cart();
    if (!c.length) { box.className = 'emp'; box.innerHTML = `<p class="lead">${T('아직 담은 제품이 없습니다. 보고 있는 드라마부터 골라 보세요.', 'Your cart is empty. Start with a show you are watching.')}</p><div class="bs_"><a class="bn pt" href="index.html">${T('드라마 고르러 가기', 'Pick a show')}</a><button type="button" class="bn" data-gdemo>${T('예시로 채워 보기', 'Fill with examples')}</button></div>`; return }
    const L = c.map((x, i) => ({ ...x, i, so: sold(x.k) })), sel = L.filter((x) => !x.so && !x.off), can = L.filter((x) => !x.so).length, s = sums(sel);
    const row = (x) => { const g = G.items[x.k]; return `<div class="gci${x.so ? ' so' : ''}"><label class="ckb"><input type="checkbox" data-gsel="${x.i}"${!x.so && !x.off ? ' checked' : ''}${x.so ? ' disabled' : ''} aria-label="${en() ? 'Select ' + g.en : g.ko + ' 고르기'}"></label>${ph(x.k)}<div class="gci_t"><a href="item-${x.k}.html"><b>${nm(x.k)}</b></a><span class="sub">${x.so ? T('주문에서 빠짐', 'Left out of the order') : [x.o?.[0] ? T(...x.o) : '', T(`수량 ${x.q}`, `Qty ${x.q}`)].filter(Boolean).join(' · ')}</span>${x.so ? '' : `<div class="gci_c">${step(x.q, x.i, Math.min(99, X.stock[x.k]))}${G.opts.includes(x.k) ? `<a class="ul_" href="item-${x.k}.html">${T('옵션 변경', 'Change option')}</a>` : ''}</div>`}</div><div class="gci_e"><b class="num">${won(g.price * x.q)}</b>${x.so ? `<span class="gpl so">${T('품절', 'Sold out')}</span>` : ''}<button type="button" class="sq" data-grm="${x.i}" aria-label="${en() ? 'Remove ' + g.en : g.ko + ' 빼기'}">${ic('x')}</button></div></div>` };
    box.className = 'two-c gcw';
    box.innerHTML = `<div class="cl"><div class="gc-top"><label class="ckb"><input type="checkbox" data-gall${sel.length === can && can ? ' checked' : ''}${can ? '' : ' disabled'}><span>${T(`전체 선택 (${sel.length}/${can})`, `Select all (${sel.length}/${can})`)}</span></label><button type="button" class="lk2" data-gdel>${T('선택 삭제', 'Delete selected')}</button></div>
${byBrand(L).map(([b, l]) => `<section class="gcg"><h2>${bn(b)}</h2>${l.map(row).join('')}${l.some((x) => x.so) ? `<p class="so_n">${ic('alert')}${T('품절된 제품은 자동으로 주문에서 빠집니다', 'Sold-out items are left out of the order automatically')}</p>` : ''}<div class="gcs"><span>${T('배송비 (업체가 정함)', 'Shipping (set by the seller)')}</span><b class="num">${feeT(b, l.some((x) => !x.so && !x.off))}</b></div></section>`).join('')}</div>
<aside class="box gsum"><h2>${T('결제 금액', 'Payment')}</h2><dl class="kv"><div><dt>${T('상품 금액', 'Products')}</dt><dd class="num">${won(s.g)}</dd></div><div><dt>${T('배송비', 'Shipping')}</dt><dd class="num">${won(s.s)}</dd></div><div class="all"><dt>${T('합계', 'Total')}</dt><dd class="num">${won(s.t)}</dd></div></dl><a class="bn pt lg w${sel.length ? '' : ' dis'}" href="checkout.html"${sel.length ? '' : ' aria-disabled="true" data-gnone'}>${T(`${num(s.t)}원 주문하기`, `Order for ₩${num(s.t)}`)}</a><p class="sub fine">${T('배송지 · 결제 수단은 저장된 것이 채워집니다', 'Your saved address and payment method are filled in')}</p></aside>`;
  };
  const DEMO = [{ k: 'lamp', o: ['아이보리', 'Ivory'], q: 1 }, { k: 'radio', q: 1 }, { k: 'clock', q: 1 }];

  /* 08 · 09 결제 · 13 첫 주문 = 한 화면 · 저장된 정보 · 단추 하나(로그인 필수 · 저장된 정보가 없으면 첫 주문) */
  const payF = $('#gpay') || $('#gfirst');
  const isBuy = new URLSearchParams(location.search).has('buy');
  const payList = () => (isBuy ? SS.get('gj-buy', []).filter((x) => G.items[x.k] && !sold(x.k)) : cart().filter((x) => !x.off && !sold(x.k)));
  const drawPay = () => {
    if (!payF) return; const l = payList();
    if (!l.length) { payF.hidden = true; $('#gnone').hidden = false; return }
    const s = sums(l);
    $('#gitems').innerHTML = byBrand(l).map(([b, x]) => `<section class="cbx gig"><h2>${T(`${G.brands[b][0]} 배송 (예시)`, `Shipped by ${G.brands[b][1]} (example)`)}</h2>${x.map(line).join('')}<div class="gcs"><span>${T('배송비 (업체가 정함)', 'Shipping (set by the seller)')}</span><b class="num">${feeT(b)}</b></div></section>`).join('');
    $('[data-gs=g]').innerHTML = won(s.g); $('[data-gs=s]').innerHTML = won(s.s); $('[data-gs=t]').innerHTML = won(s.t);
    $$('[data-gpaybtn]').forEach((b) => { b.innerHTML = T(`${num(s.t)}원 결제하기`, `Pay ₩${num(s.t)}`) });
  };
  if (payF) (() => {
    if (!signedIn()) { location.replace('login.html?next=' + encodeURIComponent(me + location.search)); return }
    if (payF.id === 'gpay' && !SS.get('gj-saved', 0)) { location.replace('order-first.html' + location.search); return }
    drawPay();
    payF.onsubmit = (e) => { e.preventDefault(); if (!check(payF)) return; const l = payList(); SS.set('gj-order', l); if (payF.id === 'gfirst' && $('[name=o-save]').checked) SS.set('gj-saved', 1); if (isBuy) SS.del('gj-buy'); else saveCart(cart().filter((x) => x.off || sold(x.k))); location.href = 'orders.html?paid' };
    const all = $('[data-gall2]'), ags = $$('[data-gag]');
    if (all) { all.onchange = () => { ags.forEach((a) => { a.checked = all.checked; if (all.checked) bad(a) }) }; ags.forEach((a) => { a.addEventListener('change', () => { all.checked = ags.every((x) => x.checked) }) }) }
    $$('[name=pm]').forEach((r) => { r.onchange = () => { $('[data-gpmv]').innerHTML = T(r.dataset.ko, r.dataset.en) } });
  })();

  /* 14 주문 내역 = 결제 직후 «주문이 끝났어요» · 이번 주문 · 교환 · 환불 신청 · 구매 확정 */
  const drawOrders = () => {
    const w = $('#gnew'); if (!w) return; const o = SS.get('gj-order', []).filter((x) => G.items[x.k]), paid = new URLSearchParams(location.search).has('paid'), d = $('#gdone');
    if (paid && o.length) { d.hidden = false; d.innerHTML = `<div class="gdn_h"><h2>${ic('check')}${T('주문이 끝났어요', 'Your order is placed')}</h2><span class="gpl ok">${T('결제 완료', 'Paid')}</span></div><p class="sub">${T(`결제 금액 ${num(sums(o).t)}원`, `Paid ₩${num(sums(o).t)}`)} · <button type="button" class="ul_" data-soon>${T('영수증 보기', 'View receipt')}</button></p><p class="sub fine">${T('디자인 시안이라 실제로 주문되지 않았고 돈도 나가지 않았습니다.', 'This is a design draft. No order was placed and nothing was charged.')}</p>` }
    w.innerHTML = o.length ? `<section class="gog"><div class="gog_h"><h2>${T(`${G.fresh.date[0]} 주문`, `Ordered ${G.fresh.date[1]}`)}</h2><p class="sub">${T(`주문 번호 ${G.fresh.no} (예시)`, `Order no. ${G.fresh.no} (example)`)}</p></div>${byBrand(o).map(([b, l]) => `<article class="goc"><div class="goc_h"><h3>${bn(b)}</h3><span class="gpl">${T('주문 받음', 'Received')}</span></div>${l.map(line).join('')}<p class="flw"><b aria-current="step">${T('주문 받음', 'Received')}</b> <span aria-hidden="true">→</span> <span>${T('보낼 준비', 'Packing')}</span> <span aria-hidden="true">→</span> <span>${T('배송 중', 'On its way')}</span> <span aria-hidden="true">→</span> <span>${T('도착', 'Delivered')}</span></p><div class="goc_a"><a class="bn sm" href="ask-seller.html?item=${l[0].k}">${T('업체에 문의', 'Ask seller')}</a></div><p class="sub fine">${T('업체가 송장을 넣으면 «배송 중»으로 바뀝니다', 'It changes to “On its way” once the seller adds tracking')}</p></article>`).join('')}</section>` : '';
  };
  if ($('#gdone')) { drawOrders(); if (!$('#gdone').hidden) $('#gdone').focus() }

  /* 33 업체에 문의 · 후기 = 주소의 제품 */
  const drawPi = () => { const w = $('#gpi'); if (!w) return; let k = new URLSearchParams(location.search).get('item'); if (!G.items[k]) k = w.dataset.def; const g = G.items[k], sp = X.space[k]; w.innerHTML = `${ph(k)}<div><b>${nm(k)}</b><span class="sub">${'rev' in w.dataset ? T('구매 확정한 제품', 'Confirmed purchase') : bn(g.brand)}</span><span class="sub">${T(dots([G.dramas[g.drama].ko, sp[0], `${num(g.price)}원`]), dots([G.dramas[g.drama].en, sp[1], `₩${num(g.price)}`]))}</span></div>` };
  drawPi();

  /* 10 로그인 = 카카오 · 네이버 · Apple · 이메일(보던 화면으로) · 회사 로그인(관리 화면으로) */
  const done = () => { sign(); location.href = nextUrl() };
  const apl = $('[data-aplogin]'); if (apl) apl.onsubmit = (e) => { e.preventDefault(); if (!check(apl)) return; $('#ap-login').hidden = true; $('.aph [data-atab]').hidden = false; atab($('#at-home'), 1) };
  $$('[data-glogin],[data-gjoin]').forEach((f) => { f.onsubmit = (e) => { e.preventDefault(); if (check(f)) done() } });
  const co = $('[data-gco]'); if (co) co.onsubmit = (e) => { e.preventDefault(); if (!check(co)) return; location.href = $('[name=as]:checked', co).value === 'brand' ? 'admin/b-home.html' : 'admin/p-works.html' };

  /* 15 앱 아래 탭 */
  const atabs = $$('.apt [role=tab]');
  const atab = (b, f) => { atabs.forEach((x) => { const y = x === b; x.setAttribute('aria-selected', y); x.tabIndex = y ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !y }); $('.apb')?.scrollTo(0, 0); if (f) b.focus() };
  atabs.forEach((b, i) => { b.onclick = () => atab(b); b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); atab(atabs[(i + d + atabs.length) % atabs.length], 1) } } });

  /* 누르는 것 */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, h = (n) => b.hasAttribute('data-' + n);
    if (h('lang-to') || h('lang-flip')) { setTimeout(() => { drawCart(); drawPay(); drawOrders(); drawPi() }); return }
    if (h('fpick')) pick(b.closest('[data-fp]'), true);
    else if (h('funpick')) pick(b.closest('[data-fp]'), false);
    else if (d.nd) { const s = b.closest('[data-stg]'); if (b.getAttribute('aria-pressed') === 'true') shut(s); else show(s, d.nd) }
    else if (d.pi) { const s = b.closest('.spb').querySelector('[data-stg]'); show(s, d.pi); s.scrollIntoView({ block: 'start', behavior: beh() }); $('h4', cardOf(s, d.pi)).focus({ preventScroll: true }) }
    else if (h('pcx')) { const s = b.closest('[data-stg]'), k = b.closest('.pc').dataset.pc; shut(s); $(`.nd[data-nd="${k}"]`, s)?.focus() }
    else if (d.gbuy) buyNow(d.gbuy);
    else if (d.sns) { say(d.sns === 'apple' ? 'Apple로 시작했습니다. (시안)' : d.sns === 'naver' ? '네이버로 시작했습니다. (시안)' : '카카오로 시작했습니다. (시안)', 'Logged in. (Draft)'); done() }
    else if (h('gdemo')) { saveCart(DEMO); drawCart(); $('[data-gall]')?.focus() }
    else if (h('gnone')) { e.preventDefault(); say('주문할 제품을 골라 주세요.', 'Please select something to order.') }
    else if (d.gq) { const c = cart(), x = c[d.gq]; x.q = Math.max(1, Math.min(99, X.stock[x.k], x.q + +d.d)); saveCart(c); drawCart(); const g = $(`[data-gq="${d.gq}"][data-d="${d.d}"]`); (g?.disabled ? $(`[data-gq="${d.gq}"]:not([disabled])`) : g)?.focus() }
    else if (d.grm) { const c = cart(); c.splice(+d.grm, 1); saveCart(c); drawCart(); ($('[data-grm]') || $('#gcart a'))?.focus(); say('장바구니에서 뺐습니다.', 'Removed from your cart.') }
    else if (h('gdel')) { const c = cart(), k = c.filter((x) => x.off || sold(x.k)); if (k.length === c.length) { say('지울 제품을 골라 주세요.', 'Please select items to delete.'); return } saveCart(k); drawCart(); ($('[data-gall]') || $('#gcart a'))?.focus(); say('고른 제품을 지웠습니다.', 'Selected items deleted.') }
    else if (h('gpm')) { const l = $('#gpm-l'), o = l.hidden; l.hidden = !o; b.setAttribute('aria-expanded', o); if (o) $('input:checked', l).focus() }
    else if (d.gref) { const f = $('#rf-' + d.gref), o = f.hidden; f.hidden = !o; b.setAttribute('aria-expanded', o); if (o) $('select', f).focus() }
    else if (h('grfx')) { const f = b.closest('form'); f.hidden = true; const t = $(`[data-gref="${f.id.slice(3)}"]`); t.setAttribute('aria-expanded', false); t.focus() }
    else if (d.gcf) { const a = b.closest('.goc'); b.outerHTML = `<span class="gpl ok">${T('구매 확정됨', 'Confirmed')}</span>`; $('.goc_h .gpl', a).outerHTML = `<span class="gpl ok">${T('구매 확정', 'Confirmed')}</span>`; $('.flw', a)?.remove(); const rv = $('[data-grev]', a); if (rv) { rv.removeAttribute('data-grev'); rv.hidden = false } const n = $('[data-gnt]', a); if (n) n.innerHTML = T('구매를 확정했습니다. 이제 후기를 쓸 수 있어요.', 'Purchase confirmed. You can now write a review.'); say('구매를 확정했습니다.', 'Purchase confirmed.'); $('a[href^="review-new"]', a)?.focus() }
    else if (h('grev')) { e.preventDefault(); say('구매를 확정한 뒤에 후기를 쓸 수 있어요.', 'You can write a review after confirming the purchase.') }
    else if (h('alog')) { atabs.forEach((x) => { x.setAttribute('aria-selected', false); x.tabIndex = -1; $('#' + x.getAttribute('aria-controls')).hidden = true }); const l = $('#ap-login'); l.hidden = false; $('.aph [data-atab]').hidden = true; $('.apb')?.scrollTo(0, 0); $('.sn-k', l).focus() }
    else if (d.atab) { const t = $('#at-' + d.atab); if (t) { const l = $('#ap-login'); if (l) l.hidden = true; const n = $('.aph [data-atab]'); if (n) n.hidden = false; atab(t, 1) } }
    else if (h('heart')) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); say(on ? '찜했습니다.' : '찜을 풀었습니다.', on ? 'Saved.' : 'Removed from saved.') }
    else if (h('abye')) $('#abye').showModal();
    else if (h('abyego')) { b.closest('dialog').close(); say('디자인 시안이라 탈퇴되지 않았습니다.', 'This is a design draft. Your account was not deleted.') }
  });
  document.addEventListener('change', (e) => {
    const i = e.target; if (!i.matches?.('[data-gsel],[data-gall]')) return; const c = cart();
    if (i.matches('[data-gall]')) c.forEach((x) => { if (!sold(x.k)) x.off = !i.checked }); else c[i.dataset.gsel].off = !i.checked;
    saveCart(c); drawCart(); (i.matches('[data-gall]') ? $('[data-gall]') : $(`[data-gsel="${i.dataset.gsel}"]`))?.focus();
  });
  $$('[data-grf]').forEach((f) => { f.onsubmit = (e) => { e.preventDefault(); if (!check(f)) return; const k = f.id.slice(3), t = $(`[data-gref="${k}"]`); f.outerHTML = `<p class="note ok_" tabindex="-1" id="rfd-${k}">${ic('check')}<span>${T('신청했습니다. 판매 업체가 확인하고 답합니다. (디자인 시안이라 실제로 보내지 않았습니다)', 'Request sent. The seller will check it and reply. (Design draft: nothing was sent)')}</span></p>`; t.outerHTML = `<span class="gpl">${T('교환 · 환불 신청함', 'Requested')}</span>`; $('#rfd-' + k).focus() } });
  drawCart(); badge();
  addEventListener('storage', () => { badge(); drawCart() });
  addEventListener('pageshow', (e) => { if (e.persisted) { badge(); drawCart(); drawPay() } });
})();
