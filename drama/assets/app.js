/* 그장면 시안 — 토글 · 작품 고르기 · 장바구니. 서버로 보내는 것은 없다. */
(() => {
  const G = window.GJ, R = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } }, set(k, v) { try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)) } catch { } } };
  const en = () => R.dataset.lang === 'en';
  const T = (ko, e) => `<span lang="ko">${ko}</span><span lang="en">${e}</span>`;
  const won = (n) => { const s = n.toLocaleString('ko-KR'); return T(`${s}원`, `₩${s}`) };
  const ic = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const nm = (k) => T(G.items[k].ko, G.items[k].en);
  const br = (k) => T(...G.brands[G.items[k].brand]);
  const ph = (k, c = 'pr') => `<span class="ph ${c}" role="img" aria-label="${en() ? G.items[k].en + ', image coming soon' : G.items[k].ko + ', 이미지 준비 중'}"><b aria-hidden="true">${T('이미지 준비 중', 'Image coming soon')}</b><span class="d" aria-hidden="true">${nm(k)}</span></span>`;
  const SHIP = 3000;

  /* 언어와 밝기 */
  const paint = () => {
    const l = R.dataset.lang; R.lang = l;
    for (const a of ['aria-label', 'placeholder']) $$(`[data-${a}-${l}]`).forEach((e) => e.setAttribute(a, e.getAttribute(`data-${a}-${l}`)));
    $$('option[data-ko]').forEach((e) => { e.textContent = e.dataset[l] });
    document.title = document.body.dataset[l === 'en' ? 'titleEn' : 'titleKo'];
    $$('[data-lang-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.langTo === l));
    $$('[data-theme-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.themeTo === R.dataset.theme));
    $$('.th-l').forEach((e) => { e.hidden = R.dataset.theme !== 'light' }); $$('.th-d').forEach((e) => { e.hidden = R.dataset.theme !== 'dark' });
  };
  const lang = (v) => { R.dataset.lang = v; store.set('gj-lang', v); paint(); draw() };
  const theme = (v) => { R.dataset.theme = v; store.set('gj-theme', v); paint() };
  /* 주소로 받은 말 · 밝기 · 색은 이미 담아 두었으니 주소에서 지운다(새로 고칠 때 고른 것이 되돌아가지 않게) */
  { const u = new URL(location.href); ['theme', 'lang', 'point'].forEach((k) => u.searchParams.delete(k)); if (u.href !== location.href) history.replaceState(null, '', u) }

  /* 알림 */
  let tid; const toast = (h) => { const e = $('.toast'); e.innerHTML = h; e.classList.add('on'); clearTimeout(tid); tid = setTimeout(() => e.classList.remove('on'), 4200) };

  /* 장바구니 = [{k, o:[ko,en], q}] */
  const cart = () => store.get('gj-cart', []).filter((x) => G.items[x.k]);
  const buy = () => { if (!$('#pay') || !new URLSearchParams(location.search).has('buy')) return null; try { return (JSON.parse(sessionStorage.getItem('gj-buy')) || []).filter((x) => G.items[x.k]) } catch { return [] } };
  const save = (c) => { store.set('gj-cart', c); badge() };
  const badge = () => { const n = cart().reduce((a, x) => a + x.q, 0); $$('[data-count]').forEach((e) => { e.textContent = n || '' }) };
  const add = (k, o, q = 1) => { const c = cart(), f = c.find((x) => x.k === k && (x.o?.[0] || '') === (o?.[0] || '')); f ? f.q = Math.min(99, f.q + q) : c.push({ k, o, q }); save(c) };
  const sums = (c) => { const g = c.reduce((a, x) => a + G.items[x.k].price * x.q, 0), b = new Set(c.map((x) => G.items[x.k].brand)).size; return { n: c.reduce((a, x) => a + x.q, 0), g, b, s: b * SHIP, t: g + b * SHIP } };
  const kv = (s, paid) => `<dl class="kv"><div><dt>${T(`물건 ${s.n}개`, `${s.n} item${s.n > 1 ? 's' : ''}`)}</dt><dd class="num">${won(s.g)}</dd></div><div><dt>${T(`배송비, 브랜드 ${s.b}곳 (예시)`, `Shipping, ${s.b} brand${s.b > 1 ? 's' : ''} (example)`)}</dt><dd class="num">${won(s.s)}</dd></div><div class="all"><dt>${paid ? T('낸 금액', 'Paid') : T('낼 금액', 'Total')}</dt><dd class="num">${won(s.t)}</dd></div></dl>`;
  const step = (q, i) => `<div class="st sml"><button type="button" data-ci="${i}" data-d="-1"${q < 2 ? ' disabled' : ''} aria-label="${en() ? 'One less' : '하나 빼기'}">${ic('minus')}</button><output class="num">${q}</output><button type="button" data-ci="${i}" data-d="1" aria-label="${en() ? 'One more' : '하나 더하기'}">${ic('plus')}</button></div>`;

  function draw() {
    const c = buy() || cart(), s = sums(c), box = $('#cart'), sum = $('#sum'), done = $('#done');
    if (box) {
      if (!c.length) box.className = 'emp', box.innerHTML = `<p class="lead">${T('아직 담은 물건이 없습니다. 보고 있는 드라마부터 골라 보세요.', 'Nothing here yet. Start with a show you are watching.')}</p><a class="bn pt" href="index.html">${T('드라마 고르러 가기', 'Pick a show')}</a>`;
      else {
        box.className = 'two-c'; const bs = [...new Set(c.map((x) => G.items[x.k].brand))];
        box.innerHTML = `<div>${bs.map((b) => `<section class="cg"><div class="h"><h2>${T(...G.brands[b])}</h2><span class="sub">${T('배송비 3,000원 (예시)', 'Shipping ₩3,000 (example)')}</span></div>${c.map((x, i) => G.items[x.k].brand !== b ? '' : `<div class="ci"><span class="ph_">${ph(x.k)}</span><a class="nm_" href="item-${x.k}.html"><b>${nm(x.k)}</b><span class="sub">${T(`${G.dramas[G.items[x.k].drama].ko}, ${G.items[x.k].wko}`, `${G.dramas[G.items[x.k].drama].en}, ${G.items[x.k].wen}`)}</span>${x.o ? `<br>${T(...x.o)}` : ''}</a>${step(x.q, i)}<span class="p num">${won(G.items[x.k].price * x.q)}</span><button type="button" class="sq rm" data-rm="${i}" aria-label="${en() ? 'Remove ' + G.items[x.k].en : G.items[x.k].ko + ' 빼기'}">${ic('x')}</button></div>`).join('')}</section>`).join('')}</div><aside class="box"><h2>${T('주문할 물건', 'Order summary')}</h2>${kv(s)}<a class="bn pt lg" href="checkout.html">${T('주문하기', 'Check out')}</a><p class="sub">${T('물건은 브랜드마다 따로 옵니다.', 'Each brand ships its items separately.')}</p></aside>`;
      }
      const has = new Set(c.map((x) => x.k)), m = [...new Set(G.scenes.filter((l) => l.some((k) => has.has(k))).flat())].filter((k) => !has.has(k)).slice(0, 6);
      $('#also').hidden = !m.length; $('#mates').innerHTML = m.map((k) => `<li><a class="cd tall" href="item-${k}.html">${ph(k)}<span class="tx"><b>${nm(k)}</b><span class="num">${won(G.items[k].price)}</span><span class="sub">${T(G.items[k].wko, G.items[k].wen)}</span></span></a></li>`).join('');
    }
    const list = (a) => a.map((x) => `<div class="oi">${ph(x.k, '')}<div><b>${nm(x.k)}</b><span class="sub">${x.o ? T(...x.o) : br(x.k)}${x.q > 1 ? T(`, ${x.q}개`, `, ×${x.q}`) : ''}</span></div><span class="num">${won(G.items[x.k].price * x.q)}</span></div>`).join('');
    if (sum) { $('#pay').hidden = !c.length; $('#none').hidden = !!c.length; if (c.length) sum.innerHTML = `<h2>${T(`주문할 물건 ${s.n}개`, `${s.n} item${s.n > 1 ? 's' : ''}`)}</h2><div>${list(c)}</div>${kv(s)}<button class="bn pt lg">${T(`${s.t.toLocaleString('ko-KR')}원 결제하기`, `Pay ₩${s.t.toLocaleString('ko-KR')}`)}</button><p class="sub">${T('디자인 시안이라 돈이 나가지 않습니다.', 'This is a design draft. You will not be charged.')}</p>` }
    if (done) {
      let o = []; try { o = JSON.parse(sessionStorage.getItem('gj-order')) || [] } catch { }
      $('#dn').hidden = !o.length; if (!o.length) { $('#dh').innerHTML = T('보여 드릴 주문이 없습니다', 'There is no order to show'); done.className = 'emp'; done.innerHTML = `<a class="bn pt" href="index.html">${T('드라마 고르러 가기', 'Pick a show')}</a>`; return }
      const os = sums(o); done.className = 'two-c';
      done.innerHTML = `<div>${o.map((x) => `<section class="sh"><div class="oi">${ph(x.k)}<div><b>${nm(x.k)}</b><span class="sub">${br(x.k)}${x.o ? T(', ' + x.o[0], ', ' + x.o[1]) : ''}${x.q > 1 ? T(`, ${x.q}개`, `, ×${x.q}`) : ''}</span></div><span class="num"><b>${won(G.items[x.k].price * x.q)}</b></span></div><ol class="steps"><li class="on" aria-current="step">${T('주문 받음', 'Received')}</li><li>${T('보낼 준비', 'Packing')}</li><li>${T('배송 중', 'On its way')}</li><li>${T('도착', 'Delivered')}</li></ol></section>`).join('')}</div><aside class="box"><p class="note">${ic('alert')}<span>${T('디자인 시안이라 실제로 주문되지 않았고 돈도 나가지 않았습니다.', 'This is a design draft. No order was placed and nothing was charged.')}</span></p>${kv(os, 1)}<a class="bn pt lg" href="index.html">${T('더 둘러보기', 'Keep browsing')}</a></aside>`;
    }
  }

  /* 칸 살피기 */
  const bad = (i) => { const w = i.closest('.fd,.ck'), b = !i.checkValidity(); w?.classList.toggle('bad', b); i.setAttribute('aria-invalid', b); return b };
  const check = (f) => { const l = $$('input[required],input[pattern],input[type=email]', f).filter(bad); l[0]?.focus(); return !l.length };

  /* 탭 묶음(화살표 키) */
  const tabs = (w, on) => { const l = $$('[role=tab]', w); const go = (b, f) => { l.forEach((x) => { const y = x === b; x.setAttribute('aria-selected', y); x.tabIndex = y ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !y }); if (f) b.focus(); on?.(b) }; l.forEach((b, i) => { b.onclick = () => go(b); b.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); go(l[(i + d + l.length) % l.length], 1) } } }); return go };
  const wall = $('.wall'); if (wall) tabs(wall, (b) => b.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
  const as = $('.as'); if (as) { const go = tabs(as, (b) => { const r = b.id.slice(3); $$('[data-for]').forEach((e) => { e.hidden = e.dataset.for !== r }) }); const b = $('#as-' + (new URLSearchParams(location.search).get('as') || 'brand')); if (b) go(b) }

  /* 물건 거르기 */
  const grid = $('#grid'); let all = false, cat = '', brand = '';
  const sift = () => {
    let n = 0; $$('li', grid).forEach((li) => { const a = li.firstElementChild, ok = (!cat || a.dataset.cat === cat) && (!brand || a.dataset.brand === brand); li.hidden = !ok || (!all && !cat && !brand && n >= 12); if (ok) n++ });
    $$('[data-cat]', $('#items .tabs')).forEach((b) => b.setAttribute('aria-pressed', !brand && b.dataset.cat === cat)); const bt = $('[data-brandtab]'); bt.hidden = !brand; bt.setAttribute('aria-pressed', !!brand); if (brand) bt.innerHTML = `${T(...G.brands[brand])} ${n}`; $('#all').hidden = all || !!cat || !!brand;
  };

  /* 찾기 */
  const q = $('#q'), hits = $('#hits');
  const find = () => {
    const v = q.value.trim().toLowerCase(), L = [...Object.entries(G.dramas).map(([k, d]) => [d.ko + ' ' + d.en, `drama-${k}.html`, T(d.ko, d.en), T('드라마', 'Show')]), ...Object.entries(G.items).map(([k, x]) => [`${x.ko} ${x.en} ${G.brands[x.brand].join(' ')} ${G.dramas[x.drama].ko} ${G.dramas[x.drama].en} ${x.wko} ${x.wen}`, `item-${k}.html`, nm(k), won(x.price)])];
    const m = L.filter((x) => !v || v.split(/\s+/).every((w) => x[0].toLowerCase().includes(w))).slice(0, v ? 30 : 4);
    hits.innerHTML = m.length ? m.map((x) => `<li><a href="${x[1]}"><b>${x[2]}</b><span class="sub num">${x[3]}</span></a></li>`).join('') : `<li><p>${T('찾는 이름이 없습니다. 드라마나 인물 이름으로 찾아보세요.', 'No match. Try a show or a character name.')}</p></li>`;
  };
  q.oninput = find;
  const open = (id) => { $$('dialog[open]').forEach((d) => d.close()); $('#' + id).showModal(); if (id === 'find') { q.value = ''; find(); q.focus() } };
  $$('dialog').forEach((d) => { d.onclick = (e) => { if (e.target === d) d.close() } });

  /* 물건 넘기기 */
  const rails = $$('.rail').map((r) => { const w = r.closest('.who'), b = $$('[data-rail]', w), f = () => { if (b[0]) { b[0].parentElement.hidden = r.scrollWidth <= r.clientWidth + 4; b[0].disabled = r.scrollLeft < 4; b[1].disabled = r.scrollLeft + r.clientWidth > r.scrollWidth - 4 } }; r.addEventListener('scroll', f, { passive: true }); new ResizeObserver(f).observe(r); return f });

  /* 제작사 화면 */
  const ans = {}; const prog = () => {
    const p = $('#prog'); if (!p) return; const left = 2 - Object.keys(ans).length, ok = 11 + Object.values(ans).filter((x) => x === 'y').length, no = Object.values(ans).filter((x) => x === 'n').length;
    p.innerHTML = left ? T(`PPL 13가지 가운데 ${11 + 2 - left}가지를 확인했습니다. ${left}가지가 남았습니다.`, `${13 - left} of 13 items checked, ${left} to go.`) : T(`PPL 13가지를 모두 확인했습니다.${no ? ` ${no}가지는 손님에게 보이지 않습니다.` : ''}`, `All 13 items checked.${no ? ` ${no} will stay hidden from shoppers.` : ''}`);
    $$('.pb i').forEach((e, i) => e.classList.toggle('on', i < 13 - left)); $$('[data-left]').forEach((e) => { e.textContent = left || (e.classList.contains('cnt') ? '' : '0') });
    $('#sched').classList.toggle('pt', !left);
    $$('[data-req]').forEach((a) => { const k = a.dataset.req, v = ans[k]; $('.bs', a).hidden = !!v; const r = $('.res', a); r.hidden = !v; if (v) r.innerHTML = `${ic(v === 'y' ? 'check' : 'x')}${v === 'y' ? T('확인했습니다', 'Confirmed') : T('아니라고 알렸습니다', 'Declined')}<button type="button" data-undo>${T('되돌리기', 'Undo')}</button>`; const st = $(`[data-row=${k}] [data-st]`); st.innerHTML = v ? `<span class="sts">${ic(v === 'y' ? 'check' : 'x')}${v === 'y' ? T('확인 끝', 'Done') : T('아님', 'Not a match')}</span>` : `<span class="sts do">${ic('alert')}${T('확인할 것', 'To do')}</span>` });
  };

  /* 누르는 것 */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, h = (n) => b.hasAttribute('data-' + n);
    if (b.matches('dialog a')) b.closest('dialog').close();
    if (d.langTo) lang(d.langTo); else if (h('lang-flip')) lang(en() ? 'ko' : 'en');
    else if (d.themeTo) theme(d.themeTo); else if (h('theme-flip')) theme(R.dataset.theme === 'dark' ? 'light' : 'dark');
    else if (d.open) open(d.open); else if (h('close')) b.closest('dialog').close();
    else if (h('soon')) toast(T('아직 준비 중입니다.', 'Not ready yet.'));
    else if (d.add) { add(d.add); toast(`<span>${T('장바구니에 담았습니다.', 'Added to your cart.')}</span><a href="cart.html">${T('장바구니 보기', 'View cart')}</a>`) }
    else if (h('cart') || h('buy')) { const k = $('[data-item]').dataset.item, o = $$('.op input:checked'), opt = o.length ? [o.map((x) => x.dataset.ko).join(', '), o.map((x) => x.dataset.en).join(', ')] : undefined; const n = +$('[data-qty] output').textContent; if (h('buy')) { try { sessionStorage.setItem('gj-buy', JSON.stringify([{ k, o: opt, q: n }])) } catch { add(k, opt, n) } location.href = 'checkout.html?buy' } else { add(k, opt, n); toast(`<span>${T('장바구니에 담았습니다.', 'Added to your cart.')}</span><a href="cart.html">${T('장바구니 보기', 'View cart')}</a>`) } }
    else if (d.q) { const o = $('[data-qty] output'), n = Math.max(1, Math.min(99, +o.textContent + +d.q)); o.textContent = n; $('[data-q="-1"]').disabled = n < 2 }
    else if (h('shot')) { $$('[data-shot]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const m = $('#shot'); $('.d', m).innerHTML = T(d.ko, d.en); m.setAttribute('data-aria-label-ko', d.ko + ', 이미지 준비 중'); m.setAttribute('data-aria-label-en', d.en + ', image coming soon'); m.setAttribute('aria-label', m.getAttribute('data-aria-label-' + R.dataset.lang)); $('#shot').classList.toggle('b2', $$('[data-shot]').indexOf(b) % 2 === 1) }
    else if (d.ci) { const c = cart(); c[d.ci].q = Math.max(1, Math.min(99, c[d.ci].q + +d.d)); save(c); draw(); const g = $(`[data-ci="${d.ci}"][data-d="${d.d}"]`); (g?.disabled ? $(`[data-ci="${d.ci}"][data-d="1"]`) : g)?.focus() }
    else if (d.rm) { const c = cart(), x = c.splice(+d.rm, 1)[0]; save(c); draw(); const r = $$('[data-rm]'), f = r[Math.min(+d.rm, r.length - 1)] || $('#cart a'); f?.focus(); toast(T('장바구니에서 뺐습니다.', 'Removed from your cart.')) }
    else if (h('cat') && b.closest('.tabs')) { cat = d.cat; brand = ''; sift() }
    else if (d.brand && b.matches('.br')) { brand = d.brand; cat = ''; sift(); $('#items').scrollIntoView() }
    else if (b.id === 'all') { all = true; sift() }
    else if (d.bell) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); toast(on ? T('방송이 끝나면 알려 드립니다. (시안이라 실제로 가지는 않습니다)', 'We will let you know after it airs. (Draft: no message is sent)') : T('알림을 껐습니다.', 'Notification off.')) }
    else if (d.rail) { const r = $('.rail', b.closest('.who')); r.scrollBy({ left: d.rail * r.clientWidth * .7, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }
    else if (d.ep) { const n = $('[data-eps]'), on = d.ep === n.dataset.eps; $$('[data-ep]').forEach((x) => x.setAttribute('aria-pressed', x === b)); n.hidden = !on; $('[data-wait]').hidden = on }
    else if (h('more')) { b.previousElementSibling.hidden = false; b.hidden = true; $('a', b.previousElementSibling).focus() }
    else if (h('eye')) { const i = b.previousElementSibling; i.type = i.type === 'password' ? 'text' : 'password'; b.setAttribute('aria-pressed', i.type === 'text') }
    else if (d.as && b.closest('#las')) { $$('[data-as]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#peek').hidden = d.as !== 'producer' }
    else if (h('yes') || h('no')) { const a = b.closest('[data-req]'); ans[a.dataset.req] = h('yes') ? 'y' : 'n'; prog(); $('[data-undo]', a).focus() }
    else if (h('undo')) { const a = b.closest('[data-req]'); delete ans[a.dataset.req]; prog(); $('[data-yes]', a).focus() }
    else if (d.go) $('#' + d.go).scrollIntoView();
    else if (b.id === 'rows7') { $$('.tb .tr').forEach((x) => { x.hidden = false }); b.hidden = true }
    else if (b.id === 'sched') toast(Object.keys(ans).length < 2 ? T('먼저 남은 물건을 확인해 주세요.', 'Please check the remaining items first.') : T('4화 공개를 예약했습니다. (시안이라 저장되지 않습니다)', 'Ep. 4 is scheduled. (Draft: nothing is saved)'));
  });
  $$('[data-form]').forEach((f) => { f.onsubmit = (e) => { e.preventDefault(); if (!check(f)) return; const n = $('[data-note]', f); n.hidden = false; n.focus() } });
  document.addEventListener('input', (e) => { const w = e.target.closest?.('.bad'); if (w && e.target.checkValidity()) { w.classList.remove('bad'); e.target.removeAttribute('aria-invalid') } });
  const pay = $('#pay'); if (pay) pay.onsubmit = (e) => { e.preventDefault(); if (!check(pay)) return; try { sessionStorage.setItem('gj-order', JSON.stringify(buy() || cart())); if (buy()) sessionStorage.removeItem('gj-buy') } catch { } if (!new URLSearchParams(location.search).has('buy')) save([]); location.href = 'done.html' };
  $$('[name=when]').forEach((r) => { r.onchange = () => { $('#when2').hidden = r.value !== '2' } });
  if ($('#las')) { const w = new URLSearchParams(location.search).get('as'), b = w && $(`#las [data-as=${CSS.escape(w)}]`); b?.click() }
  addEventListener('storage', () => { badge(); draw() }); addEventListener('pageshow', (e) => { if (e.persisted) { badge(); draw() } });

  paint(); badge(); draw(); prog();
})();
