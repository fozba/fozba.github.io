/* Q&A backup pages (4 Dec 2026). Loaded after deck.js; content in assets/qa.js (window.QA).
   Open: Q, the "Q&A" button, or → / Space / click after the last slide. In Q&A: click a question; ← / → = previous / next question;
   Esc or Backspace = back to all questions, and from there back to the deck. ?qa=index or ?qa=L6 opens straight on a page. */
(() => {
  const QA = window.QA; if (!QA) return;
  const GCOL = { data: '#2F64C1', lines: '#00918A', barter: '#6F4E8C', money: '#C49A22', risk: '#E05A3F', homes: '#C9762E', andrew: '#0B3B3C', ours: '#8C4A9E' };
  const items = QA.items, byId = {}; items.forEach((it, i) => { it.i = i; byId[it.id] = it; });
  const gTitle = id => (QA.groups.find(g => g.id === id) || { title: '' }).title;
  const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const css = document.createElement('style');
  css.textContent = `
#qa{position:absolute;left:0;top:0;width:1920px;height:1080px;z-index:6;display:none;background:#E2EDE9;color:#0B2626;font-family:"Segoe UI",Arial,sans-serif;cursor:default}
#qa .band{position:absolute;left:0;top:0;width:1920px;height:72px;background:#0B3B3C;color:#fff;display:flex;align-items:center;padding:0 40px;box-sizing:border-box;gap:18px}
#qa .band .t{font:700 17px MontJ,"Segoe UI",Arial;letter-spacing:3px;text-transform:uppercase;color:#46C9BD;flex:1}
#qa .band .t b{color:#fff;font-weight:700;margin-right:14px}
#qa .band button{font:600 19px "Segoe UI",Arial;padding:9px 18px;border-radius:8px;border:0;background:rgba(255,255,255,.14);color:#fff;cursor:pointer}
#qa .band button:hover{background:rgba(255,255,255,.28)}
#qa .band button.home{background:#46C9BD;color:#0B2626}
#qa .idx{position:absolute;left:70px;top:104px;width:1780px;height:950px;column-count:4;column-gap:34px;column-fill:balance}
#qa .grp{break-inside:avoid;margin:0 0 20px;display:inline-block;width:100%}
#qa .grp h3{margin:0 0 8px;font:700 16px MontJ,"Segoe UI",Arial;letter-spacing:2.4px;text-transform:uppercase}
#qa .grp button{display:block;width:100%;text-align:left;margin:0 0 7px;padding:8px 14px;border:0;border-left:6px solid;border-radius:7px;background:#F7FBF9;color:#0B2626;font:500 20px/1.25 "Segoe UI",Arial;cursor:pointer;box-shadow:0 2px 6px rgba(11,38,38,.08)}
#qa .grp button:hover{background:#fff;box-shadow:0 3px 12px rgba(11,38,38,.18)}
#qa .pg{position:absolute;left:110px;top:100px;width:1700px;height:880px;overflow:hidden}
#qa .pg .q{font:600 calc(52px*var(--k)) / 1.16 MontJ,"Segoe UI",Arial;color:#0B2626;margin:0 0 calc(24px*var(--k))}
#qa .pg .a{background:#F7FBF9;border-left:9px solid;border-radius:10px;padding:calc(22px*var(--k)) 34px;font:600 calc(35px*var(--k)) / 1.36 "Segoe UI",Arial;color:#0B3B3C;box-shadow:0 4px 16px rgba(11,38,38,.09)}
#qa .pg .row{display:flex;gap:50px;margin-top:calc(28px*var(--k))}
#qa .pg .pts{flex:1;margin:0;padding:0;list-style:none}
#qa .pg .side{width:calc(680px*var(--k));flex:none;display:flex;flex-direction:column;gap:calc(18px*var(--k))}
#qa .pg .ill{background:#F7FBF9;border-radius:10px;box-shadow:0 4px 16px rgba(11,38,38,.09);padding:6px}
#qa .pg .ill svg{position:static;display:block;width:100%;height:auto}
#qa .pg .pts li{position:relative;padding-left:30px;margin:0 0 calc(14px*var(--k));font:400 calc(29px*var(--k)) / 1.4 "Segoe UI",Arial;color:#1d3a3a}
#qa .pg .pts li::before{content:'';position:absolute;left:4px;top:calc(15px*var(--k));width:12px;height:12px;border-radius:50%;background:var(--gc)}
#qa .pg table{width:100%;border-collapse:collapse;background:#F7FBF9;border-radius:10px;overflow:hidden;box-shadow:0 4px 16px rgba(11,38,38,.09)}
#qa .pg td{padding:calc(13px*var(--k)) 20px;border-bottom:1px solid #C3D6D0;vertical-align:top}
#qa .pg tr:last-child td{border-bottom:0}
#qa .pg td.k{font:500 calc(23px*var(--k)) / 1.3 "Segoe UI",Arial;color:#4D6764}
#qa .pg td.v{font:700 calc(26px*var(--k)) / 1.3 "Segoe UI",Arial;color:#0B2626;text-align:right}
#qa .src{position:absolute;left:110px;right:330px;bottom:18px;font:400 16px/1.3 "Segoe UI",Arial;color:#4D6764}
#qa .src .abbr{font-size:14px;color:#6B807D;margin-top:3px}
#qa .nav{position:absolute;right:40px;bottom:20px;display:flex;gap:10px}
#qa .nav button{font:600 17px "Segoe UI",Arial;padding:7px 14px;border-radius:7px;border:0;background:#F7FBF9;color:#0B3B3C;cursor:pointer;box-shadow:0 2px 6px rgba(11,38,38,.1)}
#qa .nav button:disabled{opacity:.35;cursor:default}
#qaAtlas{position:fixed;inset:0;z-index:20;display:none;background:#071a1a}
#qaAtlas .bar{height:46px;display:flex;align-items:center;gap:12px;padding:0 14px;background:#0B3B3C;color:#fff;font:600 15px "Segoe UI",Arial}
#qaAtlas .bar .t{flex:1;letter-spacing:1.5px;text-transform:uppercase;color:#46C9BD;font-weight:700}
#qaAtlas .bar button{font:600 15px "Segoe UI",Arial;padding:6px 14px;border-radius:7px;border:0;background:rgba(255,255,255,.14);color:#fff;cursor:pointer}
#qaAtlas .bar button.home{background:#46C9BD;color:#0B2626}
body.qaopen #ui,body.qaopen #help{display:none!important}
#qaAtlas iframe{display:block;width:100%;height:calc(100% - 46px);border:0;background:#fff}`;
  document.head.appendChild(css);
  const box = document.createElement('div'); box.id = 'qa'; document.getElementById('wrap').appendChild(box);
  const at = document.createElement('div'); at.id = 'qaAtlas';
  at.innerHTML = '<div class="bar"><span class="t">Data overview · our interactive atlas of Tunisia (zoom, pan, switch layers on the left)</span><button class="back">← All questions</button><button class="home">Back to the deck</button></div><iframe title="Interactive atlas"></iframe>';
  document.body.appendChild(at);
  let open = false, cur = null;   // cur = null: the index; otherwise an item
  function band(left) {
    return `<div class="band"><span class="t">${left}</span>${cur ? '<button data-go="index">← All questions</button>' : ''}<button class="home" data-go="deck">Back to the deck</button></div>`; }
  function showIndex() {
    cur = null; at.style.display = 'none';
    let s = band('<b>Questions</b>Team 199 · Joule Initiative · backup pages') + '<div class="idx">';
    QA.groups.forEach(g => { const its = items.filter(it => it.g === g.id); if (!its.length) return;
      s += `<div class="grp"><h3 style="color:${GCOL[g.id] || '#0B3B3C'}">${h(g.title)}</h3>` +
        its.map(it => `<button data-go="${h(it.id)}" style="border-color:${GCOL[g.id] || '#0B3B3C'}">${h(it.label)}</button>`).join('') + '</div>'; });
    box.innerHTML = s + '</div>'; }
  const ABBR = [['STEG', 'national electricity and gas company'], ['ANME', 'national energy-efficiency agency'], ['ETAP', 'national oil company'], ['ONEM', 'national energy observatory'],
    ['INS', 'national statistics institute'], ['FTE', 'Energy Transition Fund'], ['UGTT', 'national labour union'], ['SONEDE', 'national water utility'], ['ELMED', 'Italy–Tunisia power link'],
    ['TEREG', 'World Bank programme with STEG'], ['MIGA', 'World Bank guarantee agency'], ['KfW', 'German development bank'], ['EBRD', 'European Bank for Reconstruction and Development'],
    ['EIB', 'European Investment Bank'], ['AfDB', 'African Development Bank'], ['IBRD', 'World Bank lending arm'], ['JAO', 'EU Joint Allocation Office'], ['RED', 'EU Renewable Energy Directive'],
    ['EU', 'European Union'], ['PPA', 'power purchase agreement'], ['O&M', 'operation and maintenance'], ['PV', 'solar photovoltaic'], ['LPG', 'bottled gas'], ['AC', 'air conditioner', /(^|[^A-Za-z])ACs?(?![A-Za-z])/],
    ['CO₂', 'carbon dioxide'], ['CO', 'carbon monoxide', /(^|[^A-Za-z])CO(?![A-Za-z0-9₂])/], ['TND', 'Tunisian dinar'], ['kV', 'kilovolt'], ['kWp', 'kilowatt of panel peak'],
    ['MW', 'megawatt', /(^|[^A-Za-z])[MG]W(?![A-Za-z])/], ['MWh', 'megawatt-hour (GWh, TWh: thousand, million MWh)', /(^|[^A-Za-z])[MGT]Wh(?![A-Za-z])/], ['toe', 'tonne of oil equivalent (ktoe: thousand)', /(^|[^A-Za-z])k?toe(?![A-Za-z])/],
    ['Mt', 'million tonnes'], ['P50 / P80', 'median / 80th percentile of the 20,000 model runs', /(^|[^A-Za-z])P(10|50|80|90)(?![0-9])/], ['L1–L15', 'the plan’s fifteen lines', /(^|[^A-Za-z])L\d{1,2}(?![0-9])/],
    ['G1–G5', 'decision gates', /(^|[^A-Za-z])G[1-5](?![0-9])/], ['MIGA', ''], ['ESIA', 'environmental and social impact study']].filter(a => a[1]);
  const abbrOf = it => { const txt = [it.q, it.a, ...(it.pts || []), ...[].concat(...(it.nums || [])), it.src || ''].join(' ');
    return ABBR.filter(([k, , re]) => (re || new RegExp('(^|[^A-Za-z])' + k.replace(/[.*+?^${}()|[\]\&]/g, '\$&') + '(?![A-Za-z0-9])')).test(txt)).map(([k, v]) => `${k}: ${v}`).join(' · '); };
  function showItem(it) {
    cur = it; const gc = GCOL[it.g] || '#0B3B3C';
    if (it.atlas) { const fr = at.querySelector('iframe'); if (!fr.getAttribute('src')) fr.src = '../atlas/tunisia-layered-map.html'; at.style.display = 'block'; return; }
    at.style.display = 'none';
    const pts = (it.pts || []).length ? `<ul class="pts">${it.pts.map(p => `<li>${h(p)}</li>`).join('')}</ul>` : '';
    const nums = (it.nums || []).length ? `<table>${it.nums.map(([k, v]) => `<tr><td class="k">${h(k)}</td><td class="v">${h(v)}</td></tr>`).join('')}</table>` : '';
    const hasIll = !!(window.QA_ILL && QA_ILL[it.id]), ill = hasIll ? '<div class="ill"></div>' : '';
    const row = pts ? `${pts}<div class="side">${ill}${nums}</div>` : `<div class="side" style="flex:1;width:auto">${ill}</div><div class="side" style="flex:1;width:auto">${nums}</div>`;
    box.innerHTML = band(`<b>${h(gTitle(it.g))}</b>`) +
      `<div class="pg" style="--k:1;--gc:${gc}"><div class="q">${h(it.q)}</div><div class="a" style="border-color:${gc}">${h(it.a)}</div>` +
      (pts || nums || ill ? `<div class="row">${row}</div>` : '') + '</div>' +
      `<div class="nav"><button data-go="prev" ${it.i > 0 ? '' : 'disabled'}>‹ Previous</button><button data-go="next" ${it.i < items.length - 1 ? '' : 'disabled'}>Next ›</button></div>` +
      (it.src ? `<div class="src">Sources: ${h(it.src)}${abbrOf(it) ? `<div class="abbr">${h(abbrOf(it))}</div>` : ''}</div>` : '');
    if (hasIll) { const sv = el('svg', { viewBox: '0 0 640 340', width: 640, height: 340 }); box.querySelector('.ill').appendChild(sv); try { QA_ILL[it.id](sv); } catch (e) { console.error('ill ' + it.id, e); } }
    const pg = box.querySelector('.pg'); let k = 1;   // shrink the type until the page fits above the sources line
    while (k > .66 && pg.scrollHeight > pg.clientHeight + 1) { k -= .04; pg.style.setProperty('--k', k.toFixed(2)); } }
  function go(t) {
    if (t === 'deck') return closeQA(); if (t === 'index') return showIndex();
    if (t === 'prev' && cur) return showItem(items[Math.max(0, cur.i - 1)]); if (t === 'next' && cur) return showItem(items[Math.min(items.length - 1, cur.i + 1)]);
    if (byId[t]) showItem(byId[t]); }
  function openQA(id) { open = true; box.style.display = 'block'; document.body.classList.add('qaopen'); if (id && byId[id]) showItem(byId[id]); else showIndex(); }
  function closeQA() { open = false; cur = null; document.body.classList.remove('qaopen'); box.style.display = 'none'; at.style.display = 'none'; }
  box.addEventListener('click', e => { e.stopPropagation(); const b = e.target.closest('[data-go]'); if (b) { b.blur(); go(b.dataset.go); } });
  at.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.blur(); if (b.classList.contains('home')) closeQA(); else showIndex(); });
  const atEnd = () => typeof mode !== 'undefined' && mode === 'present' && pk === STEPS.length - 1 && !running;
  // keys: while Q&A is open it takes every key first, so the deck underneath never moves
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return;
    if (!open) {
      if (e.key === 'q' || e.key === 'Q' || (atEnd() && (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown'))) { e.preventDefault(); e.stopImmediatePropagation(); openQA(); }
      return; }
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === 'Escape' || e.key === 'Backspace' || e.key === 'Home') { if (cur) showIndex(); else closeQA(); }
    else if (e.key === 'q' || e.key === 'Q') closeQA();
    else if (cur && (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ')) go('next');
    else if (cur && (e.key === 'ArrowLeft' || e.key === 'PageUp')) go('prev');
  }, true);
  document.getElementById('wrap').addEventListener('click', e => { if (!open && atEnd()) { e.stopImmediatePropagation(); openQA(); } }, true);
  // a Q&A button in the toolbar (also in the final deck), and Q from the presenter window
  const ui = document.getElementById('ui'), btn = document.createElement('button'); btn.id = 'bQA'; btn.textContent = 'Q&A'; btn.title = 'Questions: the backup pages (Q)';
  btn.onclick = () => { btn.blur(); open ? closeQA() : openQA(); }; ui.insertBefore(btn, document.getElementById('clock'));
  if (typeof PV_KEYS !== 'undefined') { PV_KEYS.add('q'); PV_KEYS.add('Q'); PV_KEYS.add('Home'); PV_KEYS.add('Backspace'); }
  const hp = document.getElementById('help'); if (hp) hp.textContent = hp.textContent.replace('· Esc = stop', '· Q = questions · Esc = stop');
  window.openQA = openQA; window.closeQA = closeQA;
  const q0 = new URLSearchParams(location.search).get('qa'); if (q0) openQA(q0 === 'index' ? null : q0);
})();
