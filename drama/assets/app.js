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
  const ph = (k, c = 'pr') => `<span class="ph has ${c}" role="img" aria-label="${en() ? G.items[k].en + '' : G.items[k].ko + ''}"><img src="img/${k}.jpg" alt="" decoding="async"></span>`;
  const SHIP = G.ship;
  const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? a : b) };
  const num = (n) => n.toLocaleString('ko-KR');
  const placed = () => { try { return (JSON.parse(sessionStorage.getItem('gj-order')) || []).filter((x) => G.items[x.k]) } catch { return [] } };

  /* 로그인한 듯 보이는 것 = 이 탭에서만 */
  const signed = (v) => { try { v ? sessionStorage.setItem('gj-in', '1') : sessionStorage.removeItem('gj-in') } catch { } };
  if (document.body.classList.contains('my')) signed(1);

  /* 언어와 밝기 */
  const paint = () => {
    const l = R.dataset.lang; R.lang = l;
    for (const a of ['aria-label', 'placeholder']) $$(`[data-${a}-${l}]`).forEach((e) => e.setAttribute(a, e.getAttribute(`data-${a}-${l}`)));
    $$('option[data-ko]').forEach((e) => { e.textContent = e.dataset[l] });
    $$('[data-val-ko]').forEach((e) => { if (!e.dataset.ed) e.value = e.dataset[l === 'en' ? 'valEn' : 'valKo'] });
    document.title = document.body.dataset[l === 'en' ? 'titleEn' : 'titleKo'];
    $$('[data-lang-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.langTo === l));
    $$('[data-theme-to]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.themeTo === R.dataset.theme));
    $$('.th-l').forEach((e) => { e.hidden = R.dataset.theme !== 'light' }); $$('.th-d').forEach((e) => { e.hidden = R.dataset.theme !== 'dark' });
  };
  const live_ = []; // 말을 바꾸면 다시 그릴 것(새 쪽의 미리 보기)
  const lang = (v) => { R.dataset.lang = v; store.set('gj-lang', v); paint(); draw(); side(); live_.forEach((f) => f()) };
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
      const o = placed();
      $('#dn').hidden = !o.length; if (!o.length) { $('#dh').innerHTML = T('보여 드릴 주문이 없습니다', 'There is no order to show'); done.className = 'emp'; done.innerHTML = `<a class="bn pt" href="index.html">${T('드라마 고르러 가기', 'Pick a show')}</a>`; return }
      const os = sums(o); done.className = 'two-c';
      done.innerHTML = `<div>${o.map((x) => `<section class="sh"><div class="oi">${ph(x.k)}<div><b>${nm(x.k)}</b><span class="sub">${br(x.k)}${x.o ? T(', ' + x.o[0], ', ' + x.o[1]) : ''}${x.q > 1 ? T(`, ${x.q}개`, `, ×${x.q}`) : ''}</span></div><span class="num"><b>${won(G.items[x.k].price * x.q)}</b></span></div><ol class="steps"><li class="on" aria-current="step">${T('주문 받음', 'Received')}</li><li>${T('보낼 준비', 'Packing')}</li><li>${T('배송 중', 'On its way')}</li><li>${T('도착', 'Delivered')}</li></ol></section>`).join('')}</div><aside class="box"><p class="note">${ic('alert')}<span>${T('디자인 시안이라 실제로 주문되지 않았고 돈도 나가지 않았습니다.', 'This is a design draft. No order was placed and nothing was charged.')}</span></p>${kv(os, 1)}<a class="bn pt lg" href="index.html">${T('더 둘러보기', 'Keep browsing')}</a><a class="bn" href="ask.html">${T('1:1 문의', 'Contact us')}</a></aside>`;
    }
    const nw = $('#new'); if (nw) {
      const o = placed(), f = sums(o), [dk, de] = G.fresh.date; nw.hidden = !o.length;
      if (o.length) nw.innerHTML = `<div class="od_h"><h2>${T(`${dk}에 주문`, `Ordered on ${de}`)}</h2><div><p class="sub">${T(`주문 번호 ${G.fresh.no} (예시)`, `Order no. ${G.fresh.no} (example)`)}</p><p class="al num">${T(`모두 ${num(f.t)}원 (배송비 ${num(f.s)}원 포함, 예시)`, `₩${num(f.t)} in total (₩${num(f.s)} shipping included, example)`)}</p></div></div>` + o.map((x) => { const g = G.items[x.k], d = G.dramas[g.drama], b = G.brands[g.brand]; return `<article class="od"><span class="ph_">${ph(x.k)}</span><div class="m"><a class="nm_" href="item-${x.k}.html"><h3>${nm(x.k)}</h3><span class="sub">${T(`${d.ko} ${d.ep}화, ${g.wko}`, `${d.en} Ep. ${d.ep}, ${g.wen}`)}</span><span class="sub">${T([b[0], x.o?.[0], `${x.q}개`].filter(Boolean).join(', '), [b[1], x.o?.[1], `qty ${x.q}`].filter(Boolean).join(', '))}</span></a><p class="st_">${T('주문을 받았습니다', 'We have your order')}</p><ol class="steps"><li class="on" aria-current="step">${T('주문 받음', 'Received')}</li><li>${T('보낼 준비', 'Packing')}</li><li>${T('배송 중', 'On its way')}</li><li>${T('도착', 'Delivered')}</li></ol></div><div class="e"><p class="pr_ num">${won(g.price * x.q)}</p><div class="ac"><button type="button" class="bn" data-cancel="${x.k}" data-n="${x.q}" data-ship="${o.filter((y) => G.items[y.k].brand === g.brand).length > 1 ? 0 : SHIP}">${T('이 물건 취소', 'Cancel this item')}</button></div></div></article>` }).join('');
      gone.forEach((i) => drop($$('.od', nw)[i]));
    }
  }

  /* 물건 취소 = 이 화면에서만 바뀐다 */
  let cut; const gone = new Set();
  const drop = (a) => { const b = a && $('[data-cancel]', a); if (!b) return; const v = num(G.items[b.dataset.cancel].price * b.dataset.n + +b.dataset.ship); $('.st_', a).innerHTML = T('취소했습니다', 'Cancelled'); $('.steps', a)?.remove(); $('.ac', a).outerHTML = `<p class="nt sub">${T(`${v}원을 결제하신 방법으로 돌려드립니다&nbsp;(예시)`, `₩${v} goes back to your original payment method&nbsp;(example)`)}</p>` };
  const askCut = (b) => {
    const { cancel: k, n, ship } = b.dataset, g = G.items[k], [bk, be] = G.brands[g.brand], v = num(g.price * n + +ship); cut = b.closest('.od');
    $('#cx-t').innerHTML = T(`${jo(g.ko, '을', '를')} 취소할까요`, `Cancel the ${g.en[0].toLowerCase() + g.en.slice(1)}?`);
    $('#cx-b').innerHTML = `<div class="cx_p"><i></i><div><b>${nm(k)}</b><span class="sub">${T(`${bk}, ${n}개`, `${be}, qty ${n}`)}</span><b class="num">${won(g.price * n)}</b></div></div><p>${T(`${jo(bk, '이', '가')} 아직 보내지 않아 바로 취소됩니다. ${+ship ? '배송비까지 ' : ''}${v}원을 결제하신 방법으로 돌려드립니다&nbsp;(예시)`, `${be} has not shipped it yet, so it is cancelled right away. ₩${v}${+ship ? ', shipping included,' : ''} goes back to your original payment method&nbsp;(example)`)}</p>${$$('.od', cut.parentElement).length > 1 ? `<p class="sub">${T('함께 주문한 다른 물건은 예정대로 보냅니다.', 'The other items in this order ship as planned.')}</p>` : ''}`;
    $('#cx-b i').replaceWith($('.ph', cut).cloneNode(true)); open('cancel');
  };

  /* 칸 살피기 */
  const bad = (i) => { const w = i.closest('.fd,.ck'), b = !i.checkValidity(); w?.classList.toggle('bad', b); i.setAttribute('aria-invalid', b); return b };
  const check = (f) => { const l = $$('input[required],input[pattern],input[type=email],textarea[required]', f).filter(bad); l[0]?.focus(); return !l.length };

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

  /* 교환, 환불 = 방법(way)과 이유(why)에 맞는 글만 보인다. 적은 글은 담아 두지 않고 고른 둘만 이 탭에 둔다 */
  const vary = (way, why) => $$('[data-way],[data-why]').forEach((e) => { const { way: a, why: b } = e.dataset; e.hidden = !!((a && a !== way) || (b && !b.split(' ').includes(why))) });
  const rf = $('#ret'); if (rf) {
    const ta = $('#r-t'), got = (n) => $(`[name=${n}]:checked`, rf);
    const sync = () => { const y = got('why'); vary(got('way').value, y.value); ta.required = y.value === 'other'; ta.setAttribute('data-placeholder-ko', y.dataset.hko); ta.setAttribute('data-placeholder-en', y.dataset.hen); ta.placeholder = en() ? y.dataset.hen : y.dataset.hko; if (!ta.required) { ta.closest('.fd').classList.remove('bad'); ta.removeAttribute('aria-invalid') } };
    rf.onchange = (e) => { if (e.target.type !== 'radio') return; sync(); $('#say').textContent = $$('.all', rf).find((x) => x.offsetParent).innerText };
    rf.onsubmit = (e) => { e.preventDefault(); ta.value = ta.value.trim(); if (!check(rf)) return; try { sessionStorage.setItem('gj-return', JSON.stringify([got('way').value, got('why').value])) } catch { } location.href = 'returns.html' };
    addEventListener('pageshow', sync);
  }
  if ($('#now')) { let r; try { r = JSON.parse(sessionStorage.getItem('gj-return')) } catch { } if (r && ['refund', 'swap'].includes(r[0]) && ['mind', 'size', 'broken', 'wrong', 'other'].includes(r[1])) vary(...r) }

  /* 1:1 문의 = 적은 글은 이 화면에만 더하고 담아 두거나 보내지 않는다 */
  const af = $('#inq'); if (af) {
    const sel = $('#a-k'), no = $('[name=a-n]'), ta = $('#a-t'), [brandTo, siteTo] = $$('[name=to]'), w = new URLSearchParams(location.search).get('item');
    if ([...sel.options].some((o) => o.value === w)) sel.value = w;
    const set = () => { $$('[data-pk]').forEach((e) => { e.hidden = e.dataset.pk !== sel.value }); $('.pi_').classList.toggle('off', no.checked); sel.disabled = brandTo.disabled = no.checked; if (no.checked) siteTo.checked = true };
    sel.onchange = set; no.onchange = () => { if (!no.checked) brandTo.checked = true; set() }; addEventListener('pageshow', set);
    af.onsubmit = (e) => {
      e.preventDefault(); ta.value = ta.value.trim(); if (!check(af)) return; const g = G.items[sel.value], [dk, de] = G.fresh.date, c = document.createElement('article');
      c.className = 'qn'; c.tabIndex = -1; c.innerHTML = `<h3>${T('답을 기다리고 있습니다', 'Waiting for an answer')}</h3><p class="sub">${no.checked ? T(`물건과 상관없는 문의, ${dk}`, `Not about an item, ${de}`) : T(`${g.ko}, ${dk}`, `${g.en}, ${de}`)}</p><p class="q"></p>`;
      $('.q', c).textContent = ta.value; $('#past').prepend(c); ta.value = ''; c.focus();
    };
  }

  /* 폰의 내 화면 길 = 고른 곳이 보이고 앞 탭의 끝이 걸치게 */
  const side = () => { const n = $('[data-my]'), a = n && $('[aria-current]', n); if (!a) return; n.scrollLeft = 0; if (n.scrollWidth > n.clientWidth && a.offsetLeft + a.offsetWidth + 90 > n.clientWidth) n.scrollLeft = a.offsetLeft - 75 };

  const bellOn = () => T('방송이 끝나면 알려 드립니다. (시안이라 실제로 가지는 않습니다)', 'We will let you know after it airs. (Draft: no message is sent)'), bellOff = () => T('알림을 껐습니다.', 'Notification off.');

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
    else if (h('shot')) { $$('[data-shot]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const m = $('#shot'); m.innerHTML = $('.ph', b).innerHTML; m.setAttribute('data-aria-label-ko', d.ko + ''); m.setAttribute('data-aria-label-en', d.en + ''); m.setAttribute('aria-label', m.getAttribute('data-aria-label-' + R.dataset.lang)); $('#shot').classList.toggle('b2', $$('[data-shot]').indexOf(b) % 2 === 1) }
    else if (d.ci) { const c = cart(); c[d.ci].q = Math.max(1, Math.min(99, c[d.ci].q + +d.d)); save(c); draw(); const g = $(`[data-ci="${d.ci}"][data-d="${d.d}"]`); (g?.disabled ? $(`[data-ci="${d.ci}"][data-d="1"]`) : g)?.focus() }
    else if (d.rm) { const c = cart(), x = c.splice(+d.rm, 1)[0]; save(c); draw(); const r = $$('[data-rm]'), f = r[Math.min(+d.rm, r.length - 1)] || $('#cart a'); f?.focus(); toast(T('장바구니에서 뺐습니다.', 'Removed from your cart.')) }
    else if (h('cat') && b.closest('.tabs')) { cat = d.cat; brand = ''; sift() }
    else if (d.brand && b.matches('.br')) { brand = d.brand; cat = ''; sift(); $('#items').scrollIntoView() }
    else if (b.id === 'all') { all = true; sift() }
    else if (d.bell) { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); toast(on ? bellOn() : bellOff()) }
    else if (h('off')) { const on = d.off === '1'; b.dataset.off = on ? 0 : 1; b.firstElementChild.innerHTML = on ? T('알림 끄기', 'Turn off') : T('알림 받기', 'Notify me'); toast(on ? bellOn() : bellOff()) }
    else if (h('out')) { signed(0); location.href = 'index.html' }
    else if (d.cancel) askCut(b);
    else if (h('gone')) { const s = $('.st_', cut), w = cut.parentElement; b.closest('dialog').close(); if (w.id === 'new') gone.add($$('.od', w).indexOf(cut)); drop(cut); s.tabIndex = -1; s.focus() }
    else if (h('drop')) { const w = b.closest('.ups'); b.closest('.pho').replaceWith($('#up').content.cloneNode(true)); $('button', w).focus() }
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
  $$('[data-form]').forEach((f) => { f.onsubmit = (e) => { e.preventDefault(); if (!check(f)) return; if (f.matches('[data-login]') && $('#las [data-as=shopper]').getAttribute('aria-pressed') === 'true') { signed(1); location.href = 'orders.html'; return } if (f.matches('[data-login]') && $('#las [data-as=brand]').getAttribute('aria-pressed') === 'true') { location.href = 'brand-inbox.html'; return } if (f.dataset.next) { location.href = f.dataset.next; return } const n = $('[data-note]', f); n.hidden = false; n.focus() } });
  document.addEventListener('input', (e) => { const w = e.target.closest?.('.bad'); if (w && e.target.checkValidity()) { w.classList.remove('bad'); e.target.removeAttribute('aria-invalid') } });
  const pay = $('#pay'); if (pay) pay.onsubmit = (e) => { e.preventDefault(); if (!check(pay)) return; try { sessionStorage.setItem('gj-order', JSON.stringify(buy() || cart())); if (buy()) sessionStorage.removeItem('gj-buy') } catch { } if (!new URLSearchParams(location.search).has('buy')) save([]); location.href = 'done.html' };
  $$('[name=when]').forEach((r) => { r.onchange = () => { $('#when2').hidden = r.value !== '2' } });
  if ($('#las')) { const w = new URLSearchParams(location.search).get('as'), b = w && $(`#las [data-as=${CSS.escape(w)}]`); b?.click() }
  addEventListener('storage', () => { badge(); draw() }); addEventListener('pageshow', (e) => { if (e.persisted) { badge(); draw() } });

  /* ── 16 ~ 22 새 쪽 · 바뀐 것은 이 화면에만 남고 담아 두거나 보내지 않는다 ── */
  const say = (ko, e) => toast(T(ko, e));
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  document.addEventListener('input', (e) => { if (e.target.dataset && 'valKo' in e.target.dataset) e.target.dataset.ed = 1 }, true);
  const on_ = {}; let after = () => { }; // data-이름 → 누를 때 할 일 · after = 누른 뒤 다시 그릴 것
  document.addEventListener('click', (e) => { const b = e.target.closest('button,a'); if (!b) { return } for (const k in on_) if (b.hasAttribute('data-' + k)) { on_[k](b, e); break } after() });

  /* 8-1 로그인한 손님의 주문서 = 저장된 받는 곳 · 적는 칸은 쓰지 않는다 */
  if ($('#pay') && R.dataset.in) $$('.gst input').forEach((i) => { i.disabled = true });
  on_.sv = () => { const l = $$('.sv_t'), i = l.findIndex((x) => !x.hidden), n = l[(i + 1) % l.length]; l.forEach((x) => { x.hidden = x !== n }); $('#o-note').selectedIndex = +n.dataset.n; say('받는 곳을 바꿨습니다.', 'Address changed.') };

  /* 10 내 주문 = 후기를 쓴 뒤 · 환불을 신청한 뒤 */
  if ($('.ods') && !$('#now')) {
    let r; try { r = JSON.parse(sessionStorage.getItem('gj-return')) } catch { }
    const a = $('.od a[href="return.html"]'); if (a && r && ['refund', 'swap'].includes(r[0])) { const o = a.closest('.od'); $('.st_', o).innerHTML = r[0] === 'refund' ? T('환불 중', 'Refund in progress') : T('교환 중', 'Exchange in progress'); $('.nt', o)?.remove(); a.outerHTML = `<a class="bn" href="returns.html">${T('진행 보기', 'See progress')}</a>` }
    try { if (sessionStorage.getItem('gj-review')) { const v = $('[data-rv]'); if (v) v.outerHTML = `<button type="button" class="bn" data-soon>${T('내 후기 보기', 'My review')}</button>` } } catch { }
  }

  /* 16 받는 곳 */
  const adl = $('#adl'); let adT;
  const setDef = (c) => $$('.adc', adl).forEach((x) => x.toggleAttribute('data-def', x === c));
  if (adl) {
    const af2 = $('#adf'), proto = $('.adc', adl).cloneNode(true), v = (id) => $('#' + id).value.trim();
    af2.onsubmit = (e) => {
      e.preventDefault(); $$('input:not([type=checkbox])', af2).forEach((i) => { i.value = i.value.trim() }); if (!check(af2)) return;
      const n = proto.cloneNode(true), o = $('#n-note').selectedOptions[0]; n.removeAttribute('data-def'); n.dataset.ad = 'new';
      $('[data-f=place]', n).textContent = v('n-place'); $('[data-f=name]', n).textContent = v('n-name'); $('[data-f=addr]', n).textContent = [v('n-addr'), v('n-unit')].filter(Boolean).join(', '); $('[data-f=tel]', n).textContent = v('n-tel'); $('[data-f=note]', n).innerHTML = T(o.dataset.ko, o.dataset.en); $$('[data-f=sr]', n).forEach((s) => { s.textContent = v('n-place') });
      adl.append(n); if ($('[name=n-def]', af2).checked) setDef(n); af2.reset(); n.focus(); say('새 받는 곳을 넣었습니다. (시안이라 이 화면에만 보입니다)', 'Address added. (Draft: it shows on this page only)');
    };
    af2.onreset = () => $$('.bad', af2).forEach((w) => { w.classList.remove('bad'); $('[aria-invalid]', w)?.removeAttribute('aria-invalid') });
  }
  on_.adel = (b) => { adT = b.closest('.adc'); $('#adel-n').innerHTML = $('[data-f=place]', adT).innerHTML; $('#adel-a').innerHTML = $('[data-f=addr]', adT).innerHTML; open('adel') };
  on_.adgo = (b) => { const d = adT.hasAttribute('data-def'), nx = adT.nextElementSibling || adT.previousElementSibling; adT.remove(); b.closest('dialog').close(); if (d && $('.adc', adl)) setDef($('.adc', adl)); (nx || $('#n-place')).focus(); say('지웠습니다.', 'Deleted.') };
  on_.adef = (b) => { const c = b.closest('.adc'); setDef(c); $('[data-adel]', c).focus(); say('기본으로 쓰는 곳을 바꿨습니다.', 'Default address changed.') };

  /* 17 내 정보 */
  const tr = $('#tel-r'); if (tr) {
    const f = $('#telf'), nw = $('#t-new'), ok = $('.ok_', f), ed = (o) => { f.hidden = !o; $('[data-ing]', tr).hidden = !o; $('[data-tel]', tr).hidden = o; tr.classList.toggle('ed', o) };
    f.onsubmit = (e) => { e.preventDefault(); nw.value = nw.value.trim(); if (!check(f)) return; $('#tel-v').textContent = nw.value; ed(false); $('[data-tel]', tr).focus(); say('휴대폰 번호를 바꿨습니다. (시안이라 저장되지 않습니다)', 'Mobile number changed. (Draft: nothing is saved)') };
    nw.addEventListener('input', () => { ok.hidden = true });
    on_.tel = () => { ed(true); nw.focus() }; on_.telx = () => { ed(false); $('[data-tel]', tr).focus() };
    on_.resend = () => { if (bad(nw)) { ok.hidden = true; nw.focus(); return } ok.hidden = false; say('새 번호로 문자를 다시 보냈습니다. (시안이라 실제로 가지 않습니다)', 'Code sent again. (Draft: no text is sent)') };
    $$('[name=to]').forEach((r) => { r.onchange = () => say('고른 곳으로 알려 드립니다. (시안이라 저장되지 않습니다)', 'Saved. (Draft: nothing is saved)') });
  }
  on_.bye = () => open($('[data-busy] li') ? 'nobye' : 'bye');
  document.addEventListener('click', (e) => { const s = e.target.closest('.sw'); if (!s) return; const v = s.getAttribute('aria-checked') !== 'true'; s.setAttribute('aria-checked', v); say(v ? '켰습니다. (시안이라 저장되지 않습니다)' : '껐습니다. (시안이라 저장되지 않습니다)', v ? 'Turned on. (Draft: nothing is saved)' : 'Turned off. (Draft: nothing is saved)') });

  /* 18 후기 쓰기 = 오른쪽 미리 보기가 따라 바뀐다 · 20자보다 짧으면 막음 */
  const rv = $('#rvf'); if (rv) {
    const ta = $('#rv-t'), g = (n) => $(`[name=${n}]:checked`, rv);
    const sync = () => {
      const len = ta.value.trim().length, st = +g('star').value; ta.setCustomValidity(len < 20 ? '20' : ''); $('#rv-n').innerHTML = T(`지금 ${len}자`, `${len} characters`);
      $$('#pv-st .i').forEach((s, i) => s.classList.toggle('on', i < st)); $$('[data-st]').forEach((s) => { s.hidden = +s.dataset.st !== st }); $('#pv-sr').innerHTML = $(`[data-st="${st}"]`).innerHTML;
      $('#pv-same').innerHTML = T(g('same').dataset.pko, g('same').dataset.pen); $('#pv-size').innerHTML = T(g('size').dataset.pko, g('size').dataset.pen); $('#pv-t').textContent = ta.value.trim(); $('#pv-ph').hidden = !$('.ups .pho.on', rv);
    };
    rv.addEventListener('input', sync); rv.addEventListener('change', sync); live_.push(sync); after = sync;
    rv.onsubmit = (e) => { e.preventDefault(); sync(); if (!check(rv)) return; try { sessionStorage.setItem('gj-review', '1') } catch { } location.href = 'orders.html' };
  }

  /* 19-1 서류 · 19 다시 보내기 = 예시 파일 이름만 보인다(실제 파일을 고르지 않는다) */
  on_.pick = (b) => { const w = b.closest('.pk_'), l = $('.fl', w); b.hidden = true; l.hidden = false; w.classList.remove('bad'); $('[data-unpick]', l).focus() };
  on_.unpick = (b) => { const w = b.closest('.pk_'), z = $('.dz', w); $('.fl', w).hidden = true; z.hidden = false; z.focus() };
  const docs = $('#docs'); if (docs) {
    const p1 = $('#d-pw'), p2 = $('#d-pw2'), same = () => p2.setCustomValidity(p2.value && p2.value !== p1.value ? 'x' : '');
    docs.addEventListener('input', same);
    docs.onsubmit = (e) => {
      e.preventDefault(); same(); const free = $('[name=d-free]', docs).checked; let first;
      $$('.pk_', docs).forEach((w) => { const miss = $('.fl', w).hidden && !(free && w.dataset.doc === 'sale'); w.classList.toggle('bad', miss); if (miss && !first) first = $('.dz', w) });
      const okF = check(docs); if (first) { first.focus(); return } if (okF) location.href = 'brand-review.html';
    };
  }
  const redo = $('#redo'); if (redo) redo.onsubmit = (e) => { e.preventDefault(); const w = $('.pk_', redo); if ($('.fl', w).hidden) { w.classList.add('bad'); $('.dz', w).focus(); return } say('다시 보냈습니다. 2영업일 안에 결과를 알립니다. (시안이라 실제로 보내지 않았습니다)', 'Sent again. We will tell you within 2 business days. (Draft: nothing was sent)') };

  /* 20 새 물건 올리기 · 22 장면 올리기 = 오른쪽 미리 보기 */
  const val = (id) => esc($('#' + id).value.trim());
  const nf = $('#newf'); if (nf) {
    const lv = () => { const d = G.dramas[$('[name=p-show]:checked', nf).value], ep = $('#p-ep').selectedOptions[0].dataset, w = $('#p-who').selectedOptions[0].dataset; $('#pv-n').textContent = $('#p-name').value.trim(); $('#pv-p').textContent = $('#p-price').value.trim(); $('#pv-s').innerHTML = T(`${d.ko} ${ep.ko}, ${w.ko}`, `${d.en}, ${ep.en}, ${w.en.toLowerCase()}`); $('#p-at').innerHTML = T(`${d.ko} ${ep.ko} ${val('p-m')}분 ${val('p-s')}초 장면입니다`, `The scene at ${val('p-m')}:${val('p-s').padStart(2, '0')}, ${ep.en} of ${d.en}`) };
    nf.addEventListener('input', lv); nf.addEventListener('change', lv); live_.push(lv);
    nf.onsubmit = (e) => { e.preventDefault(); if (!check(nf)) return; say('제작사에 확인을 부탁했습니다. (시안이라 실제로 보내지 않았습니다)', 'Sent to the producer to confirm. (Draft: nothing was sent)') };
  }
  on_.vadd = () => { const r = $('#vrt').content.firstElementChild.cloneNode(true); $('#vrl').append(r); paint(); $('input', r).focus() };
  on_.vx = (b) => { const r = b.closest('.vr'), l = $('#vrl'); if (l.children.length > 1) { const nx = r.nextElementSibling || r.previousElementSibling; r.remove(); $('input', nx).focus() } else { $$('input', r).forEach((i) => { i.value = ''; i.dataset.ed = 1 }); $('input', r).focus() } };
  on_.slotx = (b) => { const n = $('#slt').content.firstElementChild.cloneNode(true); b.closest('.pho').replaceWith(n); n.focus() };
  on_.draft = () => say('임시로 저장했습니다. (시안이라 저장되지 않습니다)', 'Draft saved. (Draft: nothing is saved)');
  /* 바탕판 회색 사진 자리의 안내 글이 점에 가리지 않게 = 가운데 → 위 → 아래 → 네 귀 중 처음 비는 곳(12차) · 실제 사진(글 없음)은 건드리지 않음 */
  const SPOT = [['center', 'center'], ['flex-start', 'center'], ['flex-end', 'center'], ['flex-start', 'flex-start'], ['flex-start', 'flex-end'], ['flex-end', 'flex-start'], ['flex-end', 'flex-end']];
  const hitArea = (a, b) => Math.max(0, Math.min(a.right, b.right + 6) - Math.max(a.left, b.left - 6)) * Math.max(0, Math.min(a.bottom, b.bottom + 6) - Math.max(a.top, b.top - 6));
  const dodge = () => $$('.sp-stg,.pho.big,.sd-pv').forEach((w) => {
    const p = $(':scope>.ph', w); if (!p || !p.offsetWidth || !$(':scope>b', p)) return;
    const ds = $$(':scope>.sp-dt,:scope>.sp-dt .b,.sd-dt,:scope>.x_', w).filter((d) => d.offsetWidth).map((d) => d.getBoundingClientRect());
    let best = SPOT[0], bo = Infinity;
    for (const v of SPOT) {
      p.style.justifyContent = v[0]; p.style.alignItems = v[1]; p.style.textAlign = v[1] === 'flex-start' ? 'left' : v[1] === 'flex-end' ? 'right' : '';
      const o = [...p.children].filter((c) => c.offsetWidth).reduce((a, c) => { const t = c.getBoundingClientRect(); return a + ds.reduce((z, d) => z + hitArea(t, d), 0) }, 0);
      if (o < bo) { bo = o; best = v } if (!o) break;
    }
    p.style.justifyContent = best[0]; p.style.alignItems = best[1]; p.style.textAlign = best[1] === 'flex-start' ? 'left' : best[1] === 'flex-end' ? 'right' : '';
  });
  addEventListener('resize', dodge); live_.push(dodge); document.fonts?.ready.then(dodge);
  let sdDots = () => { }; // 22-1 점 다시 그리기(장면 올리기 쪽에서만 채워짐)
  const scf = $('#scf'); if (scf) {
    const lv = () => { const ep = $('#s-ep').selectedOptions[0].dataset; $('#sv-t').innerHTML = T(`${ep.ko} ${val('s-m')}분 ${val('s-s')}초`, `${ep.en}, ${val('s-m')}:${val('s-s').padStart(2, '0')}`); $('#sv-n').textContent = $(en() ? '#s-en' : '#s-name').value.trim(); $('#sv-l').innerHTML = $$('.pr_r', scf).filter((r) => !('none' in $('select', r).selectedOptions[0].dataset)).map((r) => { const k = r.dataset.k, x = G.items[k], o = $('select', r).selectedOptions[0].dataset, b = G.brands[x.brand]; return `<li><div><span>${nm(k)}</span><span class="sub">${T(`${o.ko}, ${b[0]}`, `${o.en}, ${b[1]}`)}</span></div><span class="num">${won(x.price)}</span></li>` }).join('') };
    scf.addEventListener('input', lv); scf.addEventListener('change', lv); live_.push(lv);
    const sq_ = $('#s-q'); sq_.addEventListener('change', () => {
      const w = sq_.value.trim().toLowerCase(), k = Object.keys(G.items).find((x) => G.items[x].ko.toLowerCase() === w || G.items[x].en.toLowerCase() === w); if (!k) return; sq_.value = '';
      if ($(`.pr_r[data-k="${k}"]`, scf)) { say('이미 넣은 물건입니다.', 'Already added.'); return }
      const x = G.items[k], li = document.createElement('li'); li.className = 'pr_r sd'; li.dataset.k = k;
      li.innerHTML = `<span class="sd-no num off" aria-hidden="true"></span>${ph(k)}<div class="nm2"><b>${nm(k)}</b><span class="sub">${br(k)}</span><button type="button" class="bn sd-pb" data-sdpick aria-pressed="false">${ic('crosshair')}<span class="l"></span><span class="sr">${nm(k)}</span></button></div><div class="fd"><label for="w-${k}">${T('누가 썼나요, 어디에 있었나요', 'Who used it, or where was it?')}</label><span class="in_"><select id="w-${k}"><option data-ko="${x.wko}" data-en="${x.wen}">${x.wko}</option></select>${ic('down')}</span></div><button type="button" class="sq x_ sd-x" data-pplx aria-label="${x.ko} 빼기" data-aria-label-ko="${x.ko} 빼기" data-aria-label-en="Remove ${x.en}"><span>${ic('trash')}</span></button>`;
      $('#ppls').append(li); paint(); sdDots(); lv(); say(`${jo(x.ko, '을', '를')} 넣었습니다.`, `${x.en} added.`);
    });
    /* 22-1 장면 위에 점 찍기 = 사진을 누르면 점(겉모양 시안 · 저장되지 않음) · 점 번호 = 점이 있는 줄의 차례 */
    let tgt = null; const cl = (v) => Math.round(Math.min(97, Math.max(3, v)) * 10) / 10;
    const rows = () => $$('.pr_r', scf), has = (r) => !!r.dataset.x;
    sdDots = () => {
      let n = 0; const H = [], P = [];
      rows().forEach((r) => { const k = r.dataset.k, g = G.items[k], m = has(r) ? ++n : 0, b = $('.sd-no', r), pb = $('[data-sdpick]', r);
        if (b) { b.textContent = m || ''; b.classList.toggle('off', !m) }
        if (pb) { $('.l', pb).innerHTML = m ? T('점 다시 찍기', 'Move dot') : T('점 찍기', 'Place dot'); pb.setAttribute('aria-pressed', r === tgt) }
        if (m) { const st = `--x:${r.dataset.x}%;--y:${r.dataset.y}%`; H.push(`<button type="button" class="sd-dt" style="${st}" data-sddot="${k}" aria-label="${en() ? `Dot ${m}, ${g.en}. Move it with the arrow keys` : `점 ${m}, ${g.ko}. 화살표 키로 옮깁니다`}">${m}</button>`); P.push(`<span class="sd-dt mini" style="${st}">${m}</span>`) } });
      const w = $('#sd-dts'); if (w) w.innerHTML = H.join(''); const pv = $('#sd-pvd'); if (pv) pv.innerHTML = P.join(''); dodge();
    };
    const put = (r, x, y) => { r.dataset.x = cl(x); r.dataset.y = cl(y); tgt = null; sdDots(); $(`[data-sddot="${r.dataset.k}"]`)?.focus() };
    on_.sdhit = (b, e) => {
      const r = tgt || rows().find((q) => !has(q)); if (!r) { say('점을 옮길 물건의 «점 다시 찍기»를 먼저 눌러 주세요.', 'First press «Move dot» on the item you want to move.'); return }
      const q = b.getBoundingClientRect(), kb = !e.detail; put(r, kb ? 50 : (e.clientX - q.left) / q.width * 100, kb ? 50 : (e.clientY - q.top) / q.height * 100);
      const g = G.items[r.dataset.k]; say(`${g.ko} 점을 찍었습니다. 화살표 키로도 옮길 수 있습니다.`, `Dot placed for ${g.en}. You can also move it with the arrow keys.`);
    };
    on_.sdpick = (b) => { const r = b.closest('.pr_r'), hit = $('.sd-hit'); tgt = tgt === r ? null : r; sdDots(); if (!tgt) return; if (!hit) { tgt = null; sdDots(); say('장면 사진을 먼저 올려 주세요.', 'Add the scene photo first.'); return } const g = G.items[r.dataset.k]; hit.focus(); say(`사진에서 ${jo(g.ko, '이', '가')} 보이는 곳을 눌러 주세요.`, `Click where the ${g.en.toLowerCase()} appears in the photo.`) };
    scf.addEventListener('keydown', (e) => { const d = e.target.closest?.('[data-sddot]'), v = d && { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!v) return; e.preventDefault(); const r = $(`.pr_r[data-k="${d.dataset.sddot}"]`, scf), z = e.shiftKey ? 5 : 1; put(r, +r.dataset.x + v[0] * z, +r.dataset.y + v[1] * z) });
    live_.push(() => sdDots()); sdDots();
    scf.onsubmit = (e) => { e.preventDefault(); if (!check(scf)) return; say('장면을 올렸습니다. 브랜드에 확인을 부탁했습니다. (시안이라 저장되지 않습니다)', 'Scene added. We asked the brands to confirm. (Draft: nothing is saved)') };
  }
  on_.pplx = (b) => { const r = b.closest('.pr_r'), nx = r.nextElementSibling || r.previousElementSibling; r.remove(); sdDots(); $('#scf')?.dispatchEvent(new Event('change')); (nx ? $('[data-pplx]', nx) : $('#s-q')).focus() };

  /* 2-1 장면에서 고르기 = 시간 띠 표시 · 장면 위 점 · 앞뒤 장면(드라마 쪽) */
  const sp = $('.sp'); if (sp) {
    const wide = () => !matchMedia('(max-width:760px)').matches;
    const cur = () => $('.sp-v:not([hidden])', sp);
    const place = () => { const v = cur(), c = v && $('.sp-pop:not([hidden])', v); if (!c) return; const d = $(`.sp-dt[data-dot="${c.dataset.pop}"]`, v), s = c.parentElement, W = s.clientWidth, H = s.clientHeight, cw = c.offsetWidth, ch = c.offsetHeight;
      const x = parseFloat(d.style.getPropertyValue('--x')) / 100 * W, y = parseFloat(d.style.getPropertyValue('--y')) / 100 * H;
      const g = s.getBoundingClientRect(), os = $$('.sp-dt,.sp-dt .b', s).filter((q) => q !== d).map((q) => { const r = q.getBoundingClientRect(); return { left: r.left - g.left, right: r.right - g.left, top: r.top - g.top, bottom: r.bottom - g.top } });
      const at_ = [[x + 44, y - 30], [x - 44 - cw, y - 30], [x + 44, y + 30 - ch], [x - 44 - cw, y + 30 - ch], [x - cw / 2, y + 36], [x - cw / 2, y - 36 - ch]].map(([l, t]) => [Math.max(8, Math.min(l, W - cw - 8)), Math.max(8, Math.min(t, H - ch - 8))]);
      const me = { left: x - 22, right: x + 36, top: y - 28, bottom: y + 22 };
      const cost = ([l, t]) => { const r = { left: l, right: l + cw, top: t, bottom: t + ch }; return [me, ...os].reduce((a, q) => a + hitArea(r, q) * (q === me ? 4 : 1), 0) };
      let best = at_[0], bo = Infinity; for (const v of at_) { const o = cost(v); if (o < bo) { bo = o; best = v } if (!o) break }
      if (bo) { let bd = Infinity; for (let l = 8; l <= W - cw - 8; l += 16) for (let t = 8; t <= H - ch - 8; t += 16) { const o = cost([l, t]), dd = Math.hypot(l + cw / 2 - x, t + ch / 2 - y); if (o < bo || (o === bo && dd < bd)) { bo = o; bd = dd; best = [l, t] } } } // 여섯 자리가 다 걸리면 사진 안을 훑어 가장 덜 덮는 곳(가까운 곳 먼저)
      c.style.left = best[0] + 'px'; c.style.top = best[1] + 'px' };
    const pick = (v, k, pop) => { $$('.sp-dt', v).forEach((x) => x.setAttribute('aria-pressed', x.dataset.dot === k)); $$('.sp-li', v).forEach((x) => x.classList.toggle('on', x.dataset.li === k)); $$('.sp-pop', v).forEach((x) => { x.hidden = !(pop && x.dataset.pop === k) }); place() };
    const go = (i, focus) => { $$('.sp-tk', sp).forEach((b) => b.setAttribute('aria-pressed', b.dataset.tk === String(i))); $$('.sp-v', sp).forEach((v) => { v.hidden = v.dataset.v !== String(i) }); const v = cur(); pick(v, $('.sp-dt', v)?.dataset.dot, wide()); dodge(); if (focus) $('h3', v).focus() };
    on_.tk = (b) => go(b.dataset.tk);
    on_.tkgo = (b) => go(b.dataset.tkgo, 1);
    on_.dot = (b) => { const v = b.closest('.sp-v'), k = b.dataset.dot, open = $(`.sp-pop[data-pop="${k}"]`, v); if (wide() && !open.hidden) { pick(v, null); return } pick(v, k, wide()); if (!wide()) $(`.sp-li[data-li="${k}"]`, v).scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) };
    on_.popx = (b) => { const v = b.closest('.sp-v'), k = b.closest('.sp-pop').dataset.pop; pick(v, null); $(`.sp-dt[data-dot="${k}"]`, v).focus() };
    sp.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const c = $('.sp-pop:not([hidden])', cur()); if (!c) return; e.preventDefault(); $('[data-popx]', c).click() });
    addEventListener('resize', place); live_.push(place);
    go(($('.sp-tk[aria-pressed=true]', sp) || $('.sp-tk', sp)).dataset.tk);
  }

  /* 21 · 21-1 · 21-2 문의와 환불 = 목록 카드(#해시)에 맞는 칸만 보인다 */
  const ib = $('div.ib'); let pend = '';
  const shown = () => { const id = location.hash.slice(1), l = $$('.ics li').filter((c) => !c.hidden); return (l.find((c) => c.dataset.id === id) || l[0])?.dataset.id };
  const show = (go) => { const cur = shown(); $$('[data-pane]').forEach((p) => { p.hidden = p.dataset.pane !== cur }); $$('[data-ic]').forEach((a) => { a.dataset.ic === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current') }); if (go && cur && matchMedia('(max-width:1120px)').matches) $(`[data-pane="${cur}"]`).scrollIntoView() };
  const count = () => { const l = $$('.ics li'), n = (k) => l.filter((c) => c.dataset.kind === k).length; $$('[data-kn]').forEach((e) => { const k = e.dataset.kn; e.textContent = k === 'ask' || k === 'ret' ? n(k) : l.length }); $$('[data-todo]').forEach((e) => { e.textContent = l.length || '' }) };
  const done = (id) => { $(`.ics [data-id="${id}"]`)?.remove(); $(`[data-pane="${id}"]`)?.remove(); count(); history.replaceState(null, '', location.pathname); show(); $('.ics a')?.focus() };
  if (ib) {
    addEventListener('hashchange', () => show(1)); show();
    const how = () => { const f = $('#f-refund'); if (!f) return; const v = $('[name=how]:checked', f).value, t = $('#rp-t'); $$('[data-how]', f).forEach((e) => { e.hidden = e.dataset.how !== v }); t.required = v === 'no'; if (!t.required) { t.closest('.fd').classList.remove('bad'); t.removeAttribute('aria-invalid') } $('#rp-v').textContent = t.value.trim() };
    ib.addEventListener('input', how); ib.addEventListener('change', how); live_.push(how);
    $$('form.pn').forEach((f) => { f.onsubmit = (e) => {
      e.preventDefault(); $$('textarea', f).forEach((t) => { t.value = t.value.trim() }); if (!check(f)) return; const id = f.dataset.pane;
      if (id === 'refund') { const v = $('[name=how]:checked', f).value; if (v === 'now') { pend = id; open('rfok'); return } done(id); if (v === 'after') toast(`<span>${T('답을 보냈습니다. 물건이 도착하면 이 목록에 다시 올라옵니다.', 'Answer sent. It comes back to this list when the item arrives.')}</span><a href="brand-return.html">${T('도착한 뒤 보기', 'See it on arrival')}</a>`); else say('답을 보냈습니다. (시안이라 실제로 가지 않습니다)', 'Answer sent. (Draft: nothing is sent)'); return }
      if (id === 'back') { if ($('[name=cond]:checked', f).value === 'diff') { say('아직 준비 중입니다.', 'Not ready yet.'); return } pend = id; open('rfok'); return }
      done(id); say('답을 보냈습니다. 손님의 1:1 문의에 남습니다. (시안이라 실제로 가지 않습니다)', 'Answer sent. It stays in the shopper’s messages. (Draft: nothing is sent)');
    } });
  }
  on_.kf = (b) => { $$('[data-kf]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $$('.ics li').forEach((c) => { c.hidden = !!b.dataset.kf && c.dataset.kind !== b.dataset.kf }); show() };
  on_.rfgo = (b) => { b.closest('dialog').close(); done(pend); say('환불했습니다. (시안이라 돈이 나가지 않습니다)', 'Refunded. (Draft: no money moved)') };

  /* 폰의 관리 화면 위 메뉴 = 고른 곳이 보이게 */
  live_.push(() => { const u = $('.ad_ .side ul'), a = u && $('[aria-current]', u); if (!a) return; u.scrollLeft = 0; const x = a.getBoundingClientRect().left - u.getBoundingClientRect().left; if (u.scrollWidth > u.clientWidth && x + a.offsetWidth + 90 > u.clientWidth) u.scrollLeft = x - 75 });
  paint(); badge(); draw(); prog(); side(); live_.forEach((f) => f());
})();
