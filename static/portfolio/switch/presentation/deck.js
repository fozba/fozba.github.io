/* FINALS DECK PREVIEW, full animation (29 Nov 2026), Team 199 Joule Initiative. Sea Glass theme.
   The agreed running order (ROUND4_FINALS_BRIEF.md, "Finals deck plan"): 15 slides, 33 click-steps. Engine and components reused from the
   Round 3 video (../round3_video_draft_v2/video.js); every frame is a pure function of time, render(t). Timing: each step is timed to its voice clip (160 wpm).
   Numbers: research/round2_evidence/model/round4_final/round4_final_numbers.md (29 Nov) and who_pays.md. Gist wording only: each member
   writes their own lines. */
'use strict';
const G = window.GEO, R4 = window.R4, TM = window.TIMING, NS = 'http://www.w3.org/2000/svg';
const $ = id => document.getElementById(id);
const el = (tag, a = {}, p) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) if (v !== null && v !== undefined) e.setAttribute(k, v); if (p) p.appendChild(e); return e; };
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const back = x => { const c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const lerp = (a, b, x) => a + (b - a) * x;
const C = { ink: '#0B2626', band: '#0B3B3C', teal: '#00918A', cobalt: '#2F64C1', copper: '#C9762E', coral: '#E05A3F', plum: '#8C4A9E', gold: '#C49A22',
  paper: '#E2EDE9', card: '#F7FBF9', rule: '#C3D6D0', muted: '#4D6764', acc: '#46C9BD', solar: '#E0A030', water: '#2C7FB8', gas: '#6B8E23', elmed: '#6F4E8C',
  others: '#2F4B7C', lime: '#7FA32B', grey: '#85958F', night: '#0B2626', light: '#EAF3F0' };
const FONT = { head: 'MontJ, "Segoe UI", Arial, sans-serif', body: '"Segoe UI", Arial, sans-serif', serif: 'Georgia, "Times New Roman", serif' };
const STEPS = TM.steps, DUR = TM.duration, ST = {};
STEPS.forEach((s, i) => { s.i = i; ST[s.id] = s; });
const S = id => ST[id].start, E = id => ST[id].end;
// rehearsal of 4 Dec: in step 3 the later cards came a little late (cue times compressed by 12%); in step 5 every card comes 0.6 s earlier
const CUEADJ = { 3: { scale: .88 }, 5: { shift: .6 }, 13: { shift: .6 } };   // 13: rehearsal 4 Dec, cards were late
const W = (id, phrase) => { const s = ST[id], k = s.text.indexOf(phrase); if (k < 0) console.error(`cue missing: step ${id} "${phrase}"`);
  let off = s.sdur * (k < 0 ? 0 : k / s.text.length);
  if (k >= 0 && s.wb && s.wb.length) { let w = s.wb[0][1]; for (const [c, tt] of s.wb) { if (c <= k) w = tt; else break; } off = w; }   // on the spoken word
  const a = CUEADJ[id] || {}; let o = off * (a.scale || 1) - (a.shift || 0);
  // end of a step: cues in its last 5 s of speech are squeezed so the latest card starts ≈2.2 s before the last word (rehearsal, 4 Dec:
  // cards tied to a step's closing words came after the speaker had finished). Order is kept; the closing 'Thank you' (step 33) is left on its words.
  if (id !== 33) { const A = Math.max(.3 * s.sdur, s.sdur - 5), Z = Math.max(A + .5, s.sdur - 2.2); if (o > A) o = A + (o - A) * (Z - A) / (s.sdur - A); }
  const r = Math.max(s.start, s.speech + o); return r; };
let curS = 1, AMB = 0;

// ---------------------------------------------------------------- text helpers
const cv = document.createElement('canvas').getContext('2d');
const measure = (s, size, w = 400, fam = 'body', italic = false) => { cv.font = `${italic ? 'italic ' : ''}${w} ${size}px ${FONT[fam]}`; return cv.measureText(s).width; };
function wrap(str, size, maxW, w = 400, fam = 'body') {
  const words = String(str).split(/\s+/), lines = []; let cur = '';
  for (const wd of words) { const cand = cur ? cur + ' ' + wd : wd; if (cur && measure(cand, size, w, fam) > maxW) { lines.push(cur); cur = wd; } else cur = cand; }
  if (cur) lines.push(cur); return lines;
}
function T(p, x, y, s, size, o = {}) {
  const t = el('text', { x, y, 'font-size': size, 'font-weight': o.w || 400, fill: o.fill || C.ink, 'text-anchor': o.anchor || 'start', 'font-family': FONT[o.fam || 'body'],
    'letter-spacing': o.ls || null, 'font-style': o.italic ? 'italic' : null, opacity: o.op ?? null }, p);
  t.textContent = s; return t;
}
function TL(p, x, y, str, size, maxW, o = {}) {
  const lines = wrap(str, size, maxW, o.w || 400, o.fam || 'body'), lh = o.lh || size * 1.28;
  lines.forEach((ln, i) => T(p, x, y + i * lh, ln, size, o)); return lines.length * lh;
}
const card = (p, x, y, w, h, o = {}) => { const g = el('g', {}, p); el('rect', { x, y, width: w, height: h, rx: o.r ?? 12, fill: o.fill || C.card, filter: o.flat ? null : 'url(#sh)', stroke: o.stroke || null, 'stroke-width': o.sw || null }, g);
  if (o.bar) el('rect', { x, y, width: 8, height: h, rx: 4, fill: o.bar }, g); return g; };
const fmt = (v, d = 0) => v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

// ---------------------------------------------------------------- object registry (fade in at a, out at b)
const OB = [];
function add(a, b, o = {}) {
  const g = el('g', {}, o.parent || $('ex')), inner = el('g', {}, g);
  OB.push({ g, inner, a, b, fi: o.fi ?? .6, fo: o.fo ?? .5, slide: o.slide ?? 0, rise: o.rise ?? 0, draw: o.draw, map: o.map, pt: o.pt, pop: o.pop, size: o.size ?? 1 });
  return inner;
}
function obRender(t) {
  for (const o of OB) {
    if (t < o.a || (o.b != null && t > o.b + o.fo)) { o.g.style.display = 'none'; continue; }
    const i = o.fi ? clamp((t - o.a) / o.fi) : 1, out = o.b == null ? 0 : (o.fo ? clamp((t - o.b) / o.fo) : (t > o.b ? 1 : 0)), op = i * (1 - out);
    if (op <= .001) { o.g.style.display = 'none'; continue; }
    o.g.style.display = ''; o.g.setAttribute('opacity', op.toFixed(3));
    if (o.map) { const k = (o.pop ? Math.max(back(clamp((t - o.a) / .55)), .001) : 1) * o.size / curS; o.g.setAttribute('transform', `translate(${o.pt[0]},${o.pt[1]}) scale(${k.toFixed(5)})`); }
    else if (o.slide || o.rise) { const e = ease(i); o.g.setAttribute('transform', `translate(${((1 - e) * o.slide).toFixed(1)},${((1 - e) * o.rise).toFixed(1)})`); }
    if (o.draw) o.draw(t, t - o.a);
  }
}
const lastOB = () => OB[OB.length - 1];

// ---------------------------------------------------------------- reusable components
function bigCard(p, x, y, w, o) {
  const subL = wrap(o.sub, 24, w - 52), h = 74 + (o.big ? 92 : 0) + subL.length * 31 + (o.src ? 34 : 4) + 18, g = card(p, x, y, w, h, { bar: o.col || C.teal });
  let yy = y + 44; if (o.label) { T(g, x + 30, yy, o.label, 18, { w: 700, fam: 'head', fill: o.col || C.teal, ls: 2.5 }); yy += 10; }
  let bigT = null; if (o.big) { bigT = T(g, x + 28, yy + 78, o.big, 80, { w: 700, fam: 'head', fill: C.ink }); yy += 92; }
  subL.forEach((ln, i) => T(g, x + 30, yy + 18 + i * 31, ln, 24, { fill: '#203d3d' })); yy += subL.length * 31;
  if (o.src) T(g, x + 30, yy + 34, o.src, 16, { fill: C.muted });
  return { g, h, bigT };
}
// "Considered, not chosen": one quiet style for every option we weighed and dropped (shown, not spoken)
function considered(p, x, y, w, rows) {
  const g = el('g', {}, p); const box = el('rect', { x, y, width: w, height: 10, rx: 12, fill: '#F1F5F3', stroke: '#9AA9A5', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, g);
  T(g, x + 24, y + 30, 'CONSIDERED, NOT CHOSEN', 13, { w: 700, fam: 'head', fill: '#7C8C88', ls: 2 });
  let yy = y + 58; rows.forEach(([a, b]) => { const lw = measure('✕ ' + a, 17, 700, 'head') + 12; T(g, x + 24, yy, '✕ ' + a, 17, { w: 700, fam: 'head', fill: '#4D6764' });
    const bl = wrap(b, 15, w - 60 - lw); bl.forEach((s, j) => T(g, x + 24 + lw, yy + j * 20, s, 15, { fill: '#5F7471' })); yy += Math.max(1, bl.length) * 20 + 10; });
  const h = yy - y + 4; box.setAttribute('height', h); return h; }
function choice(p, x, y, w, chosen, notChosen) {
  const g = card(p, x, y, w, 10), lc = wrap(chosen, 22, w - 190), ln = wrap(notChosen, 22, w - 190);
  const h = 30 + lc.length * 29 + 18 + ln.length * 29 + 22; g.firstChild.setAttribute('height', h);
  el('rect', { x: x + 18, y: y + 20, width: 128, height: 30, rx: 15, fill: C.teal }, g); T(g, x + 82, y + 41, '✓ CHOSEN', 15, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  lc.forEach((s, i) => T(g, x + 164, y + 42 + i * 29, s, 22, { w: 600 }));
  const y2 = y + 30 + lc.length * 29 + 18;
  el('rect', { x: x + 18, y: y2 - 10, width: 128, height: 30, rx: 15, fill: C.coral }, g); T(g, x + 82, y2 + 11, '✕ NOT CHOSEN', 13.5, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  ln.forEach((s, i) => T(g, x + 164, y2 + 12 + i * 29, s, 22, { fill: '#3b5555' }));
  return { g, h };
}
function chip(p, x, y, text, col, o = {}) { const w = measure(text, o.size || 22, 600) + 44, g = el('g', {}, p);
  el('rect', { x, y, width: w, height: (o.size || 22) + 24, rx: ((o.size || 22) + 24) / 2, fill: o.fill || C.card, stroke: col, 'stroke-width': 2.5, filter: 'url(#sh)' }, g);
  T(g, x + 22, y + (o.size || 22) + 6, text, o.size || 22, { w: 600, fill: o.tfill || C.ink }); return { g, w }; }
function miniCard(p, x, y, w, head, body, col, o = {}) {      // heading + wrapped body, auto height
  const bl = wrap(body, o.bs || 20, w - 56), h = 52 + bl.length * (o.bs || 20) * 1.3 + (o.src ? 26 : 8) + 10, g = card(p, x, y, w, h, { bar: col });
  T(g, x + 30, y + 38, head, o.hs || 23, { w: 700, fam: 'head', fill: o.hcol || C.ink }); bl.forEach((s, i) => T(g, x + 30, y + 70 + i * (o.bs || 20) * 1.3, s, o.bs || 20, { fill: '#2b4747' }));
  if (o.src) T(g, x + 30, y + h - 16, o.src, 14, { fill: C.muted }); return h;
}

// ---------------------------------------------------------------- newspaper cards (real articles, rebuilt typographically)
const NEWS = {
  // hl and para: shown in English. lang: the article's language when we translated it (the original headline is printed small underneath)
  N2: { outlet: 'Webmanagercenter', via: 'TAP', date: '15 July 2026', lang: 'French', hl: 'STEG: consumption reaches 5,000 MW; rotating cuts to avoid a blackout', orig: 'STEG : la consommation électrique atteint 5000 MW, les délestages pour éviter le black-out', para: '“The aim of this measure is to ⟦avoid a general failure of the national electricity grid⟧,” said STEG’s chief executive.' },
  N11: { outlet: 'Tunisie Numérique', date: '6 Jan 2025', hl: 'Béja: 8 people poisoned by carbon monoxide', orig: 'Béja: 8 personnes victimes d’intoxication au monoxyde de carbone', para: '“…⟦the poisoning of four members of the same family⟧ by carbon monoxide…” (our translation)' },
  N1: { outlet: 'Webdo', date: '21 Sept 2023', lang: 'French', hl: 'Blackout: how Algeria saved Tunisia', orig: 'Black-out : Comment l’Algérie a sauvé la Tunisie', para: '“…Algeria rushed to Tunisia’s rescue, ⟦supplying more than 800 megawatts⟧ from its electricity grid.”' },
  N5: { outlet: 'African Manager', date: '22 July 2026', hl: 'Extreme heat, heavy losses and strange silence of STEG and Minister', para: '“…an outage in Sidi Okba, Algeria, ⟦affected electricity imports at a time when Tunisia was facing peak demand⟧.”' },
  N10: { outlet: 'Il Sole 24 Ore', date: '1 May 2026', hl: 'Electricity, zero prices on 1 May for six hours', para: '“…the single national price ⟦touched the value of zero euro per MWh between about 11 a.m. and 5 p.m.⟧”' },
};
function news(p, key, x, y, w, sweepA, sweepB) {
  const n = NEWS[key], g = el('g', { transform: `rotate(-0.7 ${x + w / 2} ${y + 200})` }, p), pad = 28, iw = w - 2 * pad, INK = '#1B1B1B';
  const bg = el('rect', { x, y, width: w, height: 10, rx: 2, fill: 'url(#paperT)', stroke: '#E0D6BE', 'stroke-width': 1.5, filter: 'url(#sh)' }, g);
  T(g, x + w / 2, y + 48, n.outlet, 34, { w: 700, fam: 'serif', fill: INK, anchor: 'middle' });
  el('rect', { x: x + pad, y: y + 62, width: iw, height: 3.5, fill: INK }, g); el('rect', { x: x + pad, y: y + 69, width: iw, height: 1, fill: INK }, g);
  T(g, x + pad, y + 90, (n.date + (n.via ? ' · ' + n.via : '')).toUpperCase(), 13, { w: 700, fam: 'head', fill: '#4A4438', ls: 1.5 });
  if (n.lang) { const tg = `TRANSLATED FROM ${n.lang.toUpperCase()}`, tw = measure(tg, 12, 700, 'head') + 26; el('rect', { x: x + w - pad - tw, y: y + 76, width: tw, height: 22, rx: 11, fill: 'none', stroke: C.coral, 'stroke-width': 1.5 }, g);
    T(g, x + w - pad - tw / 2, y + 91, tg, 12, { w: 700, fam: 'head', fill: C.coral, anchor: 'middle', ls: 1 }); }
  el('rect', { x: x + pad, y: y + 104, width: iw, height: 1, fill: '#9C9480' }, g);
  let yy = y + 146; const hl = wrap(n.hl, 30, iw, 700, 'serif'); hl.forEach((s, i) => T(g, x + pad, yy + i * 36, s, 30, { w: 700, fam: 'serif', fill: INK })); yy += (hl.length - 1) * 36 + 10;
  if (n.orig) { const ol = wrap('« ' + n.orig + ' »', 14, iw, 400); ol.forEach((s, i) => T(g, x + pad, yy + 16 + i * 19, s, 14, { italic: true, fill: '#6E6656' })); yy += ol.length * 19 + 6; }
  yy += 36;
  const toks = []; let mark = false; for (const part of n.para.split(/(⟦|⟧)/)) { if (part === '⟦') { mark = true; continue; } if (part === '⟧') { mark = false; continue; } part.split(/(\s+)/).forEach(w_ => { if (w_ && !/^\s+$/.test(w_)) toks.push({ w: w_, m: mark }); }); }
  const size = 24, lh = 34, sp = measure(' ', size, 400, 'serif'); let lx = 0, row = 0; const placed = [];
  for (const tk of toks) { const tw = measure(tk.w, size, 400, 'serif'); if (lx > 0 && lx + tw > iw) { row++; lx = 0; } placed.push({ ...tk, x: lx, row, tw }); lx += tw + sp; }
  const hlG = el('g', {}, g), runs = [];
  for (const pl of placed.filter(q => q.m)) { const last = runs[runs.length - 1]; if (last && last.row === pl.row && Math.abs(last.x + last.w + sp - pl.x) < 1) last.w = pl.x + pl.tw - last.x; else runs.push({ row: pl.row, x: pl.x, w: pl.tw }); }
  const rects = runs.map(r => ({ r, e: el('rect', { x: x + pad + r.x - 2, y: yy + r.row * lh - 15, width: 0, height: 19, fill: 'rgba(224,90,63,.42)' }, hlG) }));
  const txt = el('text', { 'font-family': FONT.serif, 'font-size': size, fill: '#1B1B1B' }, g);
  for (const pl of placed) { const ts = el('tspan', { x: x + pad + pl.x, y: yy + pl.row * lh }, txt); ts.textContent = pl.w; }
  yy += row * lh + 14;
  el('rect', { x: x + pad, y: yy + 2, width: iw, height: 1, fill: '#9C9480' }, g);
  T(g, x + pad, yy + 26, `Source: ${n.outlet}${n.via ? ' / ' + n.via : ''}, ${n.date}${n.lang ? ' · our translation from ' + n.lang : ''}`, 15, { fill: '#555' });
  const h = yy + 42 - y; bg.setAttribute('height', h);
  const total = runs.reduce((a, r) => a + r.w, 0);
  const sweep = t => { let left = total * ease(prog(t, sweepA, sweepB)); for (const R of rects) { const w_ = clamp(left, 0, R.r.w + 4); R.e.setAttribute('width', w_.toFixed(1)); left -= R.r.w; } };
  return { g, h, sweep };
}
function newsObj(key, a, b, x, y, w, sweepDelay = 0.9, sweepDur = 1.8, slide = 70) {
  let N; add(a, b, { slide, fi: .5, draw: t => N.sweep(t) }); N = news(lastOB().inner, key, x, y, w, a + sweepDelay, a + sweepDelay + sweepDur); return N;
}

// ---------------------------------------------------------------- map layers
const mapG = $('mapG'), mapTop = $('mapTop');
$('bg').setAttribute('width', G.W); $('bg').setAttribute('height', G.H);
const govEl = {}; for (const g of G.govs) govEl[g.code] = el('path', { d: g.d, fill: '#fff', 'fill-opacity': 0, stroke: '#ffffff', 'stroke-opacity': 0 }, mapG);
const country = el('path', { d: G.country, fill: C.paper, 'fill-opacity': 0, stroke: C.band, pathLength: 1, 'stroke-dasharray': 1, 'stroke-linejoin': 'round' }, mapG);
mapG.insertBefore(country, mapG.firstChild);      // the country fill sits UNDER the governorate colours, so they are not greyed out
const blackout = el('rect', { x: -4000, y: -4000, width: G.W + 8000, height: G.H + 8000, fill: '#071818', opacity: 0 }, mapG);   // step 7: the 2023 blackout
const KV = { '400': ['#3F3F3F', 3.2], '225': ['#7E7E7E', 2.3], '150': ['#A9A9A9', 1.6], '90': ['#BDBDBD', 1.2] };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const tunis = G.pts.Tunis, maxD = Math.max(...G.lines.map(l => dist(l.a, tunis)));
const gridG = el('g', { fill: 'none', 'stroke-linecap': 'round' }, mapG);
const lineEls = G.lines.map(l => ({ e: el('path', { d: l.d, stroke: KV[l.kv][0], pathLength: 1, 'stroke-dasharray': 1 }, gridG), w: KV[l.kv][1], d0: dist(l.a, tunis) / maxD }));
const subG = el('g', {}, mapG);
const subEls = G.subs.filter(p => country.isPointInFill(new DOMPoint(p[0], p[1]))).map(p => { const g = el('g', {}, subG); el('circle', { r: 8, fill: C.solar, filter: 'url(#glow)' }, g); el('circle', { r: 3.4, fill: '#fff8dc', stroke: '#c98a12', 'stroke-width': 1 }, g); return { g, p, d0: dist(p, tunis) / maxD, dA: 0 }; });
const tmG = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, mapG);
const tmPaths = ['algeria', 'onshore', 'subsea'].map((k, i) => { const d = 'M' + G.transmed[k].map(q => q.join(',')).join('L');
  return { cas: el('path', { d, stroke: '#fff', pathLength: 1, 'stroke-dasharray': 1 }, tmG), line: el('path', { d, stroke: C.gas, pathLength: 1, 'stroke-dasharray': 1 }, tmG), flow: el('path', { d, stroke: '#E7F2C8' }, tmG), i }; });
const planLines = el('g', { fill: 'none', 'stroke-linecap': 'round' }, mapG);
const P = G.pts;
const NPX = 256 * 256, mxp = lon => (lon + 180) / 360 * NPX, myp = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * NPX;
const OXp = mxp(10.18) - P.Tunis[0], OYp = myp(36.80) - P.Tunis[1], ll = (lon, lat) => [mxp(lon) - OXp, myp(lat) - OYp];
const pathD = pts => 'M' + pts.map(q => q.join(',')).join('L');
const wbLine = el('path', { d: pathD([P.Skhira, P.Kondar]), stroke: C.others, 'stroke-dasharray': '8 5' }, planLines);
const skGa = el('path', { d: pathD([P.Skhira, P.Gabes]), stroke: C.band, pathLength: 1, 'stroke-dasharray': 1 }, planLines);
const kebOut = el('path', { d: pathD([P.Gabes, P.TebagaIPP, P.Kebili]), stroke: C.band, pathLength: 1, 'stroke-dasharray': 1 }, planLines);
const elmed = el('path', { d: pathD([P.CapBon, P.Sicily]), stroke: C.elmed, pathLength: 1, 'stroke-dasharray': 1 }, planLines);
const ICON = {
  turbine: (g, col = C.teal) => { el('rect', { x: -2, y: -4, width: 4, height: 26, fill: col }, g); el('path', { d: 'M0,-4 L0,-24 M0,-4 L17,6 M0,-4 L-17,6', stroke: col, 'stroke-width': 5, 'stroke-linecap': 'round' }, g); el('circle', { r: 4, cy: -4, fill: '#fff', stroke: col, 'stroke-width': 2 }, g); },
  sun: g => { el('circle', { r: 13, fill: C.solar, stroke: '#fff', 'stroke-width': 2.5 }, g); el('circle', { r: 19, fill: 'none', stroke: C.solar, 'stroke-width': 2.5 }, g); },
  state: g => { el('circle', { r: 14, fill: '#fff', stroke: C.band, 'stroke-width': 4 }, g); el('circle', { r: 5, fill: C.band }, g); },
  hollow: g => { el('circle', { r: 15, fill: 'rgba(255,255,255,.55)', stroke: C.band, 'stroke-width': 3.5, 'stroke-dasharray': '5 4' }, g); },
  cement: g => { el('path', { d: 'M0,-15 L15,0 L0,15 L-15,0Z', fill: C.teal, stroke: '#fff', 'stroke-width': 2.5 }, g); el('path', { d: 'M-6,0 L-1.5,5 L6.5,-5', stroke: '#fff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, g); },
  cementNext: g => { el('path', { d: 'M0,-13 L13,0 L0,13 L-13,0Z', fill: 'rgba(255,255,255,.85)', stroke: '#5E6A66', 'stroke-width': 3, 'stroke-dasharray': '4 3' }, g); },
  plant: g => { el('path', { d: 'M-13,10 L-13,-2 L-5,-7 L-5,-2 L3,-7 L3,-2 L13,-2 L13,10Z', fill: '#4f5d63' }, g); el('rect', { x: 6, y: -16, width: 4, height: 12, fill: '#4f5d63' }, g); },
  flame: g => { el('path', { d: 'M0,-20 C11,-7 15,2 9,12 C5,18 -5,18 -9,12 C-15,2 -7,-7 0,-20Z', fill: '#E8742A' }, g); el('path', { d: 'M0,-6 C5,0 7,5 4,10 C2,13 -2,13 -4,10 C-7,5 -4,0 0,-6Z', fill: '#F6C24A' }, g); },
  oil: g => { el('path', { d: 'M-11,15 L0,-17 L11,15 M-7,5 L7,5 M-9,10 L9,10 M-4,-6 L4,-6', stroke: '#4f5d63', 'stroke-width': 3.2, fill: 'none', 'stroke-linejoin': 'round' }, g); el('circle', { cx: 13, cy: -13, r: 7, fill: C.solar, stroke: '#fff', 'stroke-width': 2 }, g); },
  drop: g => { el('path', { d: 'M0,-18 C5,-10 11,-3 11,4 C11,11 6,15 0,15 C-6,15 -11,11 -11,4 C-11,-3 -5,-10 0,-18Z', fill: C.water, stroke: '#fff', 'stroke-width': 2 }, g); },
  bolt: (g, col = C.gold) => { el('path', { d: 'M4,-20 L-10,3 L-1,3 L-5,20 L10,-4 L1,-4Z', fill: col, stroke: '#fff', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, g); },
  dot: (g, col = C.band) => { el('circle', { r: 7, fill: '#fff', stroke: col, 'stroke-width': 4 }, g); },
  pin: (g, col = C.coral) => { el('circle', { r: 26, fill: col, opacity: .25 }, g); el('circle', { r: 11, fill: col, stroke: '#fff', 'stroke-width': 3 }, g); },
};
function icon(kind, p, x, y, s = 1, col) { const g = el('g', { transform: `translate(${x},${y}) scale(${s})` }, p); ICON[kind](g, col); return g; }
function mapIcon(kind, pt, a, b, o = {}) { const g = add(a, b, { parent: mapTop, map: true, pt, pop: true, fi: .3, fo: .4, size: o.size || 1.2 }); ICON[kind](g, o.col); if (o.label) T(g, o.dx ?? 26, o.dy ?? 8, o.label, o.ls || 22, { w: 700, fam: 'head', fill: o.lcol || C.band, anchor: o.anchor || 'start' }); return g; }
function mapLabel(text, pt, a, b, o = {}) { const g = add(a, b, { parent: mapTop, map: true, pt, fi: .5, fo: .5, size: 1 }); const t = T(g, o.dx || 0, o.dy || 0, text, o.size || 26, { w: o.w || 700, fam: 'head', fill: o.fill || C.muted, anchor: o.anchor || 'middle', ls: o.ls ?? 4 });
  t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', o.halo || 'rgba(241,246,243,.85)'); t.setAttribute('stroke-width', 6); return g; }
function mapCallout(lines, pt, a, b, col, dx = 34, dy = -96) {   // boxed note anchored to a map point
  const g = add(a, b, { parent: mapTop, map: true, pt, fi: .4, size: 1 }); const wm = Math.max(...lines.map(s => measure(s, 20, 600))) + 30;
  el('path', { d: `M0,0 L${dx},${dy + 40}`, stroke: col, 'stroke-width': 3 }, g); el('rect', { x: dx, y: dy, width: wm, height: lines.length * 27 + 22, rx: 8, fill: '#fff', stroke: col, 'stroke-width': 3 }, g);
  lines.forEach((s, i) => T(g, dx + 15, dy + 32 + i * 27, s, 20, { w: i ? 400 : 700, fam: i ? 'body' : 'head', fill: i ? '#2b4747' : col })); return g; }
function mapArrow(from, to, col, a, b, label, bend = .25, o = {}) {
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2, dx = to[0] - from[0], dy = to[1] - from[1];
  const cx = mx - dy * bend, cy = my + dx * bend, d = `M${from[0]},${from[1]} Q${cx},${cy} ${to[0]},${to[1]}`;
  const path = el('path', { d, fill: 'none', stroke: col, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': 1 }, planLines);
  const head = add(a, b, { parent: mapTop, map: true, pt: to, fi: .2, size: 1 }); const ang = Math.atan2(to[1] - cy, to[0] - cx) * 180 / Math.PI;
  el('path', { d: 'M0,0 L-22,-11 L-22,11Z', fill: col, transform: `rotate(${ang})` }, head);
  if (label) { const lp = [lerp(lerp(from[0], cx, .5), lerp(cx, to[0], .5), .5), lerp(lerp(from[1], cy, .5), lerp(cy, to[1], .5), .5)];
    const lg = add(a + .6, b, { parent: mapTop, map: true, pt: lp, size: 1 }); const lines = label.split('\n'); const wmax = Math.max(...lines.map(s => measure(s, 21, 600)));
    el('rect', { x: (o.ldx || 0) - wmax / 2 - 14, y: (o.ldy || 0) - 30, width: wmax + 28, height: lines.length * 27 + 16, rx: 8, fill: '#fff', stroke: col, 'stroke-width': 2.5 }, lg);
    lines.forEach((s, i) => T(lg, o.ldx || 0, (o.ldy || 0) - 6 + i * 27, s, 21, { w: 600, anchor: 'middle' })); }
  OB.push({ g: path, inner: path, a, b, fi: .2, fo: .5, draw: t => { path.setAttribute('stroke-width', (6 / curS).toFixed(2)); path.setAttribute('stroke-dashoffset', (1 - ease(prog(t, a, a + 1.4))).toFixed(3)); } });
}

// ---------------------------------------------------------------- camera
const CB = country.getBBox();
const sFit = 840 / CB.height, AY = 551;
const V = { med: [G.views.med, sFit * .42, 960], fit: [G.views.fit, sFit, 700], fit2: [G.views.fit, sFit * .9, 640], north: [G.views.north, sFit * 2.5, 600],
  southgrid: [G.views.southgrid, sFit * 1.75, 620], barter: [ll(10.6, 36.75), sFit * 1.25, 600], deepsouth: [ll(9.6, 32.6), sFit * 1.3, 620], algeria: [G.views.med, sFit * .62, 760],
  mezz: [P.Mezzouna, sFit * 3.4, 640], south2: [ll(9.75, 32.85), sFit * 1.3, 620] };
const CAM = [];
const camKey = (t, v) => CAM.push([t, ...V[v]]);
camKey(0, 'med'); camKey(S(3) + .4, 'med'); camKey(S(3) + 3.6, 'fit2');
camKey(W(4, 'one pipeline') - .6, 'fit2'); camKey(W(4, 'one pipeline') + 1.0, 'algeria'); camKey(W(4, 'The government aims') - .3, 'algeria'); camKey(W(4, 'The government aims') + 1.0, 'fit2');
camKey(S(8) + .3, 'fit2'); camKey(S(8) + 2.6, 'mezz'); camKey(E(8), 'mezz');
camKey(S(12) - .05, 'fit'); camKey(S(12) + 1.6, 'north'); camKey(W(13, 'cement kilns') - .4, 'north'); camKey(W(13, 'cement kilns') + 1.0, 'fit'); camKey(E(13), 'fit');
camKey(S(14) - .05, 'fit'); camKey(S(14) + 1.6, 'southgrid'); camKey(W(15, 'solar panels at oilfields') - .6, 'southgrid'); camKey(W(15, 'solar panels at oilfields') + 1.0, 'south2'); camKey(E(15), 'south2');
camKey(S(21) - .05, 'fit'); camKey(S(21) + 2.0, 'barter'); camKey(S(30) - .4, 'barter'); camKey(S(30), 'fit'); camKey(DUR, 'fit');
function camAt(t) {
  for (let i = 0; i < CAM.length - 1; i++) { const [ta, ca, sa, xa] = CAM[i], [tb, cb, sb, xb] = CAM[i + 1];
    if (t <= tb) { const x = ease(prog(t, ta, tb)); return [[lerp(ca[0], cb[0], x), lerp(ca[1], cb[1], x)], Math.exp(lerp(Math.log(sa), Math.log(sb), x)), lerp(xa, xb, x)]; } }
  const l = CAM[CAM.length - 1]; return [l[1], l[2], l[3]];
}
const VEIL = [[S(9), E(11) + .1], [S(16), E(20) + .1], [S(23), DUR], [W(8, 'eight homes') - .7, E(8) + .1]];
const veilAt = t => Math.max(0, ...VEIL.map(([a, b]) => clamp((t - a) / .7) * (1 - clamp((t - b) / .6))));

// ---------------------------------------------------------------- the fifteen lines: pillar, base cost (US$ m, 2026), title, body, result
const PCOL = { 1: C.teal, 2: C.cobalt, 3: C.copper, 4: C.plum };
const LINES = {
  L1: [1, 115, 'Wind fleet', 'Repower Sidi Daoud; fund the recovery of the Kchabta and Metline farms STEG announced', '+0.26 TWh a year'],
  L2: [1, 77, 'Cooling and LED', 'Air-conditioner standard at EU level, checked at import; LED street lights', '0.16 TWh a year saved'],
  L3: [1, 40, 'Cement waste heat', 'Grant and guarantee for ≈70 MW at kilns, as Jbel Oust already does', '0.19 TWh a year saved'],
  L4: [2, 65, 'Grid links', 'Kebili exit line only once Tebaga is awarded; Skhira–Gabès 400 kV, first part of a line STEG plans', 'Link 2032 · outlet 2033'],
  L5: [2, 80, 'Tender delivery', 'Wind masts, a tender team, and a reserve covering ≈5 months of payments to the state’s wind farms', 'Gets 1.1 GW of state wind built'],
  L6: [2, 455, 'STEG solar', 'Mezzouna 300 MWp and Labba 400 MWp: our budget builds them, STEG owns them', '1.08 TWh a year'],
  L7: [2, 90, 'Public wind', '60 MW beside the state’s Ksar El Jeri farm: our budget, owned by STEG', '0.16 TWh a year'],
  L8: [2, 150, 'Battery', '250 MW / 750 MWh at Grombalia 2', 'Covers the summer evening'],
  L9: [2, 40, 'Oilfield solar', 'ETAP’s share of ≈100 MWp at El Borma, Adam and Nawara', '19 ktoe of Tunisian gas freed a year'],
  L10: [2, 45, 'New Algeria link', 'Jendouba–Chefia 400 kV', 'Emergency help ≈800 → 1,500 MW'],
  L11: [3, 312, 'Homes', 'Heat pump, 1-kWp solar panel, insulation and CO alarm, offered to ≈182,000 wood-heating homes; 70% public', 'The family pays ≈US$5 (≈15 dinars) a month'],
  L12: [3, 100, 'Rooftop solar', 'On-bill fund and rebates for homes today’s programme barely reaches', '+250 MW · +0.31 TWh a year'],
  L13: [3, 23, 'Village water', 'Solar pumps and tanks for ≈300 villages', '≈320,000 people'],
  L14: [4, 32, 'Algerian plant: preparation', 'Site, studies and contracts; connection only at financial close', 'No energy counted'],
  L15: [4, 70, 'Programme unit', 'Delivery unit, independent verification, community fund, grievance desks', '≈4% of the base cost'],
};
function lcard(p, x, y, w, code, o = {}) {
  const [pl, cost, title, body, result] = LINES[code], col = PCOL[pl], lines = wrap(body, 21, w - 56), h = 64 + lines.length * 28 + (o.noResult ? 12 : 42);
  const cg = card(p, x, y, w, h, { bar: col }); const bw = measure(code, 17, 700, 'head') + 22;
  el('rect', { x: x + 24, y: y + 20, width: bw, height: 30, rx: 15, fill: col }, cg); T(cg, x + 24 + bw / 2, y + 41, code, 17, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  T(cg, x + 36 + bw, y + 44, title, 24, { w: 700, fam: 'head' }); T(cg, x + w - 24, y + 44, `US$${cost} m`, 24, { w: 700, fam: 'head', fill: col, anchor: 'end' });
  lines.forEach((s, i) => T(cg, x + 28, y + 80 + i * 28, s, 21, { fill: '#2b4747' }));
  if (!o.noResult) T(cg, x + 28, y + 80 + lines.length * 28 + 14, result, 22, { w: 700, fam: 'head', fill: col });
  return h;
}
// when each line enters the running budget counter
const LKEY = { L1: W(12, 'Sidi Daoud'), L2: W(13, 'air conditioners'), L3: W(13, 'cement kilns'), L5: W(14, 'Tebaga and Ksar') + .2, L4: W(14, "Kebili's outlet"), L6: W(15, 'solar plants at Mezzouna'),
  L7: W(15, 'sixty-megawatt'), L9: W(15, 'solar panels at oilfields'), L8: W(17, 'proposed'), L10: W(17, 'roughly balanced') + 1.5, L11: S(18) + .6, L13: W(20, 'solar pumps'), L12: S(20) + 2.2,
  L14: S(23) + .6, L15: S(23) + .9 };

// ================================================================= EXHIBITS =================================================================
const RX = 1230, RW = 630, TOP = 166;     // right-hand card column when the map is on the left; content starts under the title band
// ---- Slide 1 (steps 1–2): title and the question
{ const g = add(0, S(3) + 1.2, { fi: 0, fo: 1.0 });
  el('rect', { x: 0, y: 72, width: 1920, height: 958, fill: C.night }, g);
  // right half: the map (as in the R3 thumbnail, drawn from our own data), the question below it
  const mapW = el('g', {}, g); const QX = 1400;
  el('ellipse', { cx: QX, cy: 360, rx: 330, ry: 300, fill: 'url(#halo)' }, mapW);
  const mi = el('g', {}, mapW); const cty = el('path', { d: G.country, fill: '#13393A', stroke: '#EAF3F0', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1 }, mi);
  const mbb = CB, msc = 520 / mbb.height, px_ = v => v / msc;
  mi.setAttribute('transform', `translate(${QX - (mbb.x + mbb.width / 2) * msc},${104 - mbb.y * msc}) scale(${msc})`); cty.setAttribute('stroke-width', px_(3));
  const tint = el('g', { opacity: 0 }, mi);
  for (const gv of G.govs) if (gv.wood >= 40) el('path', { d: gv.d, fill: '#D98A3D', 'fill-opacity': .22, stroke: '#D98A3D', 'stroke-opacity': .35, 'stroke-width': px_(1) }, tint);
  for (const code of ['41', '42', '43']) { const gv = G.govs.find(q_ => q_.code === code); el('path', { d: gv.d, fill: 'none', stroke: '#5BB8E8', 'stroke-width': px_(2.6), 'stroke-linejoin': 'round' }, tint); }
  const grid_ = el('g', { opacity: 0 }, mi); const KV2 = { '400': ['#8CC7BE', 2.2], '225': ['#4E8C85', 1.5] };
  for (const l of G.lines) if (KV2[l.kv]) el('path', { d: l.d, fill: 'none', stroke: KV2[l.kv][0], 'stroke-width': px_(KV2[l.kv][1]), 'stroke-linecap': 'round', opacity: .85 }, grid_);
  const dots_ = el('g', { opacity: 0 }, mi); const ln_ = (pts, col, w, dash) => el('path', { d: 'M' + pts.map(q_ => q_.join(',')).join('L'), stroke: col, 'stroke-width': px_(w), fill: 'none', 'stroke-linecap': 'round', 'stroke-dasharray': dash ? dash.map(px_).join(' ') : 'none', filter: 'url(#glow2)' }, dots_);
  ln_([P.Skhira, P.Gabes, P.TebagaIPP, P.Kebili], '#46C9BD', 6); ln_([P.Jendouba, P.Chefia], '#E05A3F', 5, [10, 6]); ln_([P.CapBon, P.Sicily], '#A98BD6', 4);
  const dt_ = (pt, r, col) => el('circle', { cx: pt[0], cy: pt[1], r: px_(r), fill: col, stroke: '#0B2626', 'stroke-width': px_(2.5), filter: 'url(#glow2)' }, dots_);
  [P.Mezzouna, P.Labba].forEach(pt => dt_(pt, 13, '#E0A030')); [P.SidiDaoud, P.Kchabta, P.Ridge].forEach(pt => dt_(pt, 9, '#46C9BD')); dt_(P.Grombalia, 9, '#F2D592'); dt_(P.JbelOust, 7, '#9FB3B0');
  for (const f of [ll(9.34, 31.677), ll(9.993, 31.395), ll(9.919, 31.051)]) { el('circle', { cx: f[0], cy: f[1], r: px_(10), fill: 'none', stroke: '#E0A030', 'stroke-width': px_(3) }, dots_); el('circle', { cx: f[0], cy: f[1], r: px_(4.5), fill: '#B9A58A' }, dots_); }
  const q = el('g', {}, g); TL(q, QX, 712, 'What does energy poverty look like in a country where almost every home has electricity?', 46, 800, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle', lh: 60 });
  const qline = el('rect', { x: QX, y: 900, width: 0, height: 6, rx: 3, fill: C.coral }, g);
  // left half: logo, team, the brief; names and roles on step 2
  const lg = el('image', { href: 'assets/logo_reversed.svg', x: 140, y: 150, width: 340, height: 256 }, g);
  const sea = el('g', {}, g); el('image', { href: 'assets/sea_logo.svg', x: 600, y: 222, width: 300, height: 136 }, sea); T(sea, 604, 390, 'SWITCH GLOBAL COMPETITION 2026 · FINALS', 13, { w: 700, fam: 'head', fill: '#B9D3CC', ls: 1.5 });
  const mnt = el('g', {}, g); T(mnt, 140, 894, 'Mentor: Andrew Slaughter', 21, { w: 600, fill: '#B9D3CC' });
  const t1 = T(g, 140, 480, 'TEAM 199 · THE UNIVERSITY OF TEXAS AT AUSTIN', 22, { w: 700, fam: 'head', fill: C.acc, ls: 3 });
  const t2 = el('g', {}, g); T(t2, 140, 548, 'A ten-year energy plan for Tunisia', 44, { w: 700, fam: 'head', fill: '#fff' }); T(t2, 140, 596, '2027–2036 · up to US$2.3 billion', 28, { w: 600, fam: 'head', fill: '#B9D3CC' });
  const NM = [['Fehmi Ozbayrak', 'Chair of the Advisory Council', "I'm Fehmi"], ['Yevgeny Samarkin', 'Energy systems', 'Yevgeny'], ['Jackson Richardson', 'Homes and communities', 'Jackson'], ['Yiya Huang', 'Partnerships and finance', 'Yiya']];
  const names = NM.map(([n, r, k], i) => { const gg = el('g', {}, g); const x = 140 + (i % 2) * 400, y = 700 + Math.floor(i / 2) * 96; el('rect', { x: x - 18, y: y - 30, width: 5, height: 62, rx: 2, fill: C.acc }, gg); T(gg, x, y, n, 27, { w: 700, fam: 'head', fill: '#fff' }); T(gg, x, y + 32, r, 20, { fill: C.acc }); return { gg, k }; });
  lastOB().draw = t => { const s1 = ST[1].speech, k1 = W(1, 'almost every');
    q.setAttribute('opacity', prog(t, .5, 1.4)); const ql = 560 * ease(prog(t, k1 - .2, k1 + 1.2)); qline.setAttribute('x', QX - ql / 2); qline.setAttribute('width', ql);
    cty.setAttribute('stroke-dashoffset', 1 - ease(prog(t, s1 - .2, s1 + 2.2))); cty.setAttribute('fill-opacity', prog(t, s1 + 1.4, s1 + 2.4)); tint.setAttribute('opacity', prog(t, s1 + 2.0, s1 + 2.8));
    grid_.setAttribute('opacity', prog(t, s1 + 2.4, s1 + 3.2)); dots_.setAttribute('opacity', prog(t, E(1) - .8, E(1)));
    lg.setAttribute('opacity', ease(prog(t, E(1) - .4, E(1) + .6))); sea.setAttribute('opacity', ease(prog(t, E(1) - .2, E(1) + .8))); mnt.setAttribute('opacity', prog(t, W(2, 'Yiya') + .2, W(2, 'Yiya') + .8)); t1.setAttribute('opacity', prog(t, S(2), S(2) + .6)); t2.setAttribute('opacity', prog(t, W(2, 'from UT Austin') - .4, W(2, 'from UT Austin') + .4));
    names.forEach(nm => { const k = W(2, nm.k); nm.gg.setAttribute('opacity', prog(t, k - .2, k + .4).toFixed(2)); }); }; }

// ---- Slide 2 (steps 3–7): Tunisia, with the eight factors lighting up
mapLabel('ALGERIA', G.labels.ALGERIA, S(3) + .6, W(4, 'The government aims') + .4); mapLabel('LIBYA', G.labels.LIBYA, S(3) + .6, E(3) + .4); mapLabel('SICILY', G.labels.SICILY, S(3) + .6, E(3) + .4);
mapLabel('Mediterranean Sea', ll(11.9, 33.55), S(3) + .8, E(3) + .4, { w: 600, ls: 2, size: 24, anchor: 'start' });
mapLabel('TUNISIA', ll(9.15, 32.6), S(3) + 3.0, E(3) + .4, { fill: C.band, size: 40, ls: 12 });
{ const c = bigCard(add(S(3) + 2.0, E(3), { slide: 60 }), RX, TOP, RW, { label: 'TUNISIA', big: '0', sub: 'people, on the Mediterranean between Algeria and Libya, facing Sicily', src: 'World Bank, World Development Indicators, 2025', col: C.teal });
  c.bigT.textContent = '12.3 million'; }
{ const g = add(S(3) + 2.0, E(3), { slide: -60 }); const X0 = 40, y = TOP + 4, W0 = 380, cg = card(g, X0, y, W0, 400, { bar: C.ink });   // not spoken: Tunisia's energy imports, for Q&A
  T(cg, X0 + 30, y + 40, 'Energy imports, 2024', 22, { w: 700, fam: 'head' });
  const parts = [['Petroleum products', 4045, C.copper], ['Natural gas', 3474, C.gas], ['Crude oil', 775, '#5E4B3C'], ['Electricity', 241, C.cobalt]], tot = 8535, cx = X0 + W0 / 2, cy = y + 150, r = 84, ri = 50; let a0 = -Math.PI / 2;
  parts.forEach(([n, v, col], i) => { const a1 = a0 + 2 * Math.PI * v / tot, big = a1 - a0 > Math.PI ? 1 : 0, P_ = (a, rr) => `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
    el('path', { d: `M${P_(a0, r)} A${r},${r} 0 ${big} 1 ${P_(a1, r)} L${P_(a1, ri)} A${ri},${ri} 0 ${big} 0 ${P_(a0, ri)}Z`, fill: col, stroke: '#fff', 'stroke-width': 2 }, cg); a0 = a1;
    const ly = y + 272 + i * 29; el('rect', { x: X0 + 30, y: ly - 14, width: 16, height: 16, rx: 3, fill: col }, cg); T(cg, X0 + 56, ly, n, 19, { w: 600 }); T(cg, X0 + W0 - 30, ly, Math.round(100 * v / tot) + '%', 19, { w: 700, fam: 'head', anchor: 'end' }); });
  T(cg, cx, cy + 4, '56%', 26, { w: 700, fam: 'head', anchor: 'middle' }); T(cg, cx, cy + 25, 'oil', 15, { fill: C.muted, anchor: 'middle' });
  T(cg, X0 + 30, y + 386, 'Oil products mostly fuel transport', 16, { fill: C.muted, italic: true }); }
const URBAN = ['11', '12', '13', '14', '15', '17', '31', '32', '34'], INTERIOR = ['41', '42', '43', '21', '22', '23', '24', '61', '62', '63', '52', '53'];
{ const g = add(W(3, 'Most of its') - .2, E(3), { slide: 60 }); const y = 470, cg = card(g, RX, y, RW, 230, { bar: C.teal });
  el('rect', { x: RX + 34, y: y + 36, width: 34, height: 34, rx: 6, fill: C.teal, opacity: .75 }, cg); T(cg, RX + 86, y + 62, 'The coast: towns and cities', 26, { w: 700, fam: 'head' }); T(cg, RX + 86, y + 92, 'most of the people and industry', 21, { fill: C.muted });
  el('rect', { x: RX + 34, y: y + 124, width: 34, height: 34, rx: 6, fill: C.copper, opacity: .75 }, cg); T(cg, RX + 86, y + 150, 'The interior and the south', 26, { w: 700, fam: 'head' }); T(cg, RX + 86, y + 180, 'more rural, poorer, less well served', 21, { fill: C.muted });
  T(cg, RX + 34, y + 214, 'Households by area: INS census 2024', 15, { fill: C.muted }); }
{ const g = add(W(3, 'almost every home') - .3, E(3), { rise: 20 }); const y = 720, cg = card(g, RX, y, RW, 110, { fill: C.teal });
  T(cg, RX + 30, y + 72, '97.7%', 54, { w: 700, fam: 'head', fill: '#fff' }); T(cg, RX + 250, y + 50, 'of homes are connected', 23, { w: 600, fill: '#fff' }); T(cg, RX + 250, y + 80, 'to the grid (INS census 2024)', 20, { fill: '#E3F4F1' });
  const ar = el('g', {}, g); el('path', { d: `M${RX - 330},${y - 60} Q${RX - 140},${y - 40} ${RX - 16},${y + 50}`, stroke: C.teal, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, ar); el('path', { d: `M${RX - 6},${y + 58} l-26,-6 l14,-20z`, fill: C.teal }, ar);
  T(ar, RX - 330, y - 76, 'The grid reaches almost every home', 20, { w: 700, fam: 'head', fill: C.teal, anchor: 'middle' }); }
['Tunis', 'Sousse', 'Sfax'].forEach((n, i) => mapIcon('dot', P[n], W(3, 'Most of its') + .3 + i * .3, E(3) + .2, { label: n, size: 1.1, ls: 22, dx: 18, dy: 8 }));
// step 4: gas and Algeria, then the renewables goal and plans that stall (security, roadblocks)
const T4 = W(4, 'The government aims') - .5;   // rehearsal 4 Dec: the renewables part (and the gas card's exit) 0.5 s earlier
G.gasplants.forEach((pt, i) => mapIcon('plant', pt, S(4) + .4 + (i % 9) * .1, T4 + .3, { size: 1.15 }));
{ const g = add(S(4) + .2, T4 - .1, { slide: 60 }); const cg = card(g, RX, TOP, RW, 470, { bar: C.gas });
  T(cg, RX + 34, TOP + 46, 'WHERE ELECTRICITY COMES FROM', 18, { w: 700, fam: 'head', fill: C.gas, ls: 2.5 });
  const R = 82, CX = RX + 140, CY = TOP + 160, circ = 2 * Math.PI * R; el('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: '#DCE8E3', 'stroke-width': 34 }, cg);
  const arc = el('circle', { cx: CX, cy: CY, r: R, fill: 'none', stroke: C.gas, 'stroke-width': 34, 'stroke-dasharray': `0 ${circ}`, transform: `rotate(-90 ${CX} ${CY})` }, cg);
  const pct = T(cg, CX, CY + 15, '0%', 42, { w: 700, fam: 'head', anchor: 'middle' }); T(cg, RX + 270, TOP + 150, 'natural gas', 28, { w: 700, fam: 'head', fill: C.gas }); T(cg, RX + 270, TOP + 184, 'solar, wind, hydro: the rest', 20, { fill: C.muted });
  T(cg, RX + 34, TOP + 296, "Tunisia's own gas output (2025 = 100)", 21, { w: 600 });
  const bars = Array.from({ length: 6 }, (_, i) => { const v = 100 * Math.pow(.93, i), x = RX + 44 + i * 92; const r = el('rect', { x, y: TOP + 430, width: 60, height: 0, rx: 5, fill: i ? C.coral : C.grey }, cg);
    T(cg, x + 30, TOP + 455, String(2025 + i), 16, { anchor: 'middle', fill: C.muted }); const vt = T(cg, x + 30, TOP + 420, '', 17, { anchor: 'middle', w: 600 }); return { r, v, vt }; });
  lastOB().draw = t => { const a = ease(prog(t, S(4) + .5, W(4, 'made from gas') + .8)) * .946; arc.setAttribute('stroke-dasharray', `${(circ * a).toFixed(1)} ${circ}`); pct.textContent = Math.round(a * 100) + '%';
    bars.forEach((b, i) => { const x = ease(prog(t, W(4, 'running down') + i * .2, W(4, 'running down') + .6 + i * .2)), h = b.v * .95 * x; b.r.setAttribute('height', h.toFixed(1)); b.r.setAttribute('y', (TOP + 430 - h).toFixed(1)); b.vt.setAttribute('y', (TOP + 422 - h).toFixed(1)); b.vt.textContent = x > .97 ? Math.round(b.v) : ''; }); }; }
{ const g = add(W(4, 'now supplies') - .3, T4 - .1, { rise: 20 }); const y = TOP + 488, cg = card(g, RX, y, RW, 140, { fill: C.gas });
  const big = T(cg, RX + 30, y + 88, '0%', 56, { w: 700, fam: 'head', fill: '#fff' }); T(cg, RX + 200, y + 46, 'of the gas Tunisia uses comes from', 22, { fill: '#fff', w: 600 }); T(cg, RX + 200, y + 76, 'Algeria, through one pipeline', 22, { fill: '#fff', w: 600 });
  T(cg, RX + 200, y + 112, 'contract to 2027, or 2029 if extended', 19, { fill: '#EEF5DD' });
  lastOB().draw = t => { big.textContent = Math.round(77 * ease(prog(t, W(4, 'now supplies'), W(4, 'now supplies') + 1.4))) + '%'; }; }
mapLabel('TransMed pipeline', G.transmed.onshore[Math.floor(G.transmed.onshore.length * .5)], W(4, 'one pipeline') - .3, T4, { fill: '#4E6A1A', size: 24, ls: 1, dx: 110, anchor: 'start' });
mapLabel('Gas from Algeria', G.transmed.algeria[1], W(4, 'So Algeria') - .4, T4, { fill: '#4E6A1A', size: 24, ls: 1, dy: -26 });
{ const g = add(T4 - .1, E(4), { slide: 60 }); const cg = card(g, RX, TOP, RW, 176, { bar: C.solar });
  T(cg, RX + 34, TOP + 44, 'Renewable share of electricity', 23, { w: 700, fam: 'head' });
  const b1 = el('rect', { x: RX + 170, y: TOP + 70, width: 0, height: 32, rx: 5, fill: C.solar }, cg), b2 = el('rect', { x: RX + 170, y: TOP + 120, width: 0, height: 32, rx: 5, fill: 'none', stroke: C.solar, 'stroke-width': 3, 'stroke-dasharray': '8 5' }, cg);
  T(cg, RX + 34, TOP + 94, '2025', 20, { w: 600 }); T(cg, RX + 34, TOP + 144, '2030 goal', 20, { w: 600 }); const v1 = T(cg, 0, TOP + 94, '', 20, { w: 700 }), v2 = T(cg, 0, TOP + 144, '', 20, { w: 700 });
  lastOB().draw = t => { const k1 = ease(prog(t, W(4, 'renewable power') - .6, W(4, 'renewable power') + .3)), k2 = ease(prog(t, W(4, 'aims to grow') - .7, W(4, 'aims to grow') + .3));
    b1.setAttribute('width', (5.4 * 11 * k1).toFixed(1)); b2.setAttribute('width', (35 * 11 * k2).toFixed(1)); v1.setAttribute('x', RX + 182 + 5.4 * 11 * k1); v2.setAttribute('x', RX + 182 + 35 * 11 * k2);
    v1.textContent = k1 > .9 ? '5.4%' : ''; v2.textContent = k2 > .9 ? '35%' : ''; }; }
// (the Kairouan card was removed at the 4 Dec rehearsal: the map keeps the Kairouan icon and 'Financing took 4 years!')
mapIcon('hollow', P.TebagaWind, W(4, 'its plants keep') - .7, E(4) + .2, { label: 'Tebaga wind · 600 MW', size: 1.1, ls: 19, dy: 40, anchor: 'end', dx: -12 });
mapIcon('hollow', P.KEJWind, W(4, 'its plants keep') - .5, E(4) + .2, { label: 'Ksar El Jeri wind · 500 MW', size: 1.1, ls: 19, dy: -24, anchor: 'start', dx: 18 });
mapIcon('sun', P.Kairouan, W(4, 'but its plants') - .8, E(4) + .2, { label: 'Kairouan solar', size: 1.0, ls: 19, dx: 24 });
mapLabel('Financing took 4 years!', P.Kairouan, W(4, 'but its plants') - .1, E(4) + .2, { fill: C.coral, size: 19, ls: 0, w: 700, dx: 24, dy: 30, anchor: 'start' });
{ const g = add(W(4, 'its plants keep') - .2, E(4), { rise: 16 }); const y = TOP + 196, cg = card(g, RX, y, RW, 64, {});
  icon('hollow', cg, RX + 40, y + 32, 1); T(cg, RX + 70, y + 40, "The state's chosen wind farms: tendered, not yet built", 20, { w: 600 }); }
// step 5: connected, but not well served: wood and charcoal, carbon monoxide, then water (accessibility, safety, service quality)
const T5 = W(5, 'Water is the other');
{ const g = add(W(5, 'Almost a quarter') - .3, E(5), { slide: 60 }); const cg = card(g, RX, TOP, RW, 148, { fill: C.copper });
  T(cg, RX + 30, TOP + 86, '≈1 in 4', 60, { w: 700, fam: 'head', fill: '#fff' }); T(cg, RX + 300, TOP + 60, 'homes heat mainly with', 22, { w: 600, fill: '#fff' }); T(cg, RX + 300, TOP + 90, 'wood or charcoal in winter', 22, { w: 600, fill: '#fff' });
  T(cg, RX + 30, TOP + 128, 'INS census 2024 · map: share by governorate', 15, { fill: '#FBE7D6' }); }
{ const g = add(W(5, 'carbon monoxide') - .4, E(5), { rise: 20 }); miniCard(g, RX, TOP + 162, RW, 'Carbon monoxide', 'STEG warns families every winter: a brazier in a closed room can poison silently', C.coral, { src: 'STEG safety guidance; WHO indoor-air guidelines' }); }
{ const g = add(W(5, 'Almost a quarter') + .4, W(5, 'carbon monoxide') - .3, { rise: 30, fi: .5 }); const x = 56, y = TOP + 20, w = 300, h = 394;   // photo pop-up: a kanoun (brazier), credited in place
  el('rect', { x: x - 12, y: y - 12, width: w + 24, height: h + 74, rx: 6, fill: '#fff', filter: 'url(#sh)' }, g); el('image', { href: 'assets/kanoun.jpg', x, y, width: w, height: h, preserveAspectRatio: 'xMidYMid slice' }, g);
  T(g, x, y + h + 26, 'A kanoun, a charcoal brazier', 15, { w: 700, fam: 'head' }); T(g, x, y + h + 48, 'Photo: Habib M’henni · CC BY-SA 3.0 · Wikimedia', 12.5, { fill: C.muted }); }
{ const g = add(W(5, 'Almost a quarter') + 1.0, W(5, 'carbon monoxide') - .3, { rise: 30, fi: .5 }); const x = 56, y = TOP + 490, w = 300, h = 200;   // photo: a troglodyte home's room, Matmata
  el('rect', { x: x - 12, y: y - 12, width: w + 24, height: h + 66, rx: 6, fill: '#fff', filter: 'url(#sh)' }, g); el('image', { href: 'assets/matmata_room.jpg', x, y, width: w, height: h, preserveAspectRatio: 'xMidYMid slice' }, g);
  T(g, x, y + h + 24, 'A home in Matmata, in the south', 15, { w: 700, fam: 'head' }); T(g, x, y + h + 44, 'Photo: Kim S · CC BY-SA 2.0 · Wikimedia', 12.5, { fill: C.muted }); }
newsObj('N11', W(5, 'carbon monoxide') - .2, E(5), 44, TOP + 20, 392, .8, 1.4, -60);   // a real report, quoted and translated
G.govs.filter(g => g.wood >= 45).forEach((g, i) => mapIcon('flame', g.c, W(5, 'wood or charcoal') + .3 + i * .12, T5 + .2, { size: 1.0 }));
['41', '42', '43'].forEach((code, i) => { const gv = G.govs.find(q => q.code === code); const pth = el('path', { d: gv.d, fill: 'url(#hatchW)', 'fill-opacity': 0, stroke: C.water, 'stroke-opacity': 0 }, mapG);
  OB.push({ g: pth, inner: pth, a: T5 + .2 + i * .3, b: E(5), fi: .6, fo: .4, draw: () => { pth.setAttribute('fill-opacity', .9); pth.setAttribute('stroke-opacity', 1); pth.setAttribute('stroke-width', (3 / curS).toFixed(2)); } }); });
mapLabel('Kairouan · 70%', P.Kairouan, T5 + .5, E(5), { fill: C.band, size: 22, ls: 1, dy: -26 }); mapLabel('Kasserine · 57%', P.Kasserine, T5 + .7, E(5), { fill: C.band, size: 22, ls: 1, dy: -26 });
mapLabel('Sidi Bouzid · 49%', P.SidiBouzid, T5 + .9, E(5), { fill: C.band, size: 22, ls: 1, dy: 40 }); mapLabel('Tunis · 97%', P.Tunis, W(5, 'in Tunis') - .2, E(5), { fill: C.teal, size: 22, ls: 1, dy: -26 });
// wood-heating share written on each governorate while the map is coloured (the four small Greater Tunis governorates are left unlabelled)
G.govs.filter(g => !['11', '12', '13', '14'].includes(g.code)).forEach(g => mapLabel(Math.round(g.wood) + '%', g.c, W(5, 'Almost a quarter') + .2, T5 - .2, { fill: '#2b2b2b', size: 17, ls: 0, w: 700, dy: g.wood >= 45 ? 36 : 0 }));
{ const g = add(T5 - .2, E(5), { slide: 60 }); const y = TOP + 330, cg = card(g, RX, y, RW, 220, { bar: C.water });
  T(cg, RX + 34, y + 44, 'Homes on the national water network', 23, { w: 700, fam: 'head' });
  const rows = [['Sidi Bouzid', 49, C.water, W(5, 'In Sidi Bouzid')], ['Tunis', 97, C.teal, W(5, 'in Tunis')]];
  const bs = rows.map(([n, v, col, key], i) => { const yy = y + 66 + i * 64; T(cg, RX + 34, yy + 32, n, 21, { w: 600 }); const r = el('rect', { x: RX + 170, y: yy, width: 0, height: 44, rx: 6, fill: col }, cg); const vt = T(cg, 0, yy + 32, '', 26, { w: 700, fam: 'head' }); return { r, v, vt, key }; });
  T(cg, RX + 34, y + 204, 'SONEDE, INS census 2024 · hatched: Kairouan 70%, Kasserine 57%, Sidi Bouzid 49%', 15, { fill: C.muted });
  lastOB().draw = t => bs.forEach(b => { const k = ease(prog(t, b.key - .5, b.key + .5)); b.r.setAttribute('width', b.v * 3.9 * k); b.vt.setAttribute('x', RX + 182 + b.v * 3.9 * k); b.vt.textContent = k > .1 ? Math.round(b.v * k) + '%' : ''; }); }
// step 6: these problems feed one another, starting with gas: cost to supply against selling price; CO₂ (affordability, environment)
G.gasplants.forEach((pt, i) => mapIcon('plant', pt, W(6, 'Last year') + (i % 9) * .08, E(6) + .3, { size: 1.15 }));
G.gasplants.forEach((pt, i) => { const g = add(W(6, 'carbon dioxide') - .4 + (i % 5) * .06, E(6) + .3, { parent: mapTop, map: true, pt, fi: .4, fo: .4, size: 1.15 });   // CO₂ rising from the gas plants
  const pf = [0, 1, 2].map(() => el('circle', { cx: 0, cy: 0, r: 6, fill: '#7d878b' }, g));
  lastOB().draw = (t, u) => pf.forEach((c, j) => { const ph = (u * .55 + j / 3 + i * .13) % 1; c.setAttribute('cx', (9 + ph * 12).toFixed(1)); c.setAttribute('cy', (-24 - ph * 50).toFixed(1)); c.setAttribute('r', (5 + ph * 10).toFixed(1)); c.setAttribute('opacity', (.6 * Math.min(1, ph * 5) * (1 - ph)).toFixed(2)); }); });
{ const g = add(W(6, 'debts') - .3, E(6), { rise: 20 }); const y = TOP + 262, cg = card(g, RX, y, RW, 96, { fill: C.coral });
  T(cg, RX + 30, y + 64, 'US$2.4 bn', 48, { w: 700, fam: 'head', fill: '#fff' }); T(cg, RX + 300, y + 42, 'STEG’s debts, and rising', 22, { w: 600, fill: '#fff' }); T(cg, RX + 300, y + 72, 'TND 7.3 bn, June 2026', 19, { fill: '#FDE3DC' }); }
{ const g = add(W(6, 'Last year') - .3, E(6), { slide: 60 }); const a = card(g, RX, TOP, RW, 250, { bar: C.coral });
  T(a, RX + 34, TOP + 46, 'Per kilowatt-hour, 2025 (US cents)', 23, { w: 700, fam: 'head' });
  const b1 = el('rect', { x: RX + 200, y: TOP + 76, width: 0, height: 50, rx: 6, fill: C.coral }, a), b2 = el('rect', { x: RX + 200, y: TOP + 146, width: 0, height: 50, rx: 6, fill: C.teal }, a);
  T(a, RX + 34, TOP + 110, 'Cost to supply', 21, { w: 600 }); T(a, RX + 34, TOP + 180, 'Selling price', 21, { w: 600 });
  const v1 = T(a, 0, TOP + 112, '', 28, { w: 700, fam: 'head' }), v2 = T(a, 0, TOP + 182, '', 28, { w: 700, fam: 'head' });
  const note = T(a, RX + 34, TOP + 232, 'The state budget covers the gap', 17, { fill: C.muted, italic: true });
  lastOB().draw = t => { const sc = 22, k1 = ease(prog(t, W(6, 'paid fifteen') - .2, W(6, 'paid fifteen') + .9)), k2 = ease(prog(t, W(6, 'sold it') - .2, W(6, 'sold it') + .9));
    b1.setAttribute('width', (15.2 * sc * k1).toFixed(1)); b2.setAttribute('width', (9.7 * sc * k2).toFixed(1)); v1.setAttribute('x', RX + 212 + 15.2 * sc * k1); v2.setAttribute('x', RX + 212 + 9.7 * sc * k2);
    v1.textContent = k1 > .05 ? (15.2 * k1).toFixed(1) + '¢' : ''; v2.textContent = k2 > .05 ? (9.7 * k2).toFixed(1) + '¢' : ''; note.setAttribute('opacity', prog(t, W(6, 'sold it') + .8, W(6, 'sold it') + 1.4)); }; }
{ const g = add(W(6, 'carbon dioxide') - .4, E(6), { rise: 20 }); const y = TOP + 376, cg = card(g, RX, y, RW, 110, { fill: C.gas });
  T(cg, RX + 30, y + 72, '8.4 Mt', 54, { w: 700, fam: 'head', fill: '#fff' }); T(cg, RX + 236, y + 50, 'of CO₂ a year from', 23, { w: 600, fill: '#fff' }); T(cg, RX + 236, y + 80, 'gas-fired power (2025, our model)', 20, { fill: '#EEF5DD' }); }
// step 7: it shows in the grid (reliability, service quality, security)
newsObj('N2', W(7, 'This July') - .5, W(7, 'In 2023') - .2, RX, TOP, RW, 1.4, 2.0);
newsObj('N1', W(7, 'In 2023') + .1, E(7), RX, TOP, RW, 1.0, 1.6);
{ const A0 = ll(7.6, 36.4), mx = Math.max(...subEls.map(q_ => dist(q_.p, A0))); subEls.forEach(q_ => { q_.dA = dist(q_.p, A0) / mx; }); }
mapLabel('BLACKOUT · 2023', ll(9.55, 34.35), W(7, 'In 2023') + .3, W(7, 'Algeria had') + 1.6, { fill: '#FFB4A3', size: 34, ls: 6, halo: 'rgba(7,24,24,.7)' });
mapArrow(ll(7.0, 36.15), ll(8.72, 36.5), C.gold, W(7, 'Algeria had') - .1, E(7), 'More than 800 MW\nfrom Algeria', -.25, { ldy: 70, ldx: -20 });
// factor chips along the bottom (steps 3–8): each lights on its own words
const FACT = ['Accessibility', 'Environment', 'Service quality', 'Reliability', 'Affordability', 'Safety', 'Security', 'Roadblocks'];
const FON = [[6, 4, W(4, 'made from gas')], [7, 4, T4], [0, 5, W(5, 'Almost a quarter')], [5, 5, W(5, 'carbon monoxide')], [2, 5, T5], [4, 6, W(6, 'paid fifteen')], [1, 6, W(6, 'carbon dioxide')],
  [2, 7, W(7, 'This July')], [3, 7, W(7, 'cut power')], [6, 7, W(7, 'In 2023')], ...FACT.map((_, i) => [i, 8, S(8) + .4]), ...FACT.map((_, i) => [i, 9, S(9)])];
{ const g = add(S(3) + 1.0, E(9), { fi: .8 }); const fx = i => 300 + i * 198, fw = 186;     // in the title band (steps 3-9), in place of a slide title
  el('rect', { x: 0, y: 72, width: 1920, height: 76, fill: 'rgba(226,237,233,.96)' }, g); el('rect', { x: 0, y: 147, width: 1920, height: 2, fill: C.rule }, g);
  T(g, 40, 106, 'THE EIGHT FACTORS', 16, { w: 700, fam: 'head', fill: C.band, ls: 1.5 }); T(g, 40, 128, 'OF ENERGY POVERTY', 13, { w: 700, fam: 'head', fill: C.muted, ls: 1.5 });
  const chips_ = FACT.map((n, i) => { const gg = el('g', {}, g); const bg = el('rect', { x: fx(i), y: 88, width: fw, height: 44, rx: 22, fill: C.card, stroke: C.rule, 'stroke-width': 2 }, gg);
    const tx = T(gg, fx(i) + fw / 2, 116, n, 18, { w: 700, fam: 'head', fill: C.muted, anchor: 'middle' }); return { bg, tx, i }; });
  const first = FACT.map((_, i) => Math.min(...FON.filter(f => f[0] === i).map(f => f[2])));
  lastOB().draw = t => { const id = STEPS[stepAt(t)].id;
    chips_.forEach(c => { const on = t >= first[c.i] - .2; const now = id !== 8 && id !== 9 && FON.some(f => f[0] === c.i && f[1] === id && t >= f[2] - .2);
      c.bg.setAttribute('fill', on ? (now ? C.coral : C.band) : C.card); c.bg.setAttribute('stroke', on ? (now ? C.coral : C.band) : C.rule); c.tx.setAttribute('fill', on ? '#fff' : C.muted); }); }; }

// ---- the home (illustration): 'problem' (step 8), 'transform' (step 17), 'final' (step 32)
function home(a, b, mode, tid) {
  const final = mode === 'final', K = (ph) => W(tid, ph);
  // the scene follows the words: winter night, summer afternoon, summer evening
  const KF = mode === 'problem' ? [[a, 'night'], [K('nothing cools') - .3, 'day']]
    : mode === 'transform' ? [[a, 'night'], [K('cools in summer') - .3, 'day'], [W(20, 'On hot summer evenings') - .3, 'dusk']]
    : [[a, 'night'], [K('summer afternoon') - .3, 'day'], [K('evening peak') - .3, 'dusk']];
  const SC = ['night', 'day', 'dusk'], SEASON = { night: 'Winter night', day: 'Summer afternoon', dusk: 'Summer evening' };
  const wts = t => { let cur = KF[0][1], prev = cur, k = 1; for (const [tk, sc] of KF) if (t >= tk) { prev = cur; cur = sc; k = prog(t, tk, tk + .9); } const w = { night: 0, day: 0, dusk: 0 }; w[cur] += k; w[prev] += 1 - k; return { w, cur: k > .5 ? cur : prev }; };
  const mix = (w, cols) => { const c = [0, 0, 0]; SC.forEach(sc => { const h = cols[sc]; for (let i = 0; i < 3; i++) c[i] += w[sc] * parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16); }); return `rgb(${c.map(v => Math.round(v)).join(',')})`; };
  const g = add(a, b, { fi: .7 }); const ox = 90, oy = 160, H0 = 760;
  const skies = SC.map(sc => el('rect', { x: ox, y: oy, width: 1060, height: H0, rx: 16, fill: `url(#${{ night: 'skyWinter', day: 'skySummer', dusk: 'skyDusk' }[sc]})`, opacity: 0 }, g));
  const stars = el('g', {}, g); for (let i = 0; i < 16; i++) el('circle', { cx: ox + 40 + ((i * 397) % 980), cy: oy + 110 + ((i * 173) % 200), r: 1.6 + (i % 3) * .6, fill: '#fff', opacity: .7 }, stars);
  const moon = el('circle', { cx: ox + 990, cy: oy + 150, r: 30, fill: '#E9E4C8' }, g);
  const sun = el('g', {}, g); el('circle', { cx: ox + 960, cy: oy + 170, r: 80, fill: '#FFE9A0', opacity: .35 }, sun); el('circle', { cx: ox + 960, cy: oy + 170, r: 44, fill: '#FFD24A' }, sun);
  const lowSun = el('circle', { cx: ox + 110, cy: oy + 612, r: 58, fill: '#FF9A4A' }, g);
  const ground = el('rect', { x: ox, y: oy + 630, width: 1060, height: H0 - 630, fill: '#3B3A33' }, g);
  const canopies = [[ox + 60, 0.9], [ox + 1000, .85]].map(([x, s]) => { const tg = el('g', { transform: `translate(${x},${oy + 640}) scale(${s})` }, g);   // olive trees
    el('rect', { x: -5, y: -10, width: 10, height: 40, fill: '#5B4A36' }, tg); return el('ellipse', { cx: 0, cy: -40, rx: 48, ry: 34, fill: '#4B5E45' }, tg); });
  const hx0 = ox + 220, hy0 = oy + 290, hw = 600, hh = 340, labs = [];
  el('path', { d: `M${hx0 - 40},${hy0} L${hx0 + hw / 2},${hy0 - 160} L${hx0 + hw + 40},${hy0}Z`, fill: '#B65C3A' }, g);
  const ins = el('path', { d: `M${hx0},${hy0 - 6} L${hx0 + hw / 2},${hy0 - 142} L${hx0 + hw},${hy0 - 6}`, fill: 'none', stroke: '#F2D49B', 'stroke-width': 18, 'stroke-dasharray': '14 8', opacity: 0 }, g);
  el('rect', { x: hx0, y: hy0, width: hw, height: hh, fill: '#EFE5D3' }, g);
  const room = el('rect', { x: hx0 + 24, y: hy0 + 24, width: hw - 48, height: hh - 48, fill: '#3E3730' }, g);
  const warmG = el('rect', { x: hx0 + 24, y: hy0 + 24, width: hw - 48, height: hh - 48, fill: 'url(#warm)', opacity: 0 }, g);
  const win = el('rect', { x: hx0 + 70, y: hy0 + 70, width: 130, height: 110, fill: '#22384A', stroke: '#C8B89A', 'stroke-width': 8 }, g);
  el('line', { x1: hx0 + 135, x2: hx0 + 135, y1: hy0 + 70, y2: hy0 + 180, stroke: '#C8B89A', 'stroke-width': 6 }, g);
  const heat = el('g', { opacity: 0 }, g); [0, 1, 2, 3].forEach(i => el('path', { d: `M${hx0 + 250 + i * 70},${hy0 + 270} q12,-18 0,-36 q-12,-18 0,-36 q12,-18 0,-36`, fill: 'none', stroke: '#E8742A', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: .55 }, heat));
  const hotLab = el('g', { opacity: 0 }, g); el('rect', { x: hx0 + 330, y: hy0 + 196, width: 220, height: 48, rx: 24, fill: '#E8742A' }, hotLab); T(hotLab, hx0 + 440, hy0 + 228, 'nothing cools it', 21, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  const braz = el('g', {}, g); const bx = hx0 + 330, by = hy0 + 280;
  el('path', { d: `M${bx - 50},${by - 30} L${bx + 50},${by - 30} L${bx + 34},${by} L${bx - 34},${by}Z`, fill: '#5A5A5A' }, braz); el('ellipse', { cx: bx, cy: by - 32, rx: 50, ry: 10, fill: '#E8742A' }, braz);
  const flame = el('g', { transform: `translate(${bx},${by - 46}) scale(1.4)` }, braz); ICON.flame(flame);
  const smoke = Array.from({ length: 6 }, (_, i) => el('circle', { cx: bx, cy: by - 60, r: 18 + i * 4, fill: '#9A9A9A', opacity: 0 }, braz));
  const coLab = el('g', { opacity: 0 }, braz); el('rect', { x: bx + 60, y: by - 78, width: 250, height: 50, rx: 25, fill: C.coral }, coLab); T(coLab, bx + 185, by - 45, 'carbon monoxide', 22, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  const lamp = el('g', {}, g); el('circle', { cx: hx0 + 322, cy: hy0 + 52, r: 42, fill: '#FFE7A8', opacity: .22 }, lamp); el('circle', { cx: hx0 + 322, cy: hy0 + 52, r: 9, fill: '#FFE7A8' }, lamp); el('line', { x1: hx0 + 322, x2: hx0 + 322, y1: hy0 + 24, y2: hy0 + 43, stroke: '#C8B89A', 'stroke-width': 3 }, lamp);
  const cutLab = el('g', { opacity: 0 }, g); el('rect', { x: hx0 - 200, y: hy0 + 110, width: 250, height: 50, rx: 25, fill: C.band, stroke: '#fff', 'stroke-width': 2 }, cutLab); T(cutLab, hx0 - 75, hy0 + 143, 'afternoon power cuts', 20, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  // village tap beside the house, clear of the olive tree
  const tx = hx0 + hw + 70, ty = oy + 560; const tap = el('g', {}, g); el('rect', { x: tx - 8, y: ty - 90, width: 16, height: 120, fill: '#8C9C9A' }, tap); el('path', { d: `M${tx},${ty - 90} h40 v18`, stroke: '#8C9C9A', 'stroke-width': 10, fill: 'none' }, tap);
  const drops = Array.from({ length: 3 }, (_, i) => el('circle', { cx: tx + 40, cy: ty - 60 + i * 16, r: 6, fill: C.water, opacity: 0 }, tap));
  labs.push(T(tap, tx + 10, ty + 62, 'village tap', 19, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' }));
  const dryLab = el('g', { opacity: 0 }, g); el('rect', { x: tx - 105, y: ty - 175, width: 230, height: 46, rx: 23, fill: C.water, stroke: '#fff', 'stroke-width': 2 }, dryLab); T(dryLab, tx + 10, ty - 144, 'the pump stops', 20, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  const hp = el('g', { opacity: 0 }, g); el('rect', { x: hx0 + 380, y: hy0 + 60, width: 170, height: 64, rx: 10, fill: '#fff', stroke: '#9BB', 'stroke-width': 3 }, hp);
  el('rect', { x: hx0 + 398, y: hy0 + 104, width: 134, height: 8, rx: 4, fill: '#CFDCDA' }, hp);
  const air = Array.from({ length: 3 }, (_, i) => el('path', { d: `M${hx0 + 410 + i * 50},${hy0 + 132} q10,20 0,40`, fill: 'none', stroke: '#F2A65A', 'stroke-width': 5, 'stroke-linecap': 'round' }, hp));
  labs.push(T(hp, hx0 + 465, hy0 + 48, 'heat pump', 20, { w: 700, fam: 'head', anchor: 'middle', fill: '#fff' }));
  const panel = el('g', { opacity: 0 }, g); el('path', { d: `M${hx0 + 330},${hy0 - 56} L${hx0 + 500},${hy0 - 142} L${hx0 + 560},${hy0 - 112} L${hx0 + 390},${hy0 - 26}Z`, fill: '#244E8C', stroke: '#fff', 'stroke-width': 3 }, panel);
  [1, 2, 3].forEach(i => el('line', { x1: hx0 + 330 + i * 15, y1: hy0 - 56 + i * 7.5, x2: hx0 + 500 + i * 15, y2: hy0 - 142 + i * 7.5, stroke: '#9EC1F2', 'stroke-width': 1.5 }, panel));
  labs.push(T(panel, hx0 + 572, hy0 - 70, '1-kWp solar panel', 22, { w: 700, fam: 'head', fill: '#fff' }));
  const alarm = el('g', { opacity: 0 }, g); el('circle', { cx: hx0 + 250, cy: hy0 + 44, r: 16, fill: '#fff', stroke: C.coral, 'stroke-width': 4 }, alarm); el('circle', { cx: hx0 + 250, cy: hy0 + 44, r: 5, fill: C.coral }, alarm);
  const alT = T(alarm, hx0 + 250, hy0 + 92, 'CO alarm', 18, { w: 700, fam: 'head', anchor: 'middle', fill: '#fff' });
  const insLab = el('g', { opacity: 0 }, g); labs.push(T(insLab, hx0 + hw / 2, hy0 - 178, 'insulation', 20, { w: 700, fam: 'head', anchor: 'middle', fill: '#F2D49B' }));
  // title, the year, and the season the words describe
  el('rect', { x: ox + 20, y: oy + 22, width: 760, height: 76, rx: 38, fill: 'rgba(11,38,38,.78)' }, g);
  const yb = el('rect', { x: ox + 30, y: oy + 30, width: 210, height: 60, rx: 30, fill: final ? C.teal : C.coral }, g); const yt = T(g, ox + 135, oy + 70, final ? '2036' : 'Today', 27, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  T(g, ox + 262, oy + 70, 'A home in Mezzouna, Sidi Bouzid', 27, { w: 700, fam: 'head', fill: '#fff' });
  const sp = el('g', {}, g); el('rect', { x: ox + 800, y: oy + 34, width: 236, height: 52, rx: 26, fill: 'rgba(11,38,38,.78)' }, sp); const st = T(sp, ox + 918, oy + 68, '', 21, { w: 700, fam: 'head', fill: '#F6C24A', anchor: 'middle' });
  lastOB().draw = (t) => {
    const amb = AMB, { w, cur } = wts(t), night = w.night, day = w.day;
    skies.forEach((r, i) => r.setAttribute('opacity', w[SC[i]].toFixed(3))); stars.setAttribute('opacity', night.toFixed(2)); moon.setAttribute('opacity', night.toFixed(2)); sun.setAttribute('opacity', day.toFixed(2)); lowSun.setAttribute('opacity', w.dusk.toFixed(2));
    ground.setAttribute('fill', mix(w, { night: '#3B3A33', day: '#CDB27A', dusk: '#5E4A3A' })); canopies.forEach(c => c.setAttribute('fill', mix(w, { night: '#4B5E45', day: '#6E8F4E', dusk: '#4A5640' })));
    win.setAttribute('fill', mix(w, { night: '#22384A', day: '#9FD3EC', dusk: '#6A5A8A' })); st.textContent = SEASON[cur];
    const dark = day > .5 ? C.band : '#fff'; labs.forEach(l => l.setAttribute('fill', dark)); alT.setAttribute('fill', dark);
    const flow = on => drops.forEach((d, i) => { d.setAttribute('cy', (ty - 62 + ((amb * 70 + i * 18) % 54)).toFixed(1)); d.setAttribute('opacity', on); });
    const coolOn = 1 - night;
    air.forEach((a_, i) => { a_.setAttribute('stroke', coolOn > .5 ? '#3AA6D0' : '#F2A65A'); a_.setAttribute('opacity', (.5 + .5 * Math.sin(amb * 3 + i)).toFixed(2)); });
    if (final) { lamp.firstChild.setAttribute('opacity', .55); lamp.firstChild.setAttribute('r', 70); braz.setAttribute('opacity', 0); hp.setAttribute('opacity', 1); panel.setAttribute('opacity', 1); alarm.setAttribute('opacity', 1); ins.setAttribute('opacity', 1);
      warmG.setAttribute('opacity', (.8 * night).toFixed(2)); room.setAttribute('fill', mix(w, { night: '#F3DDBB', day: '#E6D9C2', dusk: '#EBD2AE' })); flow(1); return; }
    const smokeOn = (mode === 'problem' ? 1 : 1 - prog(t, K('It heats'), K('It heats') + 1.2)) * night;
    braz.setAttribute('opacity', smokeOn.toFixed(2));
    smoke.forEach((s, i) => { const ph = ((amb * .35 + i / 6) % 1); s.setAttribute('cy', (by - 60 - ph * 230).toFixed(1)); s.setAttribute('cx', (bx + Math.sin(ph * 6 + i) * 22).toFixed(1)); s.setAttribute('opacity', (.45 * Math.sin(Math.PI * ph) * smokeOn).toFixed(2)); });
    if (mode === 'problem') { coLab.setAttribute('opacity', prog(t, K('heat with fire') - .2, K('heat with fire') + .5));
      room.setAttribute('fill', mix(w, { night: '#3E3730', day: '#D9B98E', dusk: '#6E5444' })); const kh = K('nothing cools'); heat.setAttribute('opacity', (day * prog(t, kh - .2, kh + .4)).toFixed(2)); hotLab.setAttribute('opacity', (day * prog(t, kh - .2, kh + .4) * (1 - prog(t, K('afternoon power cut') - .2, K('afternoon power cut') + .3))).toFixed(2));
      const kc = K('afternoon power cut'), off = t < kc ? 0 : t < kc + .6 ? (Math.sin((t - kc) * 40) > 0 ? 1 : 0) : 1; lamp.setAttribute('opacity', 1 - off); cutLab.setAttribute('opacity', prog(t, kc, kc + .4));
      const kw = K('water network'); dryLab.setAttribute('opacity', prog(t, kw - .2, kw + .4)); flow(t < kw ? 1 : 0); return; }
    const tHP = K('heat pump'), tPan = K('solar panel'), tIns = K('insulation'), tAl = K('carbon monoxide alarm'), tWarm = K('It heats');
    coLab.setAttribute('opacity', prog(t, a + 1.0, a + 1.7) * smokeOn); flow(1);
    const planOn = t > tHP - .2; yb.setAttribute('fill', planOn ? C.teal : C.coral); yt.textContent = planOn ? 'Our plan' : 'Today';
    hp.setAttribute('opacity', prog(t, tHP - .2, tHP + .4)); panel.setAttribute('opacity', prog(t, tPan - .2, tPan + .4)); ins.setAttribute('opacity', prog(t, tIns - .2, tIns + .4)); insLab.setAttribute('opacity', prog(t, tIns - .2, tIns + .4) * (1 - prog(t, E(tid), E(tid) + .5)));
    alarm.setAttribute('opacity', prog(t, tAl - .2, tAl + .4)); warmG.setAttribute('opacity', (.8 * prog(t, tWarm, tWarm + 1.2) * night).toFixed(2));
    room.setAttribute('fill', mix(w, { night: t > tWarm + .6 ? '#5A4636' : '#3E3730', day: '#E2CFAE', dusk: '#8A6A52' }));
  };
}
// ---- Slide 3 (step 8): it looks like a home in Mezzouna
mapIcon('pin', P.Mezzouna, S(8) + .8, W(8, 'eight homes') - .2, { label: 'Mezzouna', size: 1.2, ls: 26, dx: 30, dy: 9, lcol: C.coral });
mapLabel('Sidi Bouzid', P.SidiBouzid, S(8) + 1.4, W(8, 'eight homes') - .2, { fill: C.band, size: 24, ls: 1 });
home(W(8, 'eight homes') - .5, E(8), 'problem', 8);
{ const g = add(S(8) + 1.4, E(8), { slide: 60 }); const cg = card(g, RX, TOP, RW, 700, { bar: C.coral });
  T(cg, RX + 34, TOP + 50, 'MEZZOUNA · SIDI BOUZID', 18, { w: 700, fam: 'head', fill: C.coral, ls: 2.5 }); T(cg, RX + 34, TOP + 86, 'A rural delegation of 6,200 homes in the interior', 22, { fill: '#2b4747' });
  const rows = [['81%', 'of homes heat with wood or charcoal', 'INS census 2024', C.copper, 'eight homes'], ['27%', 'of rural homes have air conditioning (58% in cities)', 'INS census 2024', C.cobalt, 'nothing cools'],
    ['13–17 h', "on STEG's rolling-cut lists, 20 Aug and 3 Sept 2026", 'Business News', C.band, 'afternoon power cut'], ['17%', 'of rural homes are on the national water network', 'INS census 2024 (38% of all homes)', C.water, 'water network']];
  const rg = rows.map(([big, sub, src, col, key], i) => { const gg = el('g', {}, cg); const y = TOP + 118 + i * 142; el('rect', { x: RX + 30, y, width: RW - 60, height: 132, rx: 10, fill: i % 2 ? '#fff' : '#EEF5F2' }, gg);
    T(gg, RX + 54, y + 58, big, 46, { w: 700, fam: 'head', fill: col }); TL(gg, RX + 54, y + 92, sub, 20, RW - 110, { w: 600 }); T(gg, RX + 54, y + 120, src, 13, { fill: C.muted }); return { gg, key }; });
  lastOB().draw = t => rg.forEach(r => r.gg.setAttribute('opacity', prog(t, W(8, r.key) - .3, W(8, r.key) + .3))); }

// ---- Slide 4 (step 9): everything we found, in one place
{ const g = add(S(9) + .1, E(9), { rise: 20 });
  const ch = card(g, 110, TOP + 4, 1700, 104, { bar: C.band }); const CHN = [['Imported gas', C.gas, 'Imported gas'], ['raises costs', C.coral, 'raises costs'], ['holds back the grid', C.band, 'hold back'], ['the gaps fall hardest on homes', C.copper, 'fall hardest']];
  const links = CHN.map(([s_, col, key], i) => { const gg = el('g', {}, ch); const x = 150 + i * 400; el('rect', { x, y: TOP + 30, width: i === 3 ? 420 : 330, height: 52, rx: 26, fill: col }, gg);
    T(gg, x + (i === 3 ? 210 : 165), TOP + 64, s_, 22, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' }); if (i < 3) el('path', { d: `M${x + 342},${TOP + 56} l50,0 m-14,-12 l14,12 l-14,12`, stroke: C.muted, 'stroke-width': 4, fill: 'none' }, gg); return { gg, key }; });
  const PR = [['One pipeline, one supplier', '77%', 'of the gas Tunisia uses comes from Algeria', 'Security', C.gas, 'One pipeline'],
    ['Power sold below cost', '15.2¢ / 9.7¢', 'cost to supply a kWh, and its price · STEG debts US$2.4 bn', 'Affordability', C.coral, 'below its cost'],
    ['A grid at its limit', '5,000 MW', 'passed in July 2026: rotating cuts; a national blackout in 2023', 'Reliability', C.band, 'at its limit'],
    ['Stalled clean power', '5.4%', 'renewable power in 2025, against a 35% goal for 2030', 'Roadblocks', C.solar, 'stalled'],
    ['Smoke in winter', '≈1 in 4', 'homes heat with wood or charcoal, with carbon monoxide inside', 'Safety', C.copper, 'smoke in winter'],
    ['Heat in summer', '27%', 'of rural homes have air conditioning (58% in cities)', 'Service quality', C.cobalt, 'heat in summer'],
    ['Dry taps', '49%', 'of homes in Sidi Bouzid are on the national water network', 'Accessibility', C.water, 'dry taps'],
    ['Emissions', '8.4 Mt', 'of CO₂ a year from gas-fired power', 'Environment', C.lime, 'and emissions']];
  const tiles = PR.map(([h_, big, sub, fac, col, key], i) => { const gg = el('g', {}, g); const x = 110 + (i % 4) * 430, y = TOP + 130 + Math.floor(i / 4) * 236; const cg = card(gg, x, y, 410, 220, { bar: col });
    T(cg, x + 28, y + 40, h_, 22, { w: 700, fam: 'head' }); T(cg, x + 28, y + 104, big, 50, { w: 700, fam: 'head', fill: col }); TL(cg, x + 28, y + 140, sub, 17, 360, { fill: '#2b4747' });
    const fw = measure(fac, 14, 700, 'head') + 24; el('rect', { x: x + 28, y: y + 178, width: fw, height: 28, rx: 14, fill: col }, cg); T(cg, x + 28 + fw / 2, y + 197, fac, 14, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
    return { gg, key: W(9, key) + (i >= 3 ? .35 : 0) }; });   // rehearsal 4 Dec: from 'Stalled clean power' on, a little later
  lastOB().draw = t => { links.forEach(l => l.gg.setAttribute('opacity', prog(t, W(9, l.key) - .2, W(9, l.key) + .3)));
    tiles.forEach(c => { const e = ease(prog(t, c.key - .25, c.key + .35)); c.gg.setAttribute('opacity', e.toFixed(2)); c.gg.setAttribute('transform', `translate(0,${((1 - e) * 18).toFixed(1)})`); }); }; }

// ---- Slide 5 (steps 10–11): three pillars and the delivery band, then the budget and the payback (results come at the end)
const PIL = [['PILLAR 1', 'Fix what exists', 'L1–L3', 232, C.teal, 'Fix what exists', 'repower wind, cooling standard, cement waste heat'], ['PILLAR 2', 'Build clean power', 'L4–L10', 925, C.cobalt, 'Build clean power', "the state's wind farms, STEG solar and wind, battery, links"],
  ['PILLAR 3', 'Serve homes and villages', 'L11–L13', 435, C.copper, 'Serve homes', 'warm, cool and safe homes, rooftop solar, village water']];
{ const g = add(S(10) + .2, E(11), { rise: 20 });
  const cards_ = PIL.map(([tag, title, codes, cost, col, key, sub], i) => { const x = 110 + i * 575, gg = el('g', {}, g);
    const cg = card(gg, x, TOP + 10, 555, 280, { bar: col }); el('rect', { x, y: TOP + 10, width: 555, height: 52, rx: 12, fill: col }, cg); el('rect', { x, y: TOP + 40, width: 555, height: 22, fill: col }, cg);
    T(cg, x + 24, TOP + 46, tag, 19, { w: 700, fam: 'head', fill: '#fff', ls: 2 }); T(cg, x + 531, TOP + 46, codes, 19, { w: 700, fam: 'head', fill: '#fff', anchor: 'end' });
    T(cg, x + 24, TOP + 114, title, 30, { w: 700, fam: 'head' }); TL(cg, x + 24, TOP + 156, sub, 19, 500, { fill: '#2b4747' });
    T(cg, x + 24, TOP + 262, `US$${cost} m (base)`, 26, { w: 700, fam: 'head', fill: col });
    return { gg, key }; });
  const dlv = el('g', {}, g); el('rect', { x: 110, y: TOP + 302, width: 1700, height: 60, rx: 30, fill: C.plum }, dlv);
  T(dlv, 150, TOP + 340, 'DELIVERY', 18, { w: 700, fam: 'head', fill: '#fff', ls: 2 }); T(dlv, 290, TOP + 340, 'deliver it all through a programme unit that checks every result · community fund · L14–L15', 21, { w: 600, fill: '#fff' });
  T(dlv, 1780, TOP + 340, 'US$102 m (base)', 21, { w: 700, fam: 'head', fill: '#fff', anchor: 'end' });
  const bud = el('g', {}, g); const by = TOP + 382, bc = card(bud, 110, by, 1700, 200, { bar: C.cobalt });
  T(bc, 146, by + 46, 'BUDGET AT THE 80TH PERCENTILE', 17, { w: 700, fam: 'head', fill: C.cobalt, ls: 2 }); T(bc, 146, by + 122, 'US$2.19 bn', 66, { w: 700, fam: 'head', fill: C.ink });
  const BX0 = 580, BW = 780, bsc = BW / 2303; el('rect', { x: BX0, y: by + 84, width: BW, height: 30, rx: 6, fill: '#E3ECE8' }, bc); const bbar = el('rect', { x: BX0, y: by + 84, width: 0, height: 30, rx: 6, fill: C.cobalt }, bc);
  el('line', { x1: BX0 + BW, x2: BX0 + BW, y1: by + 72, y2: by + 126, stroke: C.coral, 'stroke-width': 4, 'stroke-dasharray': '6 4' }, bc); T(bc, BX0 + BW - 8, by + 154, 'ceiling US$2.303 bn', 17, { w: 700, fam: 'head', fill: C.coral, anchor: 'end' });
  T(bc, BX0, by + 154, 'all fifteen lines, with overruns, delays and inflation', 17, { fill: C.muted });
  const pay = el('g', {}, bc); el('rect', { x: 1410, y: by + 68, width: 360, height: 62, rx: 31, fill: C.ink }, pay); T(pay, 1590, by + 108, 'Paid back by 2041', 27, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  const note = T(g, 110, TOP + 626, 'Budget at the 80th percentile of 20,000 simulated futures, including inflation, maintenance and overruns. Every line builds on a programme already under way.', 19, { fill: C.muted });
  lastOB().draw = t => { cards_.forEach((c, i) => { const app = prog(t, S(10) + .4 + i * .25, S(10) + .9 + i * .25), lit = prog(t, W(10, c.key) - .2, W(10, c.key) + .4); c.gg.setAttribute('opacity', (app * (.35 + .65 * Math.max(lit, prog(t, E(10), E(10) + .3)))).toFixed(2)); });
    dlv.setAttribute('opacity', prog(t, W(10, 'programme unit') - .2, W(10, 'programme unit') + .4));
    const kb = W(11, '2.19 billion'); bud.setAttribute('opacity', prog(t, kb - .4, kb + .2)); bbar.setAttribute('width', (2191 * bsc * ease(prog(t, kb - .2, kb + 1.0))).toFixed(1)); pay.setAttribute('opacity', prog(t, W(11, 'by 2041') - .2, W(11, 'by 2041') + .4));
    note.setAttribute('opacity', prog(t, W(11, 'by 2041') + .3, W(11, 'by 2041') + .8)); }; }

// ---- Slide 6 (steps 12–13): fix what exists (map north, then the whole country for the cement kilns)
const P1A = S(12), P1B = E(13);
const KCEM = W(13, 'cement kilns');   // the wind farms leave the map when it zooms out to the cement kilns
mapIcon('turbine', P.SidiDaoud, W(12, 'Sidi Daoud') - .2, KCEM, { label: 'L1 · Sidi Daoud', size: 1.15 }); mapIcon('turbine', ll(9.91581, 37.11914), W(12, 'Bizerte') - .2, KCEM, { label: 'L1 · Kchabta', size: 1.15, anchor: 'end', dx: -24, dy: 14 });   // STEG 2023 network map positions
mapIcon('turbine', ll(10.06078, 37.19444), W(12, 'Bizerte'), KCEM, { label: 'L1 · Metline', size: 1.15, anchor: 'start', dx: 24, dy: 10 });
{ const g = add(LKEY.L1 + .5, KCEM - .3, { fi: .5, fo: .3 }), farms = [P.SidiDaoud, ll(9.91581, 37.11914), ll(10.06078, 37.19444)];   // thin lines from the L1 card to its three wind farms
  const ls = farms.map(() => el('line', { stroke: C.teal, 'stroke-width': 1.8, 'stroke-dasharray': '6 5', opacity: .8 }, g)), ds = farms.map(() => el('circle', { r: 4, fill: C.teal }, g));
  lastOB().draw = t => { const [c, s_, axX] = camAt(t); farms.forEach((f, i) => { const fx = axX - c[0] * s_ + f[0] * s_, fy = AY - c[1] * s_ + f[1] * s_, x0 = RX - 2, y0 = TOP + 118 + 52, dx = fx - x0, dy = fy - y0, d = Math.hypot(dx, dy), k = Math.max(0, (d - 30) / d);
    ls[i].setAttribute('x1', x0); ls[i].setAttribute('y1', y0); ls[i].setAttribute('x2', (x0 + dx * k).toFixed(1)); ls[i].setAttribute('y2', (y0 + dy * k).toFixed(1)); ds[i].setAttribute('cx', x0); ds[i].setAttribute('cy', y0); }); }; }
mapIcon('dot', P.Tunis, P1A + 1.4, W(13, 'cement kilns') - .4, { label: 'Tunis', size: .95, ls: 20, dx: 16 });
// L2 (rehearsal 4 Dec): an air conditioner moves up the efficiency label to the EU level; same cooling, less electricity (no per-unit % claimed: none is sourced)
{ const a = LKEY.L2 - .2, b = KCEM - .3; const g = add(a, b, { rise: 24, fi: .3, fo: .3 }); const x = 110, y = 590, w = 560, h = 272; card(g, x, y, w, h, { bar: C.teal });
  T(g, x + 30, y + 38, 'L2 · COOLING STANDARD', 15, { w: 700, fam: 'head', fill: C.teal, ls: 2 });
  const ux = x + 34, uy = y + 62; el('rect', { x: ux, y: uy, width: 200, height: 74, rx: 12, fill: '#fff', stroke: '#9AA9A5', 'stroke-width': 2 }, g);
  for (let i = 0; i < 4; i++) el('line', { x1: ux + 18, x2: ux + 182, y1: uy + 44 + i * 7, y2: uy + 44 + i * 7, stroke: '#C3D6D0', 'stroke-width': 2 }, g);
  el('circle', { cx: ux + 178, cy: uy + 16, r: 4, fill: C.teal }, g);
  const waves = [0, 1, 2].map(i => el('path', { d: `M${ux + 40 + i * 60},${uy + 86} q12,12 0,24 q-12,12 0,24`, fill: 'none', stroke: C.cobalt, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .6 }, g));
  const lx = x + 290, ly = y + 62, CL = [['EU level', '#1E8E3E'], ['', '#7CB342'], ['', '#F2C230'], ['', '#F08A24'], ["today's standard", '#D84315']];
  CL.forEach(([lab, col], i) => { el('rect', { x: lx, y: ly + i * 30, width: 70 + i * 18, height: 24, rx: 4, fill: col }, g); if (lab) T(g, lx + 70 + i * 18 + 10, ly + i * 30 + 18, lab, 14, { w: 600, fill: '#2b4747' }); });
  const mk = el('path', { d: 'M0,0 l-16,-10 v20 z', fill: C.ink }, g);
  const t1 = T(g, x + 30, y + 226, 'Same cooling, less electricity', 22, { w: 700, fam: 'head', fill: C.band }), t2 = T(g, x + 30, y + 254, '≈US$50 cash-back per efficient unit, checked at import', 16, { fill: '#2b4747' });
  lastOB().draw = t => { const k = ease(prog(t, W(13, 'European efficiency') - .2, W(13, 'European efficiency') + 1.2)), yy = ly + 12 + (4 - 4 * k) * 30;
    mk.setAttribute('transform', `translate(${lx - 6},${yy.toFixed(1)})`);
    waves.forEach((wv, i) => wv.setAttribute('opacity', (.3 + .5 * (.5 + .5 * Math.sin(AMB * 3 + i))).toFixed(2)));
    t1.setAttribute('opacity', prog(t, W(13, 'same cooling') - .2, W(13, 'same cooling') + .3)); t2.setAttribute('opacity', prog(t, W(13, 'less electricity') - .1, W(13, 'less electricity') + .4)); }; }
// cement: the other eight plants are the candidates (hollow), Jbel Oust already makes power from its waste heat (filled). Plant towns: Mosaïque FM, 24 Mar 2025; positions approximate (town level)
const KILNS = [['Bizerte', ll(9.83, 37.235)], ['Djebel Jelloud', ll(10.21, 36.77)], ['Djebel Ressas', ll(10.30, 36.62)], ['Enfidha', ll(10.38, 36.13)], ['Tajerouine', ll(8.55, 35.89)],
  ['Kairouan', ll(9.75, 35.80)], ['Kasserine (white cement)', ll(8.43, 34.89)], ['Gabès', ll(9.99, 33.89)]];
const KDY = { 'Djebel Jelloud': -10, 'Djebel Ressas': 22, Bizerte: 24 };
KILNS.forEach(([n, pt], i) => mapIcon('cementNext', pt, W(13, 'cement kilns') + .5 + i * .15, P1B, { label: n, size: 1.05, ls: 17, lcol: '#5E6A66', dx: ['Tajerouine', 'Kasserine (white cement)'].includes(n) ? -20 : 20, dy: KDY[n] ?? 6, anchor: ['Tajerouine', 'Kasserine (white cement)'].includes(n) ? 'end' : 'start' }));
mapIcon('cement', P.JbelOust, W(13, 'already successfully') - .3, P1B, { label: 'L3 · Jbel Oust: already running', size: 1.3, ls: 19, lcol: C.teal, anchor: 'end', dx: -22, dy: 8 });
{ const g = add(W(12, 'twelve percent') - .3, P1B, { slide: 60 }); const cg = card(g, RX, TOP, RW, 104, { fill: C.coral }); T(cg, RX + 30, TOP + 72, '12%', 56, { w: 700, fam: 'head', fill: '#fff' });
  T(cg, RX + 170, TOP + 48, 'of capacity: what Tunisia’s', 22, { w: 600, fill: '#fff' }); T(cg, RX + 170, TOP + 78, 'wind farms deliver (ONEM 2025)', 22, { w: 600, fill: '#fff' }); }
{ let y = TOP + 118; [['L1', LKEY.L1], ['L2', LKEY.L2], ['L3', LKEY.L3]].forEach(([c, k]) => { const h = lcard(add(k - .2, P1B, { slide: 60 }), RX, y, RW, c); y += h + 10; });
  const g = add(W(13, 'already successfully') + .4, P1B, { rise: 20 }); const cg = card(g, RX, y, RW, 70, { fill: C.teal }); T(cg, RX + 30, y + 46, '≈0.6 TWh a year saved or recovered', 27, { w: 700, fam: 'head', fill: '#fff' }); }
{ const g = add(W(13, 'cement kilns') + .6, P1B, { rise: 16 }); const cg = card(g, 120, 862, 1040, 60, {}); icon('cementNext', cg, 150, 892, 1); T(cg, 172, 899, 'the next kilns: eight more plants', 19, { w: 600 });
  icon('cement', cg, 520, 892, 1); T(cg, 544, 899, 'Jbel Oust already makes power from its waste heat', 19, { w: 600, fill: C.teal }); }
{ const g = add(W(13, 'cement kilns') + 3, P1B, { rise: 16 }); considered(g, 120, 738, 480, [['Smart meters', 'the World Bank and AFD already fund them']]); }

// ---- Slide 7 (steps 14–15): build clean power (map south)
const P2A = S(14), P2B = E(15);
OB.push({ g: wbLine, inner: wbLine, a: P2A + .6, b: P2B, fi: .6, fo: .4, draw: () => wbLine.setAttribute('stroke-width', (4.5 / curS).toFixed(2)) });
mapLabel('World Bank line (under way)', [lerp(P.Skhira[0], P.Kondar[0], .5), lerp(P.Skhira[1], P.Kondar[1], .5)], P2A + 1.0, P2B, { fill: C.others, size: 19, ls: 0, anchor: 'start', dx: 18, w: 600 });
mapIcon('hollow', P.TebagaWind, P2A + .8, W(14, 'Tebaga and Ksar') + .4, { size: 1.1 }); mapIcon('hollow', P.KEJWind, P2A + .8, W(14, 'Tebaga and Ksar') + .4, { size: 1.1 });
mapIcon('state', P.TebagaWind, W(14, 'Tebaga and Ksar') - .1, P2B, { label: 'L5 · Tebaga · 600 MW', size: 1.1, ls: 20, dy: 40, anchor: 'end', dx: -12, lcol: C.cobalt });
mapIcon('state', P.KEJWind, W(14, 'Ksar El Jeri') - .1, P2B, { label: 'L5 · Ksar El Jeri · 500 MW', size: 1.1, ls: 20, dy: -32, anchor: 'start', dx: 14, lcol: C.cobalt });
['Skhira', 'Gabes', 'Kebili'].forEach(n => mapIcon('dot', P[n], P2A + 1.2, P2B, { label: n === 'Gabes' ? 'Gabès' : n, size: .95, ls: 20, dx: n === 'Kebili' ? -18 : 18, anchor: n === 'Kebili' ? 'end' : 'start' }));
{ const h5 = lcard(add(LKEY.L5 - .2, E(14), { slide: 60 }), RX, TOP, RW, 'L5'); lcard(add(LKEY.L4 - .2, E(14), { slide: 60 }), RX, TOP + 10 + h5, RW, 'L4'); }
{ const g = add(W(14, 'stall at financing') - .3, E(14), { rise: 16 }); chip(g, 120, 868, 'Kairouan’s solar plant: four years from award to financing', C.coral, { size: 19 }); }
OB.push({ g: kebOut, inner: kebOut, a: W(14, "Kebili's outlet") - .3, b: P2B, fi: .1, fo: .4, draw: t => { kebOut.setAttribute('stroke-width', (6 / curS).toFixed(2)); kebOut.setAttribute('stroke-dashoffset', 1 - ease(prog(t, W(14, "Kebili's outlet") - .2, W(14, "Kebili's outlet") + 1.5))); } });
mapLabel('L4 · Kebili outlet, 225 kV', [lerp(P.Kebili[0], P.TebagaIPP[0], .5), lerp(P.Kebili[1], P.TebagaIPP[1], .5)], W(14, "Kebili's outlet") + .8, E(14), { fill: C.band, size: 19, ls: 0, w: 700, anchor: 'middle', dy: -22 });
mapLabel('built only after Tebaga is awarded', [lerp(P.Kebili[0], P.TebagaIPP[0], .5), lerp(P.Kebili[1], P.TebagaIPP[1], .5)], W(14, 'once Tebaga is awarded') - .2, E(14), { fill: C.coral, size: 17, ls: 0, w: 700, anchor: 'middle', dy: -50 });
mapIcon('sun', P.Mezzouna, W(15, 'solar plants at Mezzouna') - .3, P2B, { label: 'L6 · 300 MWp', size: 1.1, ls: 20, dy: 8, anchor: 'end', dx: -26, lcol: '#8a5a06' });
mapIcon('sun', P.Labba, W(15, 'and Labba') - .3, P2B, { label: 'L6 · 400 MWp', size: 1.1, ls: 20, dx: 26, dy: 44, lcol: '#8a5a06' });
mapIcon('turbine', P.Ridge, W(15, 'sixty-megawatt') - .3, P2B, { label: 'L7 · 60 MW', size: 1.0, ls: 20, dy: 46, anchor: 'end', dx: -6 });
{ let y = TOP; ['L6', 'L7', 'L9'].forEach(c => { const h = lcard(add(LKEY[c] - .2, P2B, { slide: 60 }), RX, y, RW, c); y += h + 10; });
  // solar against gas (as in the R3 video): Tunisia's December 2024 solar bids against the imported gas a kWh needs
  const g = add(W(15, 'cheaper than') - .3, P2B, { slide: 60 }); const cg = card(g, RX, y, RW, 226, { bar: C.solar }); T(cg, RX + 30, y + 40, 'Cost per kilowatt-hour, US cents', 23, { w: 700, fam: 'head' });
  const rows = [['Solar, bid in Tunisia', 'December 2024 tender: 3.1–3.3¢', 3.2, C.solar, 'solar electricity'], ['Gas fuel alone', 'imported gas at 2025 prices', 9.2, '#4f5d63', 'the gas electricity']];
  const bs = rows.map(([n, sub, v, col, key], i) => { const yy = y + 66 + i * 76; T(cg, RX + 30, yy + 22, n, 19, { w: 700, fam: 'head' }); T(cg, RX + 30, yy + 46, sub, 15, { fill: C.muted }); const r = el('rect', { x: RX + 290, y: yy + 2, width: 0, height: 44, rx: 6, fill: col }, cg); const vt = T(cg, 0, yy + 33, '', 26, { w: 700, fam: 'head' }); return { r, vt, v, key }; });
  lastOB().draw = t => bs.forEach(b_ => { const k = ease(prog(t, W(15, b_.key) - .2, W(15, b_.key) + .8)); b_.r.setAttribute('width', (b_.v * 26 * k).toFixed(1)); b_.vt.setAttribute('x', RX + 302 + b_.v * 26 * k); b_.vt.textContent = k > .05 ? (b_.v * k).toFixed(1) + '¢' : ''; }); }
[['El Borma', ll(9.34, 31.677)], ['Adam', ll(9.993, 31.395)], ['Nawara', ll(9.919, 31.051)]].forEach(([n, pt], i) => mapIcon('oil', pt, W(15, 'solar panels at oilfields') + .3 + i * .25, P2B, { label: 'L9 · ' + n, size: 1.15, ls: 20, dx: 24, dy: 8, lcol: '#4f5d63' }));
OB.push({ g: skGa, inner: skGa, a: W(15, 'Skhira') - .3, b: P2B, fi: .1, fo: .4, draw: t => { skGa.setAttribute('stroke-width', (8 / curS).toFixed(2)); skGa.setAttribute('stroke-dashoffset', 1 - ease(prog(t, W(15, 'Skhira') - .2, W(15, 'Skhira') + 1.6))); } });
mapLabel('L4 · Skhira–Gabès 400 kV', [lerp(P.Skhira[0], P.Gabes[0], .5), lerp(P.Skhira[1], P.Gabes[1], .5)], W(15, 'Skhira') + .8, P2B, { fill: C.band, size: 19, ls: 0, w: 700, anchor: 'start', dx: 22 });
mapArrow(P.Gabes, P.Skhira, C.band, W(15, 'carry the electricity north') - .3, P2B, '', .3, {});
mapLabel('carries the power north', [lerp(P.Skhira[0], P.Gabes[0], .5), lerp(P.Skhira[1], P.Gabes[1], .5)], W(15, 'carry the electricity north') - .1, P2B, { fill: C.band, size: 17, ls: 0, w: 600, anchor: 'start', dx: 140, dy: -26 });
mapLabel('≈19 ktoe of gas freed a year', ll(9.919, 31.051), W(15, 'to reduce the gas they burn') - .2, P2B, { fill: C.gas, size: 18, ls: 0, w: 700, anchor: 'start', dx: 26, dy: 40 });
mapCallout(['Mezzouna’s own solar', 'produces in the afternoon hours', 'when it has faced scheduled cuts'], P.Mezzouna, W(15, 'solar plants at Mezzouna') + .6, P2B, C.coral, -330, -150);

// ---- Slide 7 (steps 15–16): the summer evening
const dayDem = h => 4.35 + 1.25 * Math.exp(-Math.pow((h - 14.2) / 4.6, 2)) + 1.05 * Math.exp(-Math.pow((h - 21) / 2.1, 2)), daySol = h => Math.max(0, Math.sin(Math.PI * (h - 6.6) / 12.6));
{ const g = add(S(16), E(17), { fi: .8 });
  el('rect', { x: 0, y: 72, width: 1920, height: 958, fill: 'url(#skyDay)' }, g); const night = el('rect', { x: 0, y: 72, width: 1920, height: 958, fill: 'url(#skyNight)', opacity: 0 }, g);
  const X0 = 140, X1 = 1220, Y0 = 840, Y1 = 270, hx = h => X0 + (X1 - X0) * h / 24, gy = v => Y0 - (v - 3.6) / (8.1 - 3.6) * (Y0 - Y1);
  const firm = dayDem(21) - .31 - 1.9 * daySol(21), sup = h => firm + 1.9 * daySol(h);
  const pts = (f) => Array.from({ length: 97 }, (_, i) => [hx(i / 4), gy(f(i / 4))]);
  const axis = el('g', {}, g); el('line', { x1: X0, x2: X1, y1: Y0, y2: Y0, stroke: '#ffffffaa', 'stroke-width': 2 }, axis);
  [0, 6, 12, 18, 24].forEach(h => T(axis, hx(h), Y0 + 34, (h === 24 ? '24' : String(h).padStart(2, '0')) + ':00', 20, { anchor: 'middle', fill: '#fff', w: 600 }));
  const title = T(g, X0, 206, 'A summer day in 2036', 40, { w: 700, fam: 'head', fill: C.ink }), sub = T(g, X0, 242, 'Illustrative day shape · evening gap from our cautious case', 21, { fill: C.ink });
  const supArea = el('path', { d: 'M' + pts(sup).map(p => p.join(',')).join('L') + `L${X1},${Y0} L${X0},${Y0}Z`, fill: '#F6C24A', opacity: .2 }, g);
  const supLine = el('path', { d: 'M' + pts(sup).map(p => p.join(',')).join('L'), fill: 'none', stroke: C.solar, 'stroke-width': 5, pathLength: 1, 'stroke-dasharray': 1 }, g);
  const demLine = el('path', { d: 'M' + pts(dayDem).map(p => p.join(',')).join('L'), fill: 'none', stroke: '#fff', 'stroke-width': 6, pathLength: 1, 'stroke-dasharray': 1 }, g);
  const gapPts = Array.from({ length: 21 }, (_, i) => 19.6 + i * .15), gapD = 'M' + gapPts.map(h => [hx(h), gy(Math.max(dayDem(h), sup(h)))].join(',')).join('L') + 'L' + [...gapPts].reverse().map(h => [hx(h), gy(Math.min(dayDem(h), sup(h)))].join(',')).join('L') + 'Z';
  const gap = el('path', { d: gapD, fill: C.coral, opacity: 0 }, g);
  const planAdd = h => .55 * daySol(h) + .25 * Math.exp(-Math.pow((h - 21) / 1.6, 2)) + .15, supW = h => sup(h) + planAdd(h);
  const supWLine = el('path', { d: 'M' + pts(supW).map(p => p.join(',')).join('L'), fill: 'none', stroke: C.acc, 'stroke-width': 6, pathLength: 1, 'stroke-dasharray': 1 }, g);
  const lSupW = T(g, hx(.4), gy(supW(.4)) - 16, 'supply with the plan', 22, { w: 700, fam: 'head', fill: C.acc });
  const lDem = T(g, hx(.4), gy(dayDem(.4)) + 38, 'demand', 24, { w: 700, fam: 'head', fill: '#fff' }), lSup = T(g, hx(.4), gy(sup(.4)) + 32, 'supply without the plan', 22, { w: 700, fam: 'head', fill: '#8a5a06' });
  const clock = el('g', {}, g); el('line', { x1: 0, x2: 0, y1: Y1 - 20, y2: Y0, stroke: '#fff', 'stroke-width': 2, 'stroke-dasharray': '6 6' }, clock); const ck = T(clock, 0, Y1 - 30, '', 26, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  const gapLab = el('g', {}, g); const gx = hx(21.2); el('rect', { x: gx - 210, y: gy(dayDem(21)) - 120, width: 330, height: 76, rx: 10, fill: C.coral }, gapLab); T(gapLab, gx - 45, gy(dayDem(21)) - 90, '≈300 MW short', 28, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' }); T(gapLab, gx - 45, gy(dayDem(21)) - 60, 'cautious case, 2036', 19, { fill: '#fff', anchor: 'middle' });
  const blocks = [['L8 · Battery 250 MW', C.cobalt], ['Cooling standard', C.teal], ['Wind', C.lime]].map(([s, col], i) => { const bg = el('g', {}, g); const bx = X1 + 30, by = 620 - i * 84; el('rect', { x: bx, y: by, width: 410, height: 74, rx: 10, fill: col }, bg); T(bg, bx + 24, by + 47, s, 27, { w: 700, fam: 'head', fill: '#fff' }); return bg; });
  const even = el('g', {}, g); el('rect', { x: X1 + 30, y: 710, width: 410, height: 70, rx: 10, fill: '#fff' }, even); T(even, X1 + 235, 756, 'About even', 32, { w: 700, fam: 'head', anchor: 'middle', fill: C.band });
  const alg = el('g', {}, g); miniCard(alg, X1 + 30, TOP, 610, 'Algeria’s 1,400-MW gas plant', 'Agreed in October 2026, to be built by Algeria, not yet financed. Even with it, a cautious 2036 evening is short.', C.grey, { src: 'TSA Algérie, 4 Oct 2026' });
  const c8 = el('g', {}, g), c10 = el('g', {}, g); const h8 = lcard(c8, X1 + 30, TOP, 610, 'L8', { noResult: true }); lcard(c10, X1 + 30, TOP + 10 + h8, 610, 'L10');
  // where the two lines are (as in the R3 video): the battery at Grombalia, the second tie to Algeria
  const mm = el('g', {}, g), mmL = el('g', {}, g); const MB = [X1 + 470, 440, 176, 250]; card(mm, MB[0] - 8, MB[1] - 8, MB[2] + 16, MB[3] + 16, {});
  const q0 = ll(7.95, 37.6), q1 = ll(11.3, 34.6), msc2 = Math.min(MB[2] / (q1[0] - q0[0]), MB[3] / (q1[1] - q0[1])), sx = pt => [MB[0] + (pt[0] - q0[0]) * msc2, MB[1] + (pt[1] - q0[1]) * msc2];
  const mclip = el('clipPath', { id: 'mmClip' }, mm); el('rect', { x: MB[0], y: MB[1], width: MB[2], height: MB[3] }, mclip);
  const mg = el('g', { 'clip-path': 'url(#mmClip)' }, mm); el('path', { d: G.country, fill: C.paper, stroke: C.band, 'stroke-width': (2 / msc2).toFixed(2), transform: `translate(${MB[0] - q0[0] * msc2},${MB[1] - q0[1] * msc2}) scale(${msc2})` }, mg);
  { const [gx_, gy_] = sx(P.Grombalia); el('rect', { x: gx_ - 11, y: gy_ - 7, width: 22, height: 14, rx: 2, fill: C.cobalt, stroke: '#fff', 'stroke-width': 2 }, mm); el('rect', { x: gx_ + 11, y: gy_ - 3, width: 3, height: 6, fill: C.cobalt }, mm); T(mm, gx_ + 14, gy_ + 26, 'L8 battery', 15, { w: 700, fam: 'head', fill: C.cobalt, anchor: 'end' }); }
  { const a_ = sx(P.Jendouba), b_ = sx(P.Chefia); [-3.5, 3.5].forEach(o => el('line', { x1: b_[0] - 14, y1: b_[1] + o, x2: a_[0] + 4, y2: a_[1] + o, stroke: C.cobalt, 'stroke-width': 4, 'stroke-linecap': 'round' }, mmL)); el('circle', { cx: a_[0] + 4, cy: a_[1], r: 6, fill: '#fff', stroke: C.cobalt, 'stroke-width': 3 }, mmL); T(mmL, (a_[0] + b_[0]) / 2, Math.min(a_[1], b_[1]) - 14, 'L10 · Algeria tie', 14, { w: 700, fam: 'head', fill: C.cobalt, anchor: 'middle' }); }
  mmL.setAttribute('clip-path', 'url(#mmClip)'); T(mm, MB[0] + 4, MB[1] + MB[3] - 8, 'North Tunisia', 13, { fill: C.muted });
  const res = el('g', {}, g); const rc = card(res, X1 + 30, 350, 610, 380, { bar: C.teal }); T(rc, X1 + 60, 400, 'With pillar 2, by 2036', 26, { w: 700, fam: 'head' });
  T(rc, X1 + 60, 490, '40%', 84, { w: 700, fam: 'head', fill: C.teal }); T(rc, X1 + 270, 460, 'renewable power', 24, { w: 600 }); T(rc, X1 + 270, 490, 'instead of 30%', 22, { fill: C.muted });
  T(rc, X1 + 60, 620, '−25%', 84, { w: 700, fam: 'head', fill: C.cobalt }); T(rc, X1 + 300, 590, 'gas-fired electricity', 24, { w: 600 }); T(rc, X1 + 300, 620, 'versus today (19.3 → 14.6 TWh)', 22, { fill: C.muted });
  T(rc, X1 + 60, 700, 'Medians of 20,000 simulated futures', 18, { fill: C.muted });
  lastOB().draw = (t) => {
    const ph = ease(prog(t, S(16) + 1.2, W(16, 'summer evenings') + 1.2)); night.setAttribute('opacity', ph.toFixed(3)); const hNow = lerp(13, 21, ph);
    clock.setAttribute('transform', `translate(${hx(hNow)},0)`); ck.textContent = `${Math.floor(hNow)}:${String(Math.round((hNow % 1) * 60 / 15) * 15 % 60).padStart(2, '0')}`; clock.setAttribute('opacity', 1 - prog(t, E(16) - .3, E(16)));
    title.setAttribute('fill', ph > .5 ? '#fff' : C.ink); sub.setAttribute('fill', ph > .5 ? '#EAF3F0' : C.ink); lSup.setAttribute('fill', ph > .5 ? '#F6C24A' : '#8a5a06');
    demLine.setAttribute('stroke-dashoffset', 1 - ease(prog(t, S(16) + .4, S(16) + 2.6))); supLine.setAttribute('stroke-dashoffset', 1 - ease(prog(t, S(16) + .8, S(16) + 3.0)));
    supArea.setAttribute('opacity', (.2 * prog(t, S(16) + 2.0, S(16) + 3.0)).toFixed(2)); lDem.setAttribute('opacity', prog(t, S(16) + 2.2, S(16) + 2.8)); lSup.setAttribute('opacity', prog(t, S(16) + 2.6, S(16) + 3.2));
    const gk = prog(t, W(16, 'three hundred') - .4, W(16, 'three hundred') + .3); const fill = prog(t, W(17, 'roughly balanced') - .8, W(17, 'roughly balanced') + .6);
    gap.setAttribute('opacity', (.85 * gk * (1 - .8 * fill)).toFixed(2)); gapLab.setAttribute('opacity', (gk * (1 - fill)).toFixed(2));
    alg.setAttribute('opacity', (prog(t, W(16, '1,400') - .3, W(16, '1,400') + .3) * (1 - prog(t, E(16) - .4, E(16)))).toFixed(2));
    const rk = prog(t, W(17, 'from renewables') - .3, W(17, 'from renewables') + .3);
    blocks.forEach((b, i) => { const key = W(17, ['proposed', 'cooling standard', 'clean energy'][i]); const k = back(prog(t, key - .2, key + .4)); b.setAttribute('opacity', (clamp(k) * (1 - rk)).toFixed(2)); b.setAttribute('transform', `translate(${((1 - clamp(k)) * 40).toFixed(1)},0)`); });
    even.setAttribute('opacity', (prog(t, W(17, 'roughly balanced') - .3, W(17, 'roughly balanced') + .2) * (1 - rk)).toFixed(2));
    supWLine.setAttribute('stroke-dashoffset', 1 - ease(prog(t, S(17) + .2, W(17, 'roughly balanced')))); lSupW.setAttribute('opacity', prog(t, S(17) + .8, S(17) + 1.4));
    mm.setAttribute('opacity', (prog(t, LKEY.L8 - .2, LKEY.L8 + .4) * (1 - rk)).toFixed(2)); mmL.setAttribute('opacity', (prog(t, LKEY.L10 - 1.2, LKEY.L10 - .6) * (1 - rk)).toFixed(2));
    c8.setAttribute('opacity', (prog(t, LKEY.L8 - .2, LKEY.L8 + .4) * (1 - rk)).toFixed(2)); c10.setAttribute('opacity', (prog(t, LKEY.L10 - 1.2, LKEY.L10 - .6) * (1 - rk)).toFixed(2)); res.setAttribute('opacity', rk);
  };
}

{ const g = add(W(15, 'solar panels at oilfields') + .8, E(15), { rise: 30, fi: .5 }); const x = 56, y = TOP + 470, w = 300, h = 220;   // photo: solar at an oilfield (Miraah, Oman), credited in place
  el('rect', { x: x - 12, y: y - 12, width: w + 24, height: h + 66, rx: 6, fill: '#fff', filter: 'url(#sh)' }, g); el('image', { href: 'assets/miraah_oilfield_solar.jpg', x, y, width: w, height: h, preserveAspectRatio: 'xMidYMid slice' }, g);
  T(g, x, y + h + 26, 'Solar at an oilfield: Miraah, Oman', 15, { w: 700, fam: 'head' }); T(g, x, y + h + 48, 'Photo: 7Adams · CC BY-SA 4.0 · Wikimedia', 12.5, { fill: C.muted }); }
// ---- Slide 8 (steps 17–20): serve homes and villages
home(S(18), E(20), 'transform', 18);
{ const h11 = lcard(add(LKEY.L11 - .2, E(19), { slide: 60 }), RX, TOP, RW, 'L11'); const y2 = TOP + h11 + 12;
  const g = add(W(18, 'It heats') + .4, E(19), { slide: 60 }); const ncH = considered(g, RX, y2, RW, [['Better wood stoves', 'they still smoke indoors'],
    ['Rural electric buses', 'the real need is safe rides to the fields on rough farm tracks (74 deaths since 2015, Sidi Bouzid worst)']]);
  const y3 = y2 + ncH + 12; const g3 = add(W(18, 'five dollars') - .3, E(19), { rise: 20 }); const c3 = card(g3, RX, y3, RW, 116, { fill: C.copper });
  T(c3, RX + 30, y3 + 74, '≈US$5', 54, { w: 700, fam: 'head', fill: '#fff' }); T(c3, RX + 230, y3 + 50, 'a month (≈15 dinars), repaid', 21, { w: 600, fill: '#fff' }); T(c3, RX + 230, y3 + 80, 'on the bill; the public pays 70%', 21, { w: 600, fill: '#fff' });
  const y4 = y3 + 128; const g4 = add(W(19, 'comes first') + .3, E(19), { rise: 20 }); const c4 = card(g4, RX, y4, RW, 100, { bar: C.copper }); const big = T(c4, RX + 30, y4 + 66, '0', 48, { w: 700, fam: 'head', fill: C.copper });
  T(c4, RX + 290, y4 + 44, 'more families off wood', 22, { w: 600 }); T(c4, RX + 290, y4 + 74, 'by 2036 (≈317,000 people)', 19, { fill: C.muted });
  lastOB().draw = (t, u) => { big.textContent = '≈' + fmt(Math.round(92000 * ease(prog(u, .2, 1.6)) / 100) * 100); };
  const g5 = add(W(19, 'a pilot') - .2, E(19), { rise: 16 }); chip(g5, RX, y4 + 112, 'Pilot first, 2027: 5,000 homes in Tataouine and Mezzouna', C.copper, { size: 19 }); }
{ const g = add(LKEY.L13 - .4, E(20), { slide: 60 }); const cg = card(g, RX, TOP, RW, 420, { bar: C.copper }); const bw = measure('L13', 17, 700, 'head') + 22;
  el('rect', { x: RX + 24, y: TOP + 20, width: bw, height: 30, rx: 15, fill: C.copper }, cg); T(cg, RX + 24 + bw / 2, TOP + 41, 'L13', 17, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  T(cg, RX + 36 + bw, TOP + 44, 'Village water', 24, { w: 700, fam: 'head' }); T(cg, RX + RW - 24, TOP + 44, 'US$23 m', 24, { w: 700, fam: 'head', fill: C.copper, anchor: 'end' });
  const bx = RX + 60, by = TOP + 86; el('rect', { x: bx, y: by + 40, width: 26, height: 200, fill: '#7A8C8A' }, cg); el('rect', { x: bx - 20, y: by + 220, width: 66, height: 40, rx: 6, fill: '#5D6E6C' }, cg); T(cg, bx + 13, by + 290, 'borehole pump', 18, { anchor: 'middle', fill: C.muted });
  el('path', { d: `M${bx + 90},${by + 40} L${bx + 210},${by - 20} L${bx + 250},${by + 10} L${bx + 130},${by + 70}Z`, fill: '#244E8C', stroke: '#fff', 'stroke-width': 3 }, cg); T(cg, bx + 170, by + 100, 'solar panels', 18, { anchor: 'middle', fill: C.muted });
  el('rect', { x: bx + 300, y: by + 40, width: 140, height: 120, rx: 10, fill: '#CFE3EE', stroke: C.water, 'stroke-width': 4 }, cg); const lvl = el('rect', { x: bx + 304, y: by + 156, width: 132, height: 0, fill: C.water, opacity: .6 }, cg); T(cg, bx + 370, by + 190, 'storage tank', 18, { anchor: 'middle', fill: C.muted });
  el('path', { d: `M${bx + 26},${by + 60} H${bx + 300} M${bx + 440},${by + 130} H${bx + 520} V${by + 200}`, stroke: '#7A8C8A', 'stroke-width': 8, fill: 'none' }, cg);
  const drops = Array.from({ length: 3 }, (_, i) => el('circle', { cx: bx + 520, cy: by + 210 + i * 18, r: 6, fill: C.water }, cg)); T(cg, bx + 520, by + 290, 'village tap', 18, { anchor: 'middle', fill: C.muted });
  T(cg, RX + 30, TOP + 400, 'Each system has a metered pumping limit to protect the aquifer', 18, { fill: '#2b4747' });
  lastOB().draw = (t, u) => { const k = ease(prog(u, .5, 3)); lvl.setAttribute('height', 100 * k); lvl.setAttribute('y', by + 156 - 100 * k); drops.forEach((d, i) => d.setAttribute('cy', (by + 205 + ((AMB * 70 + i * 18) % 54)).toFixed(1))); }; }
{ const g = add(W(20, 'three hundred villages') - .3, E(20), { rise: 20 }); const y = TOP + 436, cg = card(g, RX, y, RW, 130, { fill: C.water });
  [['≈300', 'villages', 0], ['≈320,000', 'people', 170], ['≈US$70', 'per person', 420]].forEach(([a_, b_, dx]) => { T(cg, RX + 34 + dx, y + 66, a_, 38, { w: 700, fam: 'head', fill: '#fff' }); T(cg, RX + 34 + dx, y + 102, b_, 21, { fill: '#fff' }); }); }
lcard(add(LKEY.L12 - .2, E(20), { rise: 20 }), RX, TOP + 582, RW, 'L12');

// ---- step 20 (before renumbering): where the homes are. A map pops up over the house and drops back (atlas target-home dots, 1 dot = 50 homes)
{ const HM = window.HOMES; const a = W(19, 'a pilot') - .5, b = E(19) - .2; const g = add(a, b, { fi: .2, fo: .3 }); const pw = el('g', {}, g);
  const PX = 90, PY = 160, PW_ = 1060, PH_ = 760, cx = PX + PW_ / 2, cy = PY + PH_ / 2; card(pw, PX, PY, PW_, PH_, {});
  const q0 = ll(7.45, 37.45), q1 = ll(11.65, 30.2), MX = PX + 40, MY = PY + 30, msc = Math.min(420 / (q1[0] - q0[0]), (PH_ - 60) / (q1[1] - q0[1]));
  const sx = (lo, la) => { const p = ll(lo, la); return [MX + (p[0] - q0[0]) * msc, MY + (p[1] - q0[1]) * msc]; };
  el('path', { d: G.country, fill: '#EEF3F1', stroke: C.band, 'stroke-width': (2 / msc).toFixed(3), transform: `translate(${MX - q0[0] * msc},${MY - q0[1] * msc}) scale(${msc})` }, pw);
  const WC = [C.copper, C.gold];
  HM.dels.forEach(dl => { const d = dl.r.map(r => 'M' + r.map(([lo, la]) => sx(lo, la).map(v => v.toFixed(1)).join(',')).join('L') + 'Z').join(''); el('path', { d, fill: WC[dl.w], 'fill-opacity': .12, stroke: WC[dl.w], 'stroke-width': 1, 'stroke-opacity': .6 }, pw); });
  const dg = [el('g', {}, pw), el('g', {}, pw)]; HM.dots.forEach(([lo, la, w]) => { const [x, y] = sx(lo, la); el('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 2.1, fill: WC[w], opacity: .85 }, dg[w]); });
  const pg = el('g', {}, pw); HM.pilot.forEach(([n, [lo, la]]) => { const [x, y] = sx(lo, la); el('circle', { cx: x, cy: y, r: 15, fill: 'none', stroke: C.ink, 'stroke-width': 4 }, pg); el('circle', { cx: x, cy: y, r: 5, fill: C.ink }, pg);
    T(pg, x + 22, y + 7, n, 19, { w: 700, fam: 'head', fill: C.ink }); });
  const LX = PX + 520, LW = PW_ - 560; T(pw, LX, PY + 70, 'WHERE THE HOMES ARE', 17, { w: 700, fam: 'head', fill: C.copper, ls: 2 });
  TL(pw, LX, PY + 104, 'Homes that heat with wood or charcoal, offered the package. 1 dot = 50 homes, placed on mapped buildings in each delegation (INS census 2024).', 17, LW, { fill: C.muted });
  const fmtK = v => '≈' + fmt(Math.round(v / 1000) * 1000);
  const LG = [['pilot', 'Pilot, 2027–28', '2,500 homes in Tataouine and 2,500 in Mezzouna', 'a pilot'], [0, 'South, from 2027', `Tataouine, Medenine and Kebili: ${fmtK(HM.tot[0])} homes`, 'Tataouine and'],
    [1, 'Interior, from 2029', `9 delegations where most homes heat with wood: ${fmtK(HM.tot[1])} homes`, 'comes first']];
  const lg = LG.map(([k, h, s, key], i) => { const gg = el('g', {}, pw), y = PY + 250 + i * 130;
    if (k === 'pilot') { el('circle', { cx: LX + 14, cy: y - 8, r: 13, fill: 'none', stroke: C.ink, 'stroke-width': 4 }, gg); el('circle', { cx: LX + 14, cy: y - 8, r: 4.5, fill: C.ink }, gg); }
    else { el('circle', { cx: LX + 14, cy: y - 8, r: 10, fill: WC[k] }, gg); }
    T(gg, LX + 44, y, h, 24, { w: 700, fam: 'head' }); TL(gg, LX + 44, y + 32, s, 18, LW - 50, { fill: '#2b4747' }); return { gg, k: W(19, key) + (i === 2 ? .8 : 0) }; });
  T(pw, LX, PY + PH_ - 30, 'Atlas build, 5 Nov 2026; wood heating by delegation from the INS census 2024', 14, { fill: C.muted });
  lastOB().draw = t => { const kin = back(clamp((t - a) / .45)), kout = clamp((t - (b - .25)) / .3), s = Math.max(.001, (.82 + .18 * kin) * (1 - .18 * kout));
    pw.setAttribute('transform', `translate(${cx},${cy}) scale(${s.toFixed(4)}) translate(${-cx},${-cy})`);
    pg.setAttribute('opacity', prog(t, a + .4, a + .8)); dg[0].setAttribute('opacity', prog(t, lg[1].k - .2, lg[1].k + .6)); dg[1].setAttribute('opacity', prog(t, lg[2].k - .2, lg[2].k + .6));
    lg.forEach(l => l.gg.setAttribute('opacity', prog(t, l.k - .2, l.k + .4))); }; }

// ---- Slide 9 (steps 21–22): neighbours that share power (map Mediterranean)
const BA = S(21), BB = E(22);
mapLabel('SICILY (ITALY)', ll(14.0, 37.35), BA + 1.6, BB, { fill: C.muted, size: 26, ls: 4 });
mapLabel('ALGERIA', ll(7.35, 34.85), BA + 1.8, BB, { fill: C.muted, size: 28, ls: 8 }); mapLabel('TUNISIA', ll(9.95, 35.25), BA + 1.8, BB, { fill: C.band, size: 28, ls: 8 });
newsObj('N10', S(21) + .3, W(21, 'Once the Sicily') - .1, RX, TOP, RW, 1.4, 2.4);
OB.push({ g: elmed, inner: elmed, a: W(21, 'Sicily cable') - .3, b: BB, fi: .2, fo: .4, draw: t => { elmed.setAttribute('stroke-width', (7 / curS).toFixed(2)); elmed.setAttribute('stroke-dashoffset', 1 - ease(prog(t, W(21, 'Sicily cable') - .2, W(21, 'Sicily cable') + 1.4))); } });
mapLabel('ELMED cable, ≈2031', ll(11.95, 37.62), W(21, 'Sicily cable') + .6, BB, { fill: C.elmed, size: 21, ls: 0, w: 700, anchor: 'end', dx: -10 });
mapArrow(ll(12.55, 38.02), ll(11.25, 37.42), C.teal, W(21, 'Italy can send'), BB, 'Summer middays: up to 300 MW', -.3, { ldy: -46 });
mapArrow(ll(11.35, 36.85), ll(12.7, 37.4), C.coral, W(21, 'We will repay'), BB, 'Spring and autumn evenings:\n65 MWh for every 100', -.3, { ldy: 84, ldx: 100 });
mapArrow(ll(6.9, 36.75), ll(8.55, 36.75), C.cobalt, W(22, 'Algeria, on the other'), BB, 'Winter evenings: up to 300 MW', -.22, { ldy: -46, ldx: -30 });
mapArrow(ll(8.55, 36.2), ll(6.9, 36.15), C.copper, W(22, 'We repay'), BB, 'Spring and autumn middays,\nrepaid in solar', -.22, { ldy: 60, ldx: -40 });
{ const g = add(W(21, 'Once the Sicily') - .2, BB, { slide: 60 }); const cg = card(g, RX, TOP, RW, 560, { bar: C.plum }); T(cg, RX + 32, TOP + 42, 'Who sends power, month by hour', 23, { w: 700, fam: 'head' });
  const gx = RX + 56, gy = TOP + 62, cw = 14, ch = 18, MON = 'JFMAMJJASOND';
  const cells = []; for (let m = 0; m < 12; m++) { T(cg, gx - 10, gy + m * ch + 13, MON[m], 12, { w: 700, anchor: 'end', fill: C.muted }); for (let h = 0; h < 24; h++) cells.push({ m, h, r: el('rect', { x: gx + h * cw, y: gy + m * ch, width: cw - 2, height: ch - 2, rx: 2, fill: '#E3ECE8' }, cg) }); }
  [0, 6, 12, 18, 24].forEach(h => T(cg, gx + h * cw, gy + 12 * ch + 16, String(h).padStart(2, '0'), 12, { anchor: 'middle', fill: C.muted }));
  const rule = (m, h) => { if (m >= 5 && m <= 8 && h >= 10 && h < 16) return 0; if ([9, 10, 2, 3, 4].includes(m) && h >= 18) return 1; if ([11, 0, 1].includes(m) && h >= 18 && h < 22) return 2; if ([9, 10, 2, 3, 4].includes(m) && h >= 10 && h < 16) return 3; if (m >= 5 && m <= 8 && h >= 18 && h < 22) return 4; return -1; };
  const COLS = [C.teal, C.coral, C.cobalt, C.copper, '#8FD3CB'], KEYS = [W(21, 'Italy can send'), W(21, 'We will repay'), W(22, 'Algeria, on the other'), W(22, 'We repay'), W(21, 'most of which')];
  const LEG = [['Italy → Tunisia', C.teal], ['Tunisia → Italy', C.coral], ['Algeria → Tunisia', C.cobalt], ['Tunisia → Algeria', C.copper], ['Stored for the evening', '#8FD3CB']];
  const legs = LEG.map(([s, col], i) => { const gg = el('g', {}, cg); const x = RX + 420, y = TOP + 86 + i * 36; el('rect', { x, y: y - 14, width: 18, height: 18, rx: 3, fill: col }, gg); T(gg, x + 28, y, s, 17, { w: 600 }); return gg; });
  const STT = [['Italy → Tunisia', 'up to 300 MW at our summer middays, ≈100 GWh a year', C.teal, KEYS[0]], ['Algeria → Tunisia', 'up to 300 MW on winter evenings, ≈100 GWh a year', C.cobalt, KEYS[2]]];
  const sts = STT.map(([h_, b_, col, key], i) => { const gg = el('g', {}, cg); const y = TOP + 352 + i * 78; el('rect', { x: RX + 32, y, width: 8, height: 58, rx: 4, fill: col }, gg);
    T(gg, RX + 54, y + 22, h_, 21, { w: 700, fam: 'head', fill: col }); T(gg, RX + 54, y + 50, b_, 18, { fill: '#2b4747' }); return { gg, key }; });
  T(cg, RX + 32, TOP + 532, 'Our barter design; ELMED capacity bought by auction (to confirm)', 15, { fill: C.muted });
  lastOB().draw = t => { cells.forEach(c => { const k = rule(c.m, c.h); if (k < 0) return; const on = prog(t, KEYS[k] + (c.h % 6) * .05, KEYS[k] + .6 + (c.h % 6) * .05); c.r.setAttribute('fill', on > .5 ? COLS[k] : '#E3ECE8'); });
    legs.forEach((l, i) => l.setAttribute('opacity', prog(t, KEYS[i === 4 ? 4 : i], KEYS[i === 4 ? 4 : i] + .4))); sts.forEach(q => q.gg.setAttribute('opacity', prog(t, q.key + .3, q.key + .8))); }; }
{ const g = add(W(21, 'most of which') - .2, E(21), { rise: 16 }); chip(g, RX, TOP + 576, 'Our battery stores most of it for the evening: ≈70 of ≈100 GWh a summer', C.teal, { size: 17 }); }
{ const g = add(W(22, 'tied to the gas') - .2, BB, { rise: 20 }); [['Never import and export in the same hour', C.plum], ['Algeria: tied to the 2027–29 gas renewal, capped at 15% of our power', C.cobalt], ['Libya left out: its line was suspended in 2026', C.grey], ['Evening peak: our battery counts once, never Italian power on top', C.teal]].forEach(([s, col], i) => { chip(g, RX, TOP + 576 + i * 50, s, col, { size: 18 }); }); }

// ---- Slide 10 (steps 23–24): the budget, then 20,000 runs
{ const g = add(S(23) + .2, E(24), { rise: 20 });
  const cg = card(g, 110, TOP, 1700, 124, { bar: C.band }); T(cg, 150, TOP + 42, 'Base cost of the fifteen lines, 2026 prices', 23, { w: 700, fam: 'head' });
  const parts = [['Fix what exists', 232, C.teal], ['Build clean power', 925, C.cobalt], ['Homes and villages', 435, C.copper], ['Deliver and check', 102, C.plum]]; let x = 150; const rs = parts.map(([n, v, col]) => { const r = { x, v, col, n }; x += v * .78; return r; });
  const rects = rs.map(r => { const rr = el('rect', { x: r.x, y: TOP + 62, width: 0, height: 42, fill: r.col }, cg); const lt = T(cg, r.x + 10, TOP + 91, '', 18, { w: 700, fill: '#fff' }); return { rr, lt, r }; });
  const tot = T(cg, 150 + 1694 * .78 + 20, TOP + 94, '', 32, { w: 700, fam: 'head' });
  lastOB().draw = (t, u) => { const k = ease(prog(u, .2, 1.6)); rects.forEach(R => { R.rr.setAttribute('width', (R.r.v * .78 * k).toFixed(1)); const full = `${R.r.n} · ${R.r.v}`; R.lt.textContent = k > .95 ? (measure(full, 18, 700) + 20 < R.r.v * .78 ? full : (R.r.v > 150 ? String(R.r.v) : '')) : ''; }); tot.textContent = k > .95 ? 'US$1,694 m' : ''; }; }
const SIMR = (() => { let q = 20261020; return () => { q = (q * 1664525 + 1013904223) % 4294967296; return q / 4294967296; }; })();
const RUNS = Array.from({ length: 400 }, () => Array.from({ length: 7 }, () => SIMR()));
const HG = R4.hist, HCUM = (() => { const tot = HG.counts.reduce((x, y) => x + y, 0); let c = 0; return HG.counts.map(v => (c += v) / tot); })();
const binOf = u => { const i = HCUM.findIndex(c => u <= c); return i < 0 ? HG.counts.length - 1 : i; };
const DR = RUNS.map(r => binOf(r[6]));
const k20 = W(23, '20,000'), TR = [k20 + .4, k20 + 2.0, k20 + 2.9, k20 + 3.5], TEND = E(23) - .1;
const runsAt = t => t < TR[0] ? 0 : t < TR[1] ? 1 : t < TR[2] ? 2 : t < TR[3] ? 3 : Math.round(3 * Math.pow(20000 / 3, prog(t, TR[3], TEND)));
function simHeights(n) { const nb = HG.counts.length, c = new Array(nb).fill(0); if (n <= 0) return c;
  const m = Math.min(n, 400); for (let i = 0; i < m; i++) c[DR[i]]++; const mc = Math.max(...c), unit = 22;
  const early = c.map(v => mc * unit > 300 ? v / mc * 300 : v * unit); if (n <= 400) return early;
  const mx = Math.max(...HG.counts), k = prog(Math.log(n), Math.log(400), Math.log(20000)); return early.map((v, i) => lerp(v, HG.counts[i] / mx * 300, k)); }
const SHAPES = { logn: x => Math.pow(x / .22, 1.6) * Math.exp(-1.6 * (x / .22 - 1)) / 1, tri: x => x < .35 ? x / .35 : (1 - x) / .65, unif: x => (x > .1 && x < .9) ? 1 : 0, bern: x => Math.abs(x - .25) < .07 ? 1 : Math.abs(x - .75) < .07 ? .25 : 0 };
const QUANT = { logn: u => .06 + .62 * Math.pow(u, 1.5), tri: u => u < .35 ? Math.sqrt(u * .35) : 1 - Math.sqrt((1 - u) * .65), unif: u => .1 + .8 * u, bern: u => u < .8 ? .25 : .75 };
const INP = [['Cost of each line', 'average +1% (solar) to +13% (wind)', 'logn', C.coral, 'varying costs', ['−20%', '+60%']], ['Delay of each line', 'most likely 1 year', 'tri', C.cobalt, 'delays, blockages', ['0', '4 years']],
  ['Union blockage', '20% chance of a 1.5–3-year stop', 'bern', C.plum, 'blockage', null], ['Homes that sign up', 'share of the homes offered', 'unif', C.copper, 'sign-up', ['55%', '95%']],
  ['Other uptake', 'cooling, rooftops, cement', 'unif', C.teal, null, ['40%', '110%']], ['Inflation', 'per year', 'tri', C.grey, null, ['2%', '4.5%']]];
{ const g = add(k20 - .3, E(24), { slide: 60 }); const y0 = TOP + 150, cg = card(g, 1270, y0, 540, 500, { bar: C.band }); T(cg, 1300, y0 + 42, 'What each run draws', 24, { w: 700, fam: 'head' });
  const cells = INP.map(([n, sub, kind, col, key, ax], i) => { const cx = 1300 + (i % 2) * 255, cy = y0 + 60 + Math.floor(i / 2) * 124, w = 228, base = cy + 106, hh = 46; const gg = el('g', {}, cg);
    const hl = el('rect', { x: cx - 8, y: cy - 4, width: w + 16, height: 120, rx: 8, fill: 'none', stroke: col, 'stroke-width': 3, opacity: 0 }, gg);
    T(gg, cx, cy + 18, n, 17, { w: 700, fam: 'head' }); T(gg, cx, cy + 38, sub, 14, { fill: C.muted });
    const f = SHAPES[kind], mx = Math.max(...Array.from({ length: 101 }, (_, j) => f(j / 100)));
    if (kind === 'bern') { [[.25, 1, '80%: none'], [.75, .25, '20%: stop']].forEach(([x, v, lab]) => { el('rect', { x: cx + x * w - 16, y: base - v * hh, width: 32, height: v * hh, fill: col, opacity: .45 }, gg); T(gg, cx + x * w, base + 16, lab, 12, { anchor: 'middle', fill: C.muted }); }); }
    else el('path', { d: 'M' + Array.from({ length: 61 }, (_, j) => [cx + j / 60 * w, base - f(j / 60) / mx * hh].join(',')).join('L') + `L${cx + w},${base} L${cx},${base}Z`, fill: col, opacity: .3 }, gg);
    el('line', { x1: cx, x2: cx + w, y1: base, y2: base, stroke: C.muted, 'stroke-width': 1.5 }, gg);
    if (ax) { const u0 = kind === 'unif' ? .1 : 0, u1 = kind === 'unif' ? .9 : 1; T(gg, cx + u0 * w, base + 15, ax[0], 12, { anchor: u0 ? 'middle' : 'start', fill: C.muted }); T(gg, cx + u1 * w, base + 15, ax[1], 12, { anchor: u1 < 1 ? 'middle' : 'end', fill: C.muted }); }
    const mk = el('g', {}, gg); el('line', { x1: 0, x2: 0, y1: base - hh - 4, y2: base, stroke: col, 'stroke-width': 3 }, mk); el('circle', { cx: 0, cy: base - hh - 6, r: 6, fill: col }, mk);
    return { hl, mk, kind, i, key, cx, w }; });
  TL(cg, 1300, y0 + 452, 'Gas price, wind, sun and demand vary too: they move the savings, not the budget.', 15, 480, { fill: C.muted });
  lastOB().draw = t => { const r = runsAt(t), idx = r <= 3 ? Math.max(0, r - 1) : r >= 20000 ? 7 : Math.floor(t * 14) % 400;
    cells.forEach(c => { const u = RUNS[idx][c.i]; c.mk.setAttribute('transform', `translate(${(c.cx + QUANT[c.kind](u) * c.w).toFixed(1)},0)`); c.mk.setAttribute('opacity', r >= 1 ? 1 : 0);
      const k = c.key ? W(23, c.key) : null; c.hl.setAttribute('opacity', k ? (prog(t, k - .2, k + .3) * (1 - prog(t, k + 1.5, k + 2.0))).toFixed(2) : 0); }); }; }
{ const g = add(k20 - .1, E(24), { rise: 30 }); const y0 = TOP + 150, cg = card(g, 110, y0, 1130, 500, { bar: C.band });
  T(cg, 150, y0 + 48, 'Total public cost per run (US$ billion, nominal, incl. maintenance)', 21, { w: 700, fam: 'head' });
  const X0 = 160, X1 = 1200, Y0 = y0 + 440, bx = v => X0 + (v - HG.edges[0]) / (HG.edges[HG.edges.length - 1] - HG.edges[0]) * (X1 - X0);
  el('line', { x1: X0, x2: X1, y1: Y0, y2: Y0, stroke: C.muted, 'stroke-width': 2 }, cg); [1.8, 2.0, 2.2, 2.4, 2.6].forEach(v => T(cg, bx(v), Y0 + 24, v.toFixed(1), 17, { anchor: 'middle', fill: C.muted }));
  // the bin that holds the ceiling is split at the ceiling, so the colours change exactly at the line
  const bars = HG.counts.map((c, i) => { const x0 = bx(HG.edges[i]), x1 = bx(HG.edges[i + 1]), xc = bx(HG.ceiling), split = HG.edges[i] < HG.ceiling && HG.edges[i + 1] > HG.ceiling;
    const r = el('rect', { x: x0 + 1, y: Y0, width: split ? xc - x0 - 3 : x1 - x0 - 2, height: 0, fill: HG.edges[i] >= HG.ceiling ? C.coral : C.band, opacity: .85 }, cg);
    const r2 = split ? el('rect', { x: xc + 2, y: Y0, width: x1 - xc - 3, height: 0, fill: C.coral, opacity: .85 }, cg) : null; return { x0, w: x1 - x0 - 2, r, r2 }; });
  const fly = el('rect', { x: 0, y: 0, width: 10, height: 22, rx: 3, fill: C.acc, opacity: 0 }, cg);
  const cnt = T(cg, 1210, y0 + 48, '', 26, { w: 700, fam: 'head', anchor: 'end', fill: C.teal });
  const pl = el('g', {}, cg); el('line', { x1: bx(HG.p80), x2: bx(HG.p80), y1: y0 + 78, y2: Y0, stroke: C.teal, 'stroke-width': 4 }, pl); T(pl, bx(HG.p80) - 12, y0 + 98, `Budget at P80: US$${HG.p80.toFixed(2)} bn`, 22, { w: 700, fam: 'head', fill: C.teal, anchor: 'end' });
  const cl = el('g', {}, cg); el('line', { x1: bx(HG.ceiling), x2: bx(HG.ceiling), y1: y0 + 150, y2: Y0, stroke: C.coral, 'stroke-width': 4, 'stroke-dasharray': '10 6' }, cl); T(cl, bx(HG.ceiling) + 12, y0 + 170, 'Ceiling US$2.303 bn', 22, { w: 700, fam: 'head', fill: C.coral });
  const share = T(cg, 150, y0 + 488, `${Math.round(HG.under * 100)} of 100 runs stay under the ceiling · all 20,000 runs`, 19, { fill: C.muted });
  lastOB().draw = t => { const r = runsAt(t); let shown = r, flying = null;
    for (let j = 0; j < 3; j++) if (r === j + 1 && t < TR[j] + .7) { shown = j; flying = { j, k: ease(prog(t, TR[j] + .05, TR[j] + .7)) }; }
    const hs = simHeights(shown); bars.forEach((b, i) => [b.r, b.r2].forEach(e => { if (e) { e.setAttribute('height', hs[i].toFixed(1)); e.setAttribute('y', (Y0 - hs[i]).toFixed(1)); } }));
    if (flying) { const bin = DR[flying.j], b = bars[bin], tx = b.x0 + 1, ty = Y0 - hs[bin] - 22; fly.setAttribute('width', b.w); fly.setAttribute('x', lerp(1240, tx, flying.k).toFixed(1)); fly.setAttribute('y', lerp(y0 + 240, ty, flying.k).toFixed(1)); fly.setAttribute('opacity', 1); }
    else fly.setAttribute('opacity', 0);
    cnt.textContent = r === 0 ? '' : r <= 3 ? `Run ${r}` : `${fmt(r)} runs`;
    pl.setAttribute('opacity', prog(t, W(24, '80th') - .2, W(24, '80th') + .4)); cl.setAttribute('opacity', prog(t, W(24, '2.3 billion') - .3, W(24, '2.3 billion') + .3)); share.setAttribute('opacity', prog(t, W(24, '95%') - .2, W(24, '95%') + .4)); }; }
{ const g = add(S(24) + 3.4, E(24), { rise: 16 }); chip(g, 110, TOP + 668, "If costs rise, the order of cuts is set: the rooftop top-up, then lower-wood interior areas, then half of Mezzouna's solar", C.band, { size: 19 }); }

// ---- Slide 11 (steps 25–26): who pays, and in what order
{ const g = add(S(25) + .2, E(26), { rise: 20 }); const cg = card(g, 110, TOP, 1700, 420, { bar: C.cobalt });
  T(cg, 150, TOP + 44, 'Who pays the US$2.19 bn (P80, public money inside the ceiling)', 25, { w: 700, fam: 'head' });
  const k = .64, X0 = 150, by = TOP + 96, bh = 74; const SEG = [['Concessional loans to STEG', 1318, C.cobalt, 'KfW · World Bank · EBRD · EIB · AfDB', 'We propose financing', '60%'], ['Energy Transition Fund', 581, C.teal, 'with donor grants: Nama Facility, Mattei Plan', 'Energy Transition Fund', '26%'],
    ['Grants', 94, C.plum, 'technical aid, water', 'Energy Transition Fund'], ['State budget', 93, C.grey, '', 'Energy Transition Fund'], ['Risk allowance', 106, '#E8A08F', 'to the P80', 'Energy Transition Fund']];
  let x = X0; const segs = SEG.map(([n, v, col, sub, key, pc], i) => { const s = { x, w: v * k, n, v, col, sub, pc, key: W(25, key) + (i >= 2 ? .6 + (i - 2) * .25 : 0) }; x += v * k; return s; });
  const sEls = segs.map((s, i) => { const gg = el('g', {}, cg); const r = el('rect', { x: s.x, y: by, width: 0, height: bh, fill: s.col }, gg);
    const lab = el('g', {}, gg); if (i < 2) { T(lab, s.x + 14, by + 34, s.n, 21, { w: 700, fam: 'head', fill: '#fff' }); T(lab, s.x + 14, by + 60, `US$${fmt(s.v)} m · ${s.pc}`, 19, { fill: '#fff' }); T(lab, s.x + 4, by + bh + 28, s.sub, 17, { fill: C.muted }); }
    else { const ly = by + bh + 34 + (i - 2) * 26; el('path', { d: `M${s.x + s.w / 2},${by + bh} L${s.x + s.w / 2},${by + bh + 6} L1392,${ly - 6}`, stroke: s.col, 'stroke-width': 2, fill: 'none' }, lab); el('rect', { x: 1398, y: ly - 13, width: 13, height: 13, rx: 3, fill: s.col }, lab); T(lab, 1418, ly, `${s.n} · US$${s.v} m`, 16, { w: 700, fill: C.ink }); }
    return { r, lab, s }; });
  // the ceiling comes in once the public money has filled the bar: the line drops, then the label and the headroom
  const ceil = el('g', {}, cg); const cx = X0 + 2303 * k, cLine = el('line', { x1: cx, x2: cx, y1: by - 18, y2: by - 18, stroke: C.coral, 'stroke-width': 4, 'stroke-dasharray': '10 6' }, ceil);
  const cLab = el('g', {}, ceil); T(cLab, cx + 14, by + 22, 'Ceiling', 19, { w: 700, fam: 'head', fill: C.coral }); T(cLab, cx + 14, by + 46, 'US$2.303 bn', 19, { w: 700, fam: 'head', fill: C.coral }); T(cLab, cx + 14, by + 72, 'US$112 m to spare', 16, { fill: C.muted });
  const priv = el('g', {}, cg); const py = by + 190, k2 = 1.9; const PV = [['Households', 94, 'Households and'], ['Rooftops', 75, 'partners contribute'], ['Cement, oilfields', 71, 'outside the ceiling']]; let px0 = X0;
  const pSegs = PV.map(([n, v, key]) => { const gg = el('g', {}, priv); el('rect', { x: px0, y: py, width: v * k2 - 3, height: 56, fill: 'url(#hatchP)', stroke: C.copper, 'stroke-width': 2 }, gg);
    T(gg, px0 + 2, py + 78, `${n} ${v}`, 14, { fill: C.copper, w: 700 }); px0 += v * k2; return { gg, key }; });
  T(priv, X0 + 480, py + 24, 'Outside the ceiling: ≈US$240 m from named payers', 21, { w: 700, fam: 'head', fill: C.copper });
  T(priv, X0 + 480, py + 50, "households' 3% loans on their STEG bill; rooftop owners; cement and oilfield partners pay their share", 18, { fill: '#2b4747' });
  T(cg, 150, TOP + 396, "Our proposed allocation, following each line's precedent; no funder has committed yet. Total project cost ≈US$2.43 bn.", 17, { fill: C.muted });
  lastOB().draw = t => { sEls.forEach(e => { const kk = ease(prog(t, e.s.key - .2, e.s.key + .8)); e.r.setAttribute('width', (e.s.w * kk).toFixed(1)); e.lab.setAttribute('opacity', prog(t, e.s.key + .5, e.s.key + 1.0)); });
    const kc = segs[4].key + .9; ceil.setAttribute('opacity', prog(t, kc - .1, kc + .1)); cLine.setAttribute('y2', (by - 18 + (bh + 138) * ease(prog(t, kc, kc + .7))).toFixed(1)); cLab.setAttribute('opacity', prog(t, kc + .5, kc + 1.0));
    priv.setAttribute('opacity', prog(t, W(25, 'Households') - .2, W(25, 'Households') + .5)); pSegs.forEach(p_ => p_.gg.setAttribute('opacity', prog(t, W(25, p_.key) - .2, W(25, p_.key) + .4))); }; }
{ const g = add(S(26) + .1, E(26), { rise: 20 }); const y0 = TOP + 436, cg = card(g, 110, y0, 1700, 300, { bar: C.band });
  T(cg, 150, y0 + 40, 'The order of work, 2027–2036', 23, { w: 700, fam: 'head' });
  const AX0 = 640, AX1 = 1770, X = y => AX0 + (y - 2027) / 10 * (AX1 - AX0);
  for (let y = 2027; y <= 2037; y++) { el('line', { x1: X(y), x2: X(y), y1: y0 + 60, y2: y0 + 284, stroke: '#DCE8E3', 'stroke-width': 2 }, cg); if (y < 2037) T(cg, X(y) + 6, y0 + 76, String(y), 15, { w: 700, fam: 'head', fill: C.muted }); }
  const ROWS_ = [['Pilot, policy and financing', 2027, 2029, C.teal, 'the pilot'], ['Efficiency and rooftops', 2027, 2034.9, C.lime, 'the pilot'], ['Grid: Skhira–Gabès, Kebili outlet, Algeria tie', 2028, 2031.5, C.band, 'followed by grid'],
    ['Generation: STEG solar, public wind, battery', 2028.5, 2031.5, C.cobalt, 'then generation'], ['Homes and village water scale up', 2029, 2037, C.copper, 'homes scaling']];
  const rs = ROWS_.map(([n, a_, b_, col, key], i) => { const gg = el('g', {}, cg); const y = y0 + 88 + i * 40; T(gg, 150, y + 23, n, 18, { w: 600 }); const r = el('rect', { x: X(a_), y: y + 5, width: 0, height: 26, rx: 6, fill: col }, gg); return { gg, r, w: X(b_) - X(a_), key: W(26, key) }; });
  const note = el('g', {}, cg); chip(note, 1180, y0 + 12, 'The grid comes first, so new power is never stranded', C.band, { size: 17 });
  lastOB().draw = t => { rs.forEach(r => { const kk = ease(prog(t, r.key - .2, r.key + .9)); r.r.setAttribute('width', (r.w * kk).toFixed(1)); r.gg.setAttribute('opacity', prog(t, r.key - .3, r.key + .2)); }); note.setAttribute('opacity', prog(t, W(26, 'grid comes first') - .2, W(26, 'grid comes first') + .4)); }; }

{ const g = add(W(26, 'homes scaling') + 1.0, E(26), { fi: .5 }); const y0 = TOP + 436, X = y => 640 + (y - 2027) / 10 * 1130;   // milestones and decision gates on the order of work
  [[0, 2027.5, 'G1 jobs agreement'], [0, 2029, 'G4 pilot review'], [2, 2030, 'G3 Tebaga award'], [2, 2032, 'Skhira–Gabès link 2032 · Kebili outlet 2033'], [3, 2030, 'G5 Algerian plant financed'], [4, 2029, 'homes scale up after the pilot review']].forEach(([r, yr, lab]) => {
    const x = X(yr), y = y0 + 88 + r * 40 + 18; el('path', { d: `M${x},${y - 12} l12,12 l-12,12 l-12,-12z`, fill: C.coral, stroke: '#fff', 'stroke-width': 2 }, g);
    const tt = T(g, x + 16, y + 5, lab, 14, { w: 700, fill: C.ink }); tt.setAttribute('paint-order', 'stroke'); tt.setAttribute('stroke', 'rgba(247,251,249,.9)'); tt.setAttribute('stroke-width', 5); });
  T(g, 640, y0 + 296, '◆ milestones and decision gates (each gate has a fallback)', 13, { fill: C.muted }); }
{ const g = add(W(26, 'quarterly public reporting') - .2, E(26), { rise: 16 }); chip(g, 620, 912, 'A programme unit runs delivery: a public dashboard every quarter, an independent check every year', C.teal, { size: 17 }); }

// ---- Slide 12 (step 27): payback
{ const g = add(S(27) + .1, E(27), { rise: 20 }); const cg = card(g, 110, TOP, 1180, 740, { bar: C.teal }); T(cg, 150, TOP + 46, 'Public spending and gas savings, cumulative (US$ billion, nominal)', 23, { w: 700, fam: 'head' });
  const D = R4.cum, X0 = 190, X1 = 1250, Y0 = TOP + 650, Y1 = TOP + 110, maxV = Math.max(...D.map(d => d.s90), ...D.map(d => d.sp)) / 1000 * 1.05;
  const xs = y => X0 + (y - 2027) / (2050 - 2027) * (X1 - X0), ys = v => Y0 - v / 1000 / maxV * (Y0 - Y1);
  el('line', { x1: X0, x2: X1, y1: Y0, y2: Y0, stroke: C.muted, 'stroke-width': 2 }, cg); [2027, 2030, 2035, 2040, 2045, 2050].forEach(y => T(cg, xs(y), Y0 + 30, String(y), 18, { anchor: 'middle', fill: C.muted }));
  [0, 2, 4, 6, 8].filter(v => v <= maxV).forEach(v => { el('line', { x1: X0, x2: X1, y1: Y0 - v / maxV * (Y0 - Y1), y2: Y0 - v / maxV * (Y0 - Y1), stroke: '#DCE8E3', 'stroke-width': 1 }, cg); T(cg, X0 - 12, Y0 - v / maxV * (Y0 - Y1) + 6, String(v), 18, { anchor: 'end', fill: C.muted }); });
  const band = el('path', { d: 'M' + D.map(d => [xs(d.y), ys(d.s90)].join(',')).join('L') + 'L' + [...D].reverse().map(d => [xs(d.y), ys(d.s10)].join(',')).join('L') + 'Z', fill: C.teal, opacity: .18 }, cg);
  const sav = el('path', { d: 'M' + D.map(d => [xs(d.y), ys(d.s50)].join(',')).join('L'), fill: 'none', stroke: C.teal, 'stroke-width': 6, pathLength: 1, 'stroke-dasharray': 1 }, cg);
  const sp = el('path', { d: 'M' + D.map(d => [xs(d.y), ys(d.sp)].join(',')).join('L'), fill: 'none', stroke: C.coral, 'stroke-width': 6, pathLength: 1, 'stroke-dasharray': 1 }, cg);
  const clipR = el('clipPath', { id: 'payClip' }, cg); const clipRect = el('rect', { x: X0, y: Y1 - 40, width: 0, height: Y0 - Y1 + 50 }, clipR); band.setAttribute('clip-path', 'url(#payClip)');
  const d46 = D.find(d => d.y === 2046); T(cg, xs(2046), ys(d46.sp) + 34, 'public spending', 22, { w: 700, fam: 'head', fill: C.coral, anchor: 'middle' });
  const lS = T(cg, xs(2045.5), ys(d46.s50) - 24, 'gas savings (P10–P90)', 22, { w: 700, fam: 'head', fill: C.teal, anchor: 'end' });
  const mk = el('g', {}, cg); const xb = (() => { for (let i = 1; i < D.length; i++) { const a0 = D[i - 1].s50 - D[i - 1].sp, a1 = D[i].s50 - D[i].sp; if (a0 < 0 && a1 >= 0) return xs(D[i - 1].y + a0 / (a0 - a1)); } return xs(R4.payback); })(); el('line', { x1: xb, x2: xb, y1: Y1, y2: Y0, stroke: C.ink, 'stroke-width': 3, 'stroke-dasharray': '8 6' }, mk); el('rect', { x: xb - 110, y: Y1 - 44, width: 220, height: 50, rx: 25, fill: C.ink }, mk); T(mk, xb, Y1 - 11, `paid back ${R4.payback}`, 22, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
  T(cg, 150, TOP + 718, `Savings net of payments to the private wind the plan brings forward · medians; paid back by 2050 in ${Math.round(R4.by2050 * 100)}% of runs`, 17, { fill: C.muted });
  lastOB().draw = t => { const k = ease(prog(t, S(27) + .4, W(27, 'By 2041') + .3)); sav.setAttribute('stroke-dashoffset', 1 - k); sp.setAttribute('stroke-dashoffset', 1 - k); clipRect.setAttribute('width', (X1 - X0) * k + 10); mk.setAttribute('opacity', prog(t, W(27, 'By 2041') - .1, W(27, 'By 2041') + .5)); lS.setAttribute('opacity', k > .9 ? 1 : 0); }; }
{ const g = add(W(27, 'net of payments') - .3, E(27), { slide: 60 }); const a = card(g, 1320, TOP, 490, 250, { fill: C.teal }); T(a, 1350, TOP + 88, '≈US$240 m', 62, { w: 700, fam: 'head', fill: '#fff' }); T(a, 1350, TOP + 130, 'of gas savings a year in 2036, net of', 21, { fill: '#fff' }); T(a, 1350, TOP + 158, 'payments to private wind farms', 21, { fill: '#fff' });
  T(a, 1350, TOP + 194, 'US$237 m median (P10–P90: 153–375);', 17, { fill: '#E3F4F1' }); T(a, 1350, TOP + 220, 'US$260 m before those payments', 17, { fill: '#E3F4F1' });
  const b = card(g, 1320, TOP + 270, 490, 250, { bar: C.copper }); T(b, 1350, TOP + 314, 'Value by purpose', 24, { w: 700, fam: 'head' });
  T(b, 1350, TOP + 356, 'Energy lines: US$1.30 back per US$1', 21, { w: 700, fam: 'head', fill: C.teal }); T(b, 1350, TOP + 382, 'on fuel alone (US$1.64 with carbon)', 18, { fill: '#2b4747' });
  T(b, 1350, TOP + 426, 'Homes: ≈US$3,800 per home off wood', 21, { w: 700, fam: 'head', fill: C.copper }); T(b, 1350, TOP + 452, 'for ≈317,000 people', 18, { fill: '#2b4747' }); T(b, 1350, TOP + 496, 'Carbon: World Bank lowest path', 14, { fill: C.muted }); }

// ---- Slide 13 (steps 28–30 after renumbering): what could stop us. The table stays; Algeria's plant pops up beside it
{ const g = add(S(28) + .1, E(30), { rise: 20 }); const TW = 1090; const cg = card(g, 110, TOP, TW, 720, { bar: C.band });
  const HX = [150, 512, 690]; [['RISK', HX[0]], ['LIKELIHOOD / IMPACT', HX[1]], ['OUR ANSWER', HX[2]]].forEach(([s, x]) => T(cg, x, TOP + 44, s, 13, { w: 700, fam: 'head', fill: C.muted, ls: 1 }));
  const RK = [['The state’s wind tenders stall at financing', 'Kairouan’s solar plant took four years', ['High', 'High', C.coral], 'We fund delivery: wind data, a tender team, a payment guarantee; Kebili’s line only after the award', 'MIME, STEG', S(28) + .4],
    ['People stop projects', 'the electricity union once blocked a solar plant for three years', ['Medium', 'High', '#E8913F'], 'A jobs agreement before any tender; a community-benefit fund; grievance desks', 'MIME, STEG', S(29) + .2],
    ['Algeria’s 1,400-MW plant is not financed', 'a national risk outside our plan', ['Medium', 'High', C.grey], 'We prepare its site and contracts (L14); STEG’s studied fallback: 8 gas turbines into 4 combined cycles; our results hold either way', 'STEG, Sonelgaz', S(30) + .2],
    ['Elections in 2027 and 2029', 'a new government revisits the plan', ['Medium', 'Medium', '#D9B64A'], 'A decree, the finance law and loan agreements keep it going', 'Prime Ministry', W(30, "What's more important") + 3.5]];
  const rows = RK.map(([r, sub, [l, im, col], ans, own, key], i) => { const gg = el('g', {}, cg); const y = TOP + 64 + i * 160, h = 148; el('rect', { x: 130, y, width: TW - 40, height: h, rx: 8, fill: i % 2 ? '#fff' : '#EEF5F2' }, gg);
    TL(gg, HX[0], y + 38, r, 22, 340, { w: 700, fam: 'head' }); TL(gg, HX[0], y + 104, sub, 15, 340, { fill: C.muted });
    el('rect', { x: HX[1], y: y + 18, width: 156, height: 34, rx: 17, fill: col }, gg); T(gg, HX[1] + 78, y + 41, `${l} / ${im}`, 15, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' });
    TL(gg, HX[2], y + 38, ans, 18, 480, { w: 600, fill: C.band }); T(gg, HX[2], y + h - 14, 'Owner: ' + own, 15, { w: 700, fam: 'head', fill: C.muted }); return { gg, key }; });
  lastOB().draw = t => rows.forEach(r => r.gg.setAttribute('opacity', prog(t, r.key - .2, r.key + .4))); }

// ---- step 31 (before renumbering): Algeria's plant, a national risk outside our plan, and STEG's studied fallback, beside the table
{ const A1 = S(30) + .4, A2 = E(30); const kB = W(30, 'backup plan');
  const g = add(A1, A2, { rise: 30, fi: .3, fo: .3 }); const cg = card(g, RX, TOP, RW, 690, { bar: C.gas });
  T(cg, RX + 32, TOP + 44, 'A NATIONAL RISK OUTSIDE OUR PLAN', 17, { w: 700, fam: 'head', fill: C.gas, ls: 2 });
  T(cg, RX + 32, TOP + 90, 'Algeria’s 1,400-MW gas plant', 30, { w: 700, fam: 'head' }); T(cg, RX + 32, TOP + 124, 'agreed 4 Oct 2026 · site not yet published · not financed', 18, { fill: C.coral, w: 600 });
  const o1 = el('g', {}, cg); TL(o1, RX + 32, TOP + 172, 'We prepare its site, connection and contracts (L14); none of its power counts in our results', 20, RW - 64, { fill: '#2b4747' });
  const o2 = el('g', {}, cg); T(o2, RX + 32, TOP + 248, 'STEG’s backup, studied in its 2024 report:', 20, { w: 700, fam: 'head' });
  const gts = Array.from({ length: 8 }, (_, i) => { const gi = el('g', {}, o2); ICON.plant(gi); return gi; }), ccs = Array.from({ length: 4 }, (_, j) => { const gj = el('g', {}, o2); ICON.plant(gj); el('circle', { r: 21, fill: 'none', stroke: C.teal, 'stroke-width': 4 }, gj); return gj; });
  const lab8 = T(o2, RX + 32, TOP + 352, '8 gas turbines', 18, { fill: C.muted }), lab4 = T(o2, RX + 32, TOP + 352, '→ 4 combined cycles: more power from the same gas', 18, { w: 700, fill: C.teal });
  const o3 = el('g', {}, cg); T(o3, RX + 32, TOP + 410, 'If it is not built, a cautious 2036 evening is short by:', 19, { w: 700, fam: 'head' });
  const bars = [['without our plan', 1712, C.coral], ['with our plan', 1411, C.teal]].map(([lab, v, col], i) => { const y = TOP + 434 + i * 60; T(o3, RX + 32, y + 30, lab, 19, { fill: C.muted }); const r = el('rect', { x: RX + 210, y: y + 6, width: 0, height: 34, rx: 5, fill: col }, o3); const vt = T(o3, 0, y + 31, '', 21, { w: 700, fam: 'head' }); return { r, v, vt }; });
  const o4 = el('g', {}, cg); T(o4, RX + 32, TOP + 600, 'Our savings hold either way.', 26, { w: 700, fam: 'head', fill: C.teal }); T(o4, RX + 32, TOP + 632, 'The plan narrows the gap with or without it.', 19, { fill: '#2b4747' });
  T(cg, RX + 32, TOP + 672, 'TSA, 4 Oct 2026; STEG 2024 activity report, p. 21; our cautious case', 14, { fill: C.muted });
  lastOB().draw = t => { o1.setAttribute('opacity', prog(t, W(30, 'We help prepare') - .2, W(30, 'We help prepare') + .4)); o2.setAttribute('opacity', prog(t, kB - .2, kB + .4));
    const cv = ease(prog(t, kB + 1.0, kB + 2.2)); gts.forEach((gi, i) => { const x0 = RX + 50 + i * 66, x1 = RX + 50 + Math.floor(i / 2) * 132 + 33; gi.setAttribute('transform', `translate(${lerp(x0, x1, cv).toFixed(1)},${TOP + 300}) scale(1.3)`); gi.setAttribute('opacity', (1 - cv).toFixed(2)); });
    ccs.forEach((gj, j) => { gj.setAttribute('transform', `translate(${RX + 50 + j * 132 + 33},${TOP + 300}) scale(1.3)`); gj.setAttribute('opacity', cv.toFixed(2)); }); lab8.setAttribute('opacity', (1 - cv).toFixed(2)); lab4.setAttribute('opacity', cv.toFixed(2));
    const kv = W(30, "What's more important") + .4; o3.setAttribute('opacity', prog(t, kv - .6, kv)); bars.forEach((b_, i) => { const k = ease(prog(t, kv - .4 + i * .4, kv + .4 + i * .4)); b_.r.setAttribute('width', (b_.v * .17 * k).toFixed(1)); b_.vt.setAttribute('x', RX + 222 + b_.v * .17 * k); b_.vt.textContent = k > .05 ? `${fmt(Math.round(b_.v * k))} MW` : ''; });
    o4.setAttribute('opacity', prog(t, kv + .4, kv + .9)); }; }

// ---- Slide 15 (steps 32–33): Mezzouna, 2036
home(S(31), E(31) + .3, 'final', 31);
{ const g = add(S(31) + .4, E(31), { slide: 60 }); const CH = [['Warm, with no smoke', C.copper, 'warm'], ['The alarm stays silent', C.coral, 'alarm'], ['Cool on summer afternoons', C.cobalt, "it's cool"], ['Lights on at the evening peak', C.gold, 'lights stay on'], ['The village tap runs on solar', C.water, 'village tap']];
  const cs = CH.map(([s, col, key], i) => { const gg = el('g', {}, g); chip(gg, RX + 20, TOP + 20 + i * 100, s, col, { size: 28 }); return { gg, key }; });
  lastOB().draw = t => cs.forEach(c => c.gg.setAttribute('opacity', prog(t, W(31, c.key) - .3, W(31, c.key) + .3))); }
const ROWS = [['Renewable share of electricity', '5.4%', 30.3, 39.7, v => v.toFixed(0) + '%', 45], ['Gas-fired electricity', '19.3 TWh', 17.6, 14.6, v => v.toFixed(1) + ' TWh', 20],
  ['Imported gas bill (at 2025 prices)', 'US$1.41 bn', 1.78, 1.49, v => 'US$' + v.toFixed(2) + ' bn', 2.0], ['Homes heating with wood (six governorates)', '324,974', 305800, 214000, v => '≈' + fmt(Math.round(v / 1000) * 1000), 330000]];
{ const a = S(32) + .1, b = E(32), y0 = TOP + 10; const g = add(a, b, { rise: 30 }); const x = 110, w = 1700, cg = card(g, x, y0, w, 428, { bar: C.band });
  T(cg, x + 40, y0 + 52, 'Tunisia in 2036: two futures', 30, { w: 700, fam: 'head' });
  T(cg, x + 830, y0 + 52, 'Today', 21, { w: 700, fam: 'head', fill: C.muted }); T(cg, x + 1010, y0 + 52, '2036, no plan', 21, { w: 700, fam: 'head', fill: C.coral }); T(cg, x + 1360, y0 + 52, '2036, with the plan', 21, { w: 700, fam: 'head', fill: C.teal });
  const rows = ROWS.map(([lab, today, np, wp, f, mx], i) => { const y = y0 + 110 + i * 88; el('rect', { x: x + 30, y: y - 34, width: w - 60, height: 76, rx: 8, fill: i % 2 ? '#fff' : '#EEF5F2' }, cg);
    T(cg, x + 50, y + 10, lab, 24, { w: 600 }); T(cg, x + 830, y + 10, today, 24, { fill: C.muted });
    const rN = el('rect', { x: x + 1010, y: y - 14, width: 0, height: 22, rx: 4, fill: C.coral, opacity: .85 }, cg), vN = T(cg, x + 1010, y + 36, '', 21, { w: 700, fill: C.coral });
    const rP = el('rect', { x: x + 1360, y: y - 14, width: 0, height: 22, rx: 4, fill: C.teal }, cg), vP = T(cg, x + 1360, y + 36, '', 21, { w: 700, fill: C.teal });
    return { rN, vN, rP, vP, np, wp, f, mx }; });
  // each row on its words: renewables, then gas-fired power; CO₂ and wood follow
  const KR = [[S(32) + .5, S(32) + .9], [W(32, 'a tenth'), W(32, 'by a quarter')], [W(32, 'gas bill'), W(32, '260 million')], [W(32, 'carbon dioxide') + .6, W(32, 'carbon dioxide') + 1.0]];
  lastOB().draw = t => rows.forEach((r, i) => { const kN = ease(prog(t, KR[i][0] - .2, KR[i][0] + .6)); r.rN.setAttribute('width', (300 * r.np / r.mx * kN).toFixed(1)); r.vN.textContent = kN > .05 ? r.f(r.np) : '';
    const kP = ease(prog(t, KR[i][1] - .2, KR[i][1] + .6)); r.rP.setAttribute('width', (300 * r.wp / r.mx * kP).toFixed(1)); r.vP.textContent = kP > .05 ? r.f(r.wp) : ''; }); }
{ const TL3 = [['≈US$260 m', 'a year of imported gas no longer bought (2036); ≈US$240 m after paying the private wind farms', C.teal, ['260 million', 0]], ['≈1.25 Mt', 'less CO₂ a year from power in 2036, ≈6 Mt over 2027–36', '#5E7F1F', ['million tonnes', 0]], ['About even', 'the cautious summer evening, instead of ≈300 MW short', C.cobalt, ['million tonnes', .7]], ['≈320,000', 'villagers with steady water', C.water, ['million tonnes', 1.4]]];
  const g = add(S(32) + .3, E(32), {}); const ts = TL3.map(([big, sub, col, key], i) => { const x = 110 + i * 430, gg = el('g', {}, g); const cg = card(gg, x, TOP + 462, 410, 200, { fill: col });
    T(cg, x + 28, TOP + 532, big, 48, { w: 700, fam: 'head', fill: '#fff' }); TL(cg, x + 28, TOP + 574, sub, 18, 360, { fill: '#fff' }); return { gg, key }; });
  lastOB().draw = t => ts.forEach(c => { const e = ease(prog(t, W(32, c.key[0]) + c.key[1] - .3, W(32, c.key[0]) + c.key[1] + .4)); c.gg.setAttribute('opacity', e.toFixed(2)); c.gg.setAttribute('transform', `translate(0,${((1 - e) * 20).toFixed(1)})`); }); }

// ---- Slide 15 (step 33): the one sentence, then questions
{ const a = S(33) + .1, b = W(33, 'Thank you') - .2; const g = add(a, b, { rise: 30, fi: .7 }); const x = 200, w = 1520; const cg = card(g, x, 230, w, 520, { bar: C.coral });
  T(cg, x + 60, 300, 'OUR PLAN', 22, { w: 700, fam: 'head', fill: C.coral, ls: 3 });
  const ph = [['Fix what exists.', C.teal, 'Fix what exists'], ['Build clean power.', C.cobalt, 'build clean power'], ['Serve homes and villages.', C.copper, 'serve homes']]; let xx = x + 60; const pe = [];
  ph.forEach(([s, col, key]) => { const tt = T(cg, xx, 400, s, 44, { w: 700, fam: 'serif', fill: col }); pe.push({ tt, key }); xx += measure(s, 44, 700, 'serif') + 22; });
  const sub = el('g', {}, cg); TL(sub, x + 60, 490, 'So that a country where almost every home has electricity makes sure every home is also well served.', 32, w - 120, { w: 600, fam: 'head', fill: C.band, lh: 44 });
  T(cg, x + 60, 700, 'P80 US$2.19 bn inside the US$2.303 bn ceiling · ≈92,000 families off wood · a quarter less gas for power · paid back by 2041', 20, { fill: C.muted });
  lastOB().draw = t => { pe.forEach(p => p.tt.setAttribute('opacity', prog(t, W(33, p.key) - .3, W(33, p.key) + .3))); sub.setAttribute('opacity', prog(t, W(33, "That's how") - .2, W(33, "That's how") + .5)); }; }
{ const g = add(W(33, 'Thank you') - .3, DUR + 1, { fi: .8, fo: 0 }); el('rect', { x: 0, y: 72, width: 1920, height: 958, fill: C.night }, g);
  T(g, 960, 196, 'Thank you', 64, { w: 700, fam: 'head', fill: '#fff', anchor: 'middle' }); T(g, 960, 250, 'Questions', 30, { w: 600, fam: 'head', fill: C.acc, anchor: 'middle' });
  T(g, 110, 318, 'REFERENCES', 15, { w: 700, fam: 'head', fill: C.acc, ls: 3 });
  const REF = [
    ['Official data and utilities', ['INS, General Census of Population and Housing 2024: connections, heating, air conditioning, water', 'ONEM, energy balance 2025 and monthly bulletins 2026',
      'STEG, activity report 2024 (pp. 16–22); network map 2023', 'STEG, load-shedding lists, 20 Aug and 3 Sep 2026; winter carbon monoxide guidance', 'STEG investment plan, via Business News, 9 Oct 2026',
      'Ministry of Industry, wind tender plan, via TAP, 23 Dec 2025', 'ETAP, oil and gas licence map', 'ANME, Prosol Économique terms, 2024']],
    ['Press', ['TAP and Webmanagercenter: STEG cost and price, and STEG debts, 29 Jun 2026; July demand and rotating cuts, 15 Jul 2026; UGTT electricity federation, 27 Jul 2020',
      'Webdo, 21 Sep 2023 (2023 blackout)', 'TSA Algérie, 4 Oct 2026 (Algeria’s 1,400-MW plant)', 'Algérie Eco, 24 Jun 2026 (Sonelgaz peak)', 'Il Sole 24 Ore, 1 May 2026 (zero prices)',
      'Africa Energy, 2020 (Sonatrach–STEG gas contract)', 'GTAI, 7 Oct 2025 (Sidi Daoud, KfW)', 'La Presse (Jbel Oust waste heat); Mosaïque FM, 24 Mar 2025 (cement plants)', 'AGBI (Kairouan solar); SolarQuarter (2018 tender)']],
    ['Institutions and research', ['World Bank: World Development Indicators 2025; TEREG programme (metering, Dec 2024 solar bids); Solar Pumping, 2018', 'AFD, metering programme',
      'Med-TSO (Jendouba–Chefia 400 kV); Terna and STEG (ELMED)', 'LBNL, air-conditioner efficiency cost-benefit study (EL2)', 'WHO, indoor air quality guidelines',
      'International Alert, 2017 (village water associations)', 'Flyvbjerg and Gardner, 2023 (cost overruns by technology)']],
    ['Competition and our analysis', ['Switch Global Competition 2026, case packet (budget ceiling US$2.303 bn, p. 14)', 'Team 199 model: 20,000 Monte Carlo runs, 2026–2036; peak ledger; payback; imported gas bill at the 2025 price']],
    ['Credits', ['Visuals, maps and animations: built by Team 199 from our own data, with AI-assisted coding (as the competition rules allow)',
      'Map background: OpenStreetMap land and water data, via NASA GIBS tiles', 'Homes map: building positions from Microsoft Building Footprints, via our atlas']]];
  const CX = [110, 680, 1250], CW = 540; let col = 0, yy = 356;
  REF.forEach(([h, items], gi) => { if (gi === 2) { col = 2; yy = 356; } else if (gi === 1) { col = 1; yy = 356; }
    T(g, CX[col], yy, h, 17, { w: 700, fam: 'head', fill: '#fff' }); yy += 28;
    items.forEach(it => { const ls = wrap(it, 15, CW); ls.forEach((l, j) => T(g, CX[col], yy + j * 20, l, 15, { fill: '#B9D3CC' })); yy += ls.length * 20 + 8; }); yy += 14; }); }

// the running budget counter (base cost, 2026 US$): from slide 5 to the budget slide
{ const g = add(S(12) + .4, E(23) + .4, { rise: 20, fo: .6 }); const x = 620, y = 950, w = 840;
  el('rect', { x, y, width: w, height: 70, rx: 12, fill: 'rgba(11,59,60,.95)', filter: 'url(#sh)' }, g);
  T(g, x + 20, y + 24, 'BUDGET (BASE)', 13, { w: 700, fam: 'head', fill: C.acc, ls: 1.5 }); const val = T(g, x + 20, y + 56, 'US$0 m', 28, { w: 700, fam: 'head', fill: '#fff' });
  T(g, x + 228, y + 24, 'the fifteen lines · all details in the backup slides', 13, { w: 600, fill: '#B9D3CC' });
  const codes = Object.keys(LINES), sx = x + 228, sw = 38; const slots = codes.map((c, i) => { const gg = el('g', {}, g); const r = el('rect', { x: sx + i * sw, y: y + 34, width: sw - 4, height: 26, rx: 5, fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 1.5 }, gg);
    const tx = T(gg, sx + i * sw + (sw - 4) / 2, y + 52, c, 12, { w: 700, fam: 'head', fill: '#7FA39B', anchor: 'middle' }); return { r, tx, c, col: PCOL[LINES[c][0]] }; });
  lastOB().draw = t => { let tot = 0; slots.forEach(s => { const k = ease(prog(t, LKEY[s.c], LKEY[s.c] + .8)); tot += LINES[s.c][1] * k; const on = k > .02;
      s.r.setAttribute('fill', on ? s.col : 'none'); s.r.setAttribute('stroke', on ? s.col : 'rgba(255,255,255,.35)'); s.tx.setAttribute('fill', on ? '#fff' : '#7FA39B'); });
    val.textContent = 'US$' + fmt(Math.round(tot)) + ' m'; }; }

// ================================================================= FRAME ===================================================================
const F = $('frame');
el('rect', { x: 0, y: 0, width: 1920, height: 72, fill: C.band }, F); el('rect', { x: 0, y: 1030, width: 1920, height: 50, fill: C.band }, F);
el('image', { href: 'assets/logo_reversed.svg', x: 30, y: 8, width: 74, height: 56 }, F);
T(F, 118, 44, 'TEAM 199 · JOULE INITIATIVE · A TEN-YEAR ENERGY PLAN FOR TUNISIA', 17, { w: 600, fam: 'head', fill: '#9FC0B8', ls: 2 });
const SECT = [['Tunisia', S(1)], ['Our answer', S(10)], ['Plan', S(12)], ['Partners', S(21)], ['Cost', S(23)], ['Risks', S(28)], ['2036', S(31)]];
let ax = 1890; const agenda = [...SECT].reverse().map(([n]) => { const w = measure(n, 18, 600, 'head'); ax -= w; const t = T(F, ax, 44, n, 18, { w: 600, fam: 'head', fill: '#9FC0B8' }); const u = el('rect', { x: ax, y: 54, width: w, height: 3, fill: C.acc, opacity: 0 }, F); ax -= 34; return { t, u }; }).reverse();
el('rect', { x: 30, y: 1040, width: 1860, height: 4, rx: 2, fill: 'rgba(255,255,255,.18)' }, F); const progBar = el('rect', { x: 30, y: 1040, width: 0, height: 4, rx: 2, fill: C.coral }, F);
SECT.forEach(([, a]) => el('rect', { x: 30 + 1860 * a / DUR - 1, y: 1035, width: 2, height: 14, fill: 'rgba(255,255,255,.6)' }, F));
const srcT = T(F, 30, 1068, '', 16, { fill: '#B9D3CC' }); const slideT = T(F, 1890, 1068, '', 15, { w: 700, fam: 'head', fill: '#9FC0B8', anchor: 'end', ls: 1 });
// slide title band (under the header), one title per slide
const SL = window.DECK.slides.map(([id, title], i) => ({ id, title, a: S(id), b: i + 1 < window.DECK.slides.length ? S(window.DECK.slides[i + 1][0]) : DUR + 1, n: i + 1 }));
const tband = el('g', {}, F); const tbRect = el('rect', { x: 0, y: 72, width: 1920, height: 76, fill: 'rgba(226,237,233,.94)' }, tband); el('rect', { x: 0, y: 147, width: 1920, height: 2, fill: C.rule }, tband);
const tbMark = el('rect', { x: 40, y: 92, width: 8, height: 38, rx: 4, fill: C.coral }, tband); const tbText = T(tband, 64, 124, '', 36, { w: 700, fam: 'head', fill: C.ink });
const who = el('g', {}, F); el('rect', { x: 30, y: 950, width: 560, height: 66, fill: 'rgba(11,59,60,.94)' }, who); el('rect', { x: 30, y: 950, width: 7, height: 66, fill: C.acc }, who);
const whoN = T(who, 54, 978, '', 25, { w: 700, fam: 'head', fill: '#fff' }), whoR = T(who, 54, 1004, '', 18, { fill: '#B9D3CC' });

// ================================================================= RENDER ==================================================================
function stepAt(t) { let k = 0; for (let i = 0; i < STEPS.length; i++) if (t >= STEPS[i].start - .001) k = i; return k; }
function slideAt(t) { let k = 0; SL.forEach((s, i) => { if (t >= s.a - .001) k = i; }); return SL[k]; }
function render(t) {
  if (!LIVE) AMB = t;
  const [c, s, axX] = camAt(t); curS = s; const tx = axX - c[0] * s, ty = AY - c[1] * s;
  $('cam').setAttribute('transform', `translate(${tx.toFixed(2)},${ty.toFixed(2)}) scale(${s.toFixed(5)})`);
  const mapOn = 1 - veilAt(t); $('veil').setAttribute('opacity', (1 - mapOn).toFixed(3));
  country.setAttribute('stroke-dashoffset', (1 - ease(prog(t, S(3) + .8, S(3) + 3.6))).toFixed(4)); country.setAttribute('stroke-width', (3.2 / s).toFixed(3));
  country.setAttribute('fill-opacity', (.75 * prog(t, S(3) + 2.4, S(3) + 3.6)).toFixed(3));
  for (const g of G.govs) { const e = govEl[g.code]; let col = '#fff', a = 0; const iu = URBAN.indexOf(g.code), ir = INTERIOR.indexOf(g.code);
    if (iu >= 0) { a = .85 * ease(prog(t, W(3, 'Most of its') + iu * .08, W(3, 'Most of its') + .8 + iu * .08)) * (1 - prog(t, E(3), E(3) + .8)); col = C.teal; }
    if (ir >= 0) { const ar = .8 * ease(prog(t, W(3, 'The interior') + ir * .06, W(3, 'The interior') + .8 + ir * .06)) * (1 - prog(t, E(3), E(3) + .8)); if (ar > a) { a = ar; col = C.copper; } }
    const w = prog(t, W(5, 'Almost a quarter') - .4, W(5, 'Almost a quarter') + .8) * (1 - prog(t, W(5, 'Water is the other') - .2, W(5, 'Water is the other') + .6)); if (w > 0) { col = g.wood >= 50 ? '#B5371F' : g.wood >= 25 ? '#E0773A' : '#F2C9A0'; a = Math.max(a, .85 * ease(w)); }
    if (g.code === '43') { const m = prog(t, S(8) + .6, S(8) + 1.4) * (1 - prog(t, E(8), E(8) + .5)); if (m > 0) { col = C.coral; a = Math.max(a, .35 * m); } }
    e.setAttribute('fill', col); e.setAttribute('fill-opacity', a.toFixed(3)); e.setAttribute('stroke-opacity', Math.min(1, a * 2).toFixed(3)); e.setAttribute('stroke-width', (1.2 / s).toFixed(2)); }
  // grid: drawn in step 7 ("It shows in the grid"), dimmed after, brighter again for "build clean power"
  const g0 = S(7) + .3, gridOn = t >= g0 ? 1 : 0, gridDim = 1 - .55 * prog(t, E(7), E(7) + 1) + .25 * prog(t, S(14), S(14) + 1) - .25 * prog(t, E(15), E(15) + 1);
  // the rotation cuts blink only while that sentence is spoken; then the 2023 blackout: everything goes dark, Algeria's power comes in, the lights return from the west
  const kCut = W(7, 'cut power'), kFail = W(7, 'In 2023') - .2, kAlg = W(7, 'Algeria had'), boIn = prog(t, kFail, kFail + .6) * (1 - prog(t, E(7) - .2, E(7) + .4));
  const bu = t - kFail, boOff = (bu < 0 ? 0 : bu < .6 ? (Math.floor(bu / .15) % 2 === 0 ? 1 : 0) : 1) * (1 - prog(t, E(7) - .2, E(7) + .4));   // blinks twice, then off
  blackout.setAttribute('opacity', 0);
  for (const L of lineEls) { const a = g0 + L.d0 * 2.0; L.e.setAttribute('stroke-width', (L.w / s).toFixed(3)); L.e.setAttribute('stroke-dashoffset', (1 - ease(prog(t, a, a + .8))).toFixed(4)); const g3 = .75 * prog(t, W(3, 'almost every home') - .6, W(3, 'almost every home') + .4) * (1 - prog(t, E(3) - .3, E(3) + .2)); if (t < g0 && g3 > 0) L.e.setAttribute('stroke-dashoffset', 0);
    L.e.setAttribute('opacity', Math.max(g3, gridOn * gridDim * (1 - .92 * boOff * (1 - prog(t, kAlg + 1.4, kAlg + 3.6)))).toFixed(3)); L.e.style.display = (t >= a || g3 > 0) ? '' : 'none'; }
  for (const Sb of subEls) { const a = g0 + .4 + Sb.d0 * 2.0, k = back(prog(t, a, a + .5)); let on = prog(t, a, a + .2) * (1 - .9 * prog(t, E(7), E(7) + .8));
    if (t > kCut && t < kFail - .15) on *= (Math.sin(t * 9 + Sb.d0 * 40) > -.2 ? 1 : .1);   // rolling cuts: substations blink in rotation
    const back_ = prog(t, kAlg + 1.3 + Sb.dA * 2.2, kAlg + 1.7 + Sb.dA * 2.2); on *= 1 - .95 * boOff * (1 - back_);
    const s3 = .8 * prog(t, W(3, 'almost every home') - .4, W(3, 'almost every home') + .4) * (1 - prog(t, E(3) - .3, E(3) + .2)); on = Math.max(on, s3);   // step 3: the grid reaches almost every home
    Sb.g.setAttribute('transform', `translate(${Sb.p[0]},${Sb.p[1]}) scale(${(Math.max(k, s3 > 0 ? .8 : 0, .001) / s).toFixed(4)})`); Sb.g.setAttribute('opacity', on.toFixed(2)); Sb.g.style.display = on > .01 ? '' : 'none'; 
    const rOn = prog(t, kFail + .6, kFail + .9) * (1 - back_) * (1 - prog(t, E(7) - .2, E(7) + .4));   // tiny red marks while the grid is down
    if (!Sb.r && rOn > 0) { Sb.r = el('g', {}, Sb.g.parentNode); el('circle', { r: 5.5, fill: C.coral, stroke: '#fff', 'stroke-width': 1.5 }, Sb.r); el('path', { d: 'M-2.4,-2.4 L2.4,2.4 M2.4,-2.4 L-2.4,2.4', stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, Sb.r); }
    if (Sb.r) { Sb.r.setAttribute('transform', `translate(${Sb.p[0]},${Sb.p[1]}) scale(${(1 / s).toFixed(4)})`); Sb.r.setAttribute('opacity', rOn.toFixed(2)); Sb.r.style.display = rOn > .01 ? '' : 'none'; } }
  for (const Pp of tmPaths) { const a = W(4, 'one pipeline') - .6 + Pp.i * .8, d = 1 - ease(prog(t, a, a + 1.0)), on = prog(t, a, a + .1) * (1 - prog(t, W(4, 'The government aims') - .2, W(4, 'The government aims') + .6));
    Pp.cas.setAttribute('stroke-width', (12 / s).toFixed(2)); Pp.line.setAttribute('stroke-width', (7 / s).toFixed(2)); Pp.cas.setAttribute('stroke-dashoffset', d); Pp.line.setAttribute('stroke-dashoffset', d);
    Pp.flow.setAttribute('stroke-width', (3 / s).toFixed(2)); Pp.flow.setAttribute('stroke-dasharray', `${(10 / s).toFixed(1)} ${(16 / s).toFixed(1)}`); Pp.flow.setAttribute('stroke-dashoffset', (-(AMB * 60) / s).toFixed(1));
    [Pp.cas, Pp.line].forEach(e => e.setAttribute('opacity', on)); Pp.flow.setAttribute('opacity', on * prog(t, a + 1.0, a + 1.4)); }
  obRender(t);
  // frame
  const k = stepAt(t), st = STEPS[k], sl = slideAt(t);
  progBar.setAttribute('width', (1860 * clamp(t / DUR)).toFixed(1));
  let si = 0; SECT.forEach(([, a], i) => { if (t >= a - .01) si = i; }); agenda.forEach((A, i) => { A.t.setAttribute('fill', i === si ? '#fff' : '#9FC0B8'); A.u.setAttribute('opacity', i === si ? 1 : 0); });
  srcT.textContent = st.src ? 'Source: ' + st.src : ''; slideT.textContent = (FINAL ? `${sl.n} / ${SL.length}` : `slide ${sl.n} of ${SL.length} · step ${st.id} of ${STEPS.length}`);
  const tIn = prog(t, sl.a, sl.a + .5); tbText.textContent = sl.title; tband.setAttribute('opacity', sl.title ? tIn.toFixed(2) : 0);
  const spk = TM.speakers[st.spk]; whoN.textContent = spk.name; whoR.textContent = spk.title; who.setAttribute('opacity', (t < W(33, 'Thank you') - .3 && t > ST[1].speech - .3) ? 1 : 0);
  const cue = TM.subs.find(([a, b]) => t >= a && t <= b + .1); $('cc').innerHTML = cue ? `<b>${spk.name.split(' ')[0]}</b>${cue[2]}` : ''; $('cc').style.visibility = cue && ccOn ? 'visible' : 'hidden';
  const tp = RS.length ? planReal(t) : t, plan = `${Math.floor(tp / 60)}:${String(Math.floor(tp % 60)).padStart(2, '0')}`, live = mode === 'present' ? (() => { const e = (performance.now() - liveT0) / 1000; return ` · live ${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, '0')}`; })() : '';
  $('clock').textContent = `planned ${plan}${live} · slide ${sl.n}/${SL.length} · step ${st.id}/${STEPS.length}`;
}

// ================================================================= MODES ===================================================================
const RENDER = location.search.includes('render');
const FINAL = !!window.DECK_FINAL;   // the deck sent to the organisers: no voices, no rehearsal tools
let LIVE = false, ccOn = false, mode = 'idle', raf = null, liveT0 = 0;
// ---- per-speaker pace: each member's words a minute scales the deck clock on their own steps, their prompter and the voice
// (base = the placeholder voices' pace, DECK.wpm). Every frame is a function of time, so a faster clock moves every card, fill and map move together.
const BASE = window.DECK.wpm || 165, SPK = Object.keys(TM.speakers);
const SPD = Object.fromEntries(SPK.map(k => [k, BASE]));
try { const sv = JSON.parse(localStorage.getItem('joule_r4_spd') || '{}'); SPK.forEach(k => { if (+sv[k]) SPD[k] = +sv[k]; }); } catch (e) {}
const STEPP = {}; try { Object.assign(STEPP, JSON.parse(localStorage.getItem('joule_r4_stepwpm') || '{}')); } catch (e) {}
const paceOf = i => { const st = STEPS[i]; return +STEPP[st.id] || st.wpm || SPD[st.spk]; };   // ↑/↓ change > the step's pace in the deck > the speaker's pace (⚙ Speeds)
const stepK = i => paceOf(i) / BASE, spdK = k => SPD[k] / BASE;
let RS = [];   // when each step starts in real seconds at the members' paces
function respeed(save) { let a = 0; RS = STEPS.map((st, i) => { const r = a; a += (st.end - st.start) / stepK(i); return r; }); RS.push(a);
  if (save) { try { localStorage.setItem('joule_r4_spd', JSON.stringify(SPD)); localStorage.setItem('joule_r4_stepwpm', JSON.stringify(STEPP)); } catch (e) {} updSpd(); } }
function planReal(t) { const i = stepAt(t), st = STEPS[i]; return RS[i] + Math.max(0, t - st.start) / stepK(i); }
respeed(false);
if (RENDER) document.body.classList.add('render');
function fit() { const k = Math.min(innerWidth / 1920, innerHeight / 1080); $('wrap').style.transform = RENDER ? '' : `scale(${k})`; $('wrap').style.left = RENDER ? '0' : ((innerWidth - 1920 * k) / 2) + 'px'; $('wrap').style.top = RENDER ? '0' : ((innerHeight - 1080 * k) / 2) + 'px'; }
addEventListener('resize', fit); fit();
// Voice: one placeholder clip per step (voice.py), started when the step's speech begins
const clips = STEPS.map(s => { if (!s.voice || FINAL) return null; const a = new Audio(s.voice); a.preload = 'auto'; return a; });
let voiceOn = !FINAL && TM.voiced > 0; const played = new Set();
function hush() { clips.forEach(a => { if (a && !a.paused) a.pause(); }); }
function cue(i, at) { const a = clips[i]; if (!voiceOn || !a || played.has(i)) return; played.add(i); a.preservesPitch = true; a.playbackRate = stepK(i); a.currentTime = Math.max(0, at); a.play().catch(() => {}); }
function setVoice(on) { voiceOn = on && !FINAL && TM.voiced > 0; $('bVoice').classList.toggle('on', voiceOn); $('bVoice').textContent = voiceOn ? '🔊 Voice on' : '🔈 Voice off'; if (!voiceOn) hush(); }
$('bVoice').onclick = () => setVoice(!voiceOn); setVoice(voiceOn); if (!TM.voiced) $('bVoice').disabled = true;
function stopAll() { cancelAnimationFrame(raf); hush(); played.clear(); mode = 'idle'; LIVE = false; $('bPlay').classList.remove('on'); $('bPresent').classList.remove('on'); document.body.classList.remove('clean'); if (typeof updPrompter === 'function') updPrompter(); if (typeof updSw === 'function') updSw(); if (typeof updPV === 'function') updPV(); }
// Auto-play: the whole deck at the live pace (160 words a minute), voiced
$('bPlay').onclick = () => { const was = mode === 'play'; stopAll(); if (was) return; mode = 'play'; LIVE = true; $('bPlay').classList.add('on'); let tl = STEPS[FROM].start, lastP = performance.now(); let i = FROM;
  const loop = now => { AMB = now / 1000; tl += Math.min(.1, (now - lastP) / 1000) * stepK(stepAt(tl)); lastP = now; const t = tl;
    while (i < STEPS.length && t >= STEPS[i].speech) { if (t < STEPS[i].speech + STEPS[i].sdur) cue(i, t - STEPS[i].speech); i++; }
    render(Math.min(t, DUR)); if (mode === 'play' && t < DUR) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); };
// Present: each step plays, then holds until the next click
let pk = 0, pt = 0, running = false, last = 0;
const HOLD = STEPS.map((s, i) => i + 1 < STEPS.length ? Math.min(s.end, STEPS[i + 1].start - .04) : s.end);
const FROM = Math.max(0, STEPS.findIndex(s => s.id === +(new URLSearchParams(location.search).get('from') || STEPS[0].id)));
function presentTick(now) { AMB = now / 1000; const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (running) { pt += dt * stepK(pk); if (pt >= HOLD[pk]) { pt = HOLD[pk]; running = false; } }
  const sp = STEPS[pk]; if (pt >= sp.speech && pt < sp.speech + sp.sdur) cue(pk, pt - sp.speech);
  render(pt); updPrompter(); updSw(); updPV(); if (mode === 'present') raf = requestAnimationFrame(presentTick); }
function present(start = 0) { stopAll(); mode = 'present'; LIVE = true; $('bPresent').classList.add('on'); document.body.classList.add('clean'); pk = start; pt = STEPS[pk].start; running = true; last = performance.now(); liveT0 = last; pT0 = last; raf = requestAnimationFrame(presentTick); }
// one click = next step: an unfinished step snaps to its hold (all its visuals in place), then the next step begins; in Record, each click is logged
function next() { if (mode !== 'present') return; hush(); if (pt < HOLD[pk]) pt = HOLD[pk];
  if (pk < STEPS.length - 1) { pk++; played.delete(pk); running = true; pT0 = performance.now(); swArrive(pk); if (rec) recLog.push({ step: STEPS[pk].id, at: recAt() }); }
  else { running = false; if (rec) stopRec(); } }
// ← = retake: back to the start of this step (or the previous one if pressed right after a click); in Record, the later take wins
function prev() { if (mode !== 'present') return; hush(); if (pk > 0 && pt - STEPS[pk].start < .8) pk--; pt = STEPS[pk].start; played.delete(pk); running = true; pT0 = performance.now(); swBack(pk); if (rec) recLog.push({ step: STEPS[pk].id, at: recAt(), back: true }); }
$('bPresent').onclick = () => mode === 'present' ? stopAll() : present(FROM);
$('bCC').onclick = () => { ccOn = !ccOn; $('bCC').classList.toggle('on', ccOn); if (mode === 'idle') render(STEPS[FROM].start + .01); };
$('wrap').addEventListener('click', () => { if (mode === 'present') next(); });
addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); if (mode !== 'present') present(FROM); else next(); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); prev(); } if (e.key === 'Escape') { if (rec) stopRec(); stopAll(); } if (!FINAL) { if (e.key === 'n' || e.key === 'N') $('bCC').onclick(); if (e.key === 'v' || e.key === 'V') setVoice(!voiceOn); } });
// ---- teleprompter (as in Round 3): one narrow column; the line being read sits at a fixed spot and the text flows up through it
let promptOn = false, pS = 0, pT0 = 0, pLast = 0;
const esc = x => x.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const PW = 38, JOIN = /^(and|but|which|so|because|while|with|when|as|or|where|then)$/i;
function splitLines(txt) {          // fill each line to ~38 characters like ordinary text: no breaks at commas or full stops, so every line takes about the same time
  const out = []; let cur = '';
  for (const w of txt.split(/\s+/)) { const cand = cur ? cur + ' ' + w : w; if (cur && cand.length > PW) { out.push(cur); cur = w; } else cur = cand; }
  if (cur) out.push(cur);
  return out;
}
const PL = [], PF = [], PLs = [];
const PCH = [];   // letters (with the space after each line) in each step: the prompter gives every line time by its letters
STEPS.forEach((st, k) => { PF[k] = PL.length; PCH[k] = 0; splitLines(st.text).forEach(t => { PL.push({ t, k, c: t.length + 1 }); PCH[k] += t.length + 1; }); PLs[k] = PL.length - 1; });
const PLH = 36, pBox = $('prompter'); pBox.innerHTML = '<div class="meta"></div>' + Array.from({ length: 5 }, () => '<div class="pl"></div>').join('');
const pRows = [...pBox.querySelectorAll('.pl')], pMeta = pBox.querySelector('.meta'); const pCache = new Array(5).fill(-2);
function pTarget(now) { const st = STEPS[pk], k = stepK(pk), per = st.words * 60 / paceOf(pk) / PCH[pk];   // seconds per letter at this speaker's pace
  let e = (now - pT0) / 1000 - (st.speech - st.start) / k; let i = PF[pk];   // the text starts moving when the slide's opening animation hands over to speech
  while (i < PLs[pk]) { const d = PL[i].c * per; if (e <= d) return i + Math.max(0, e) / d; e -= d; i++; }
  return PLs[pk]; }
function updPrompter(force) {
  if (!promptOn || mode !== 'present' || FINAL) { pBox.style.display = 'none'; return; }   // the final deck has no prompter at all
  pBox.style.display = 'block'; const now = performance.now(), dt = Math.min(.1, (now - pLast) / 1000); pLast = now;
  const tg = pTarget(now); pS = force || Math.abs(tg - pS) > 2.5 ? tg : pS + Math.max(-dt * 3, Math.min(dt * 3, (tg - pS) * Math.min(1, dt * 6)));   // follows closely; a small gap (a step change) glides at most 3 lines a second, a big jump (a start mid-deck, a step back) snaps
  const base = Math.floor(pS), fr = pS - base;
  pRows.forEach((r, j) => { const idx = base + j - 2, L = PL[idx], d = Math.abs(j - 2 - fr);
    if (pCache[j] !== idx) { pCache[j] = idx; const first = L && (idx === 0 || STEPS[PL[idx - 1].k].spk !== STEPS[L.k].spk);
      r.innerHTML = L ? (first ? `<span class="who">${esc(TM.speakers[STEPS[L.k].spk].name.split(' ')[0])}</span>` : '') + esc(L.t) + (idx === PLs[L.k] ? '<span class="end">■</span>' : '') : ''; }
    r.style.transform = `translateY(${((j - 2 - fr) * PLH).toFixed(1)}px)`; r.style.opacity = Math.max(0, 1 - d * .62).toFixed(2); });
  pMeta.textContent = `${TM.speakers[STEPS[pk].spk].name.split(' ')[0]} · step ${STEPS[pk].id}/${STEPS.length} · ${paceOf(pk)} wpm (↑↓)`;
}
$('bPrompt').onclick = () => { promptOn = !promptOn; $('bPrompt').classList.toggle('on', promptOn); pT0 = performance.now(); updPrompter(true); };
// ↑/↓ in Present or Record: this step's pace, ±5 wpm (deck, prompter and voice together; remembered; ⚙ Speeds can undo it)
addEventListener('keydown', e => { if (mode !== 'present' || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault();
  STEPP[STEPS[pk].id] = Math.max(130, Math.min(200, paceOf(pk) + (e.key === 'ArrowUp' ? 5 : -5))); respeed(true); const a = clips[pk]; if (a && !a.paused) a.playbackRate = stepK(pk); });
// ---- Record (as in Round 3): Present mode + camera + microphone + click log. Downloads take_<time>.webm (video and voice) and takes_<time>.json
let rec = null, recChunks = [], recLog = [], recT0 = 0;
const recAt = () => +((performance.now() - recT0) / 1000).toFixed(3);
async function startRec() {
  let stream = null, withVideo = true;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true }, video: { width: 1280, height: 720, frameRate: 25 } }); }
  catch (e1) { withVideo = false; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e2) { alert('Microphone not available: ' + e2.message); return; } }
  const types = withVideo ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['audio/webm;codecs=opus', 'audio/webm'];
  const mimeType = types.find(t => MediaRecorder.isTypeSupported(t)) || '';
  rec = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 4000000, audioBitsPerSecond: 192000 } : {}); recChunks = []; rec.ondataavailable = e => recChunks.push(e.data);
  if (withVideo) { $('camview').srcObject = stream; $('camview').style.display = 'block'; }
  rec.onstop = () => { const stamp = new Date().toISOString().replace(/[:.]/g, '-'); const dl = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
    dl(new Blob(recChunks, { type: rec.mimeType }), `take_${stamp}.webm`); dl(new Blob([JSON.stringify({ video: withVideo, base: BASE, spd: SPD, pace: Object.fromEntries(STEPS.map((st, i) => [st.id, paceOf(i)])), steps: STEPS.map(s => ({ id: s.id, spk: s.spk, text: s.text })), log: recLog }, null, 1)], { type: 'application/json' }), `takes_${stamp}.json`);
    stream.getTracks().forEach(tr => tr.stop()); rec = null; $('rec').style.display = 'none'; $('bRec').classList.remove('on'); $('camview').style.display = 'none'; $('camview').srcObject = null; };
  setVoice(false); ccOn = false; $('bCC').classList.remove('on'); promptOn = true; $('bPrompt').classList.add('on');
  present(FROM); rec.start(1000); recT0 = performance.now(); recLog = [{ step: STEPS[FROM].id, at: 0 }]; $('rec').style.display = 'block'; $('bRec').classList.add('on'); updPrompter(true);
}
function stopRec() { if (rec && rec.state !== 'inactive') { recLog.push({ end: true, at: recAt() }); rec.stop(); } }
$('bRec').onclick = () => rec ? stopRec() : startRec();
// ---- stopwatch: live time since Present (or Record) started or since Reset, against the plan at the current point; Lap splits (e.g. at each handover).
//      ← (back or retake) rewinds it to the moment that step was first reached, and drops the laps taken after it.
//      T toggles it (remembered), L = lap, R = reset; or the buttons on it
let swOn = true; try { swOn = localStorage.getItem('joule_r4_sw') !== '0'; } catch (e) {}
const swEl = $('sw'), swFmt = x => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
swEl.innerHTML = '<div class="row"><span class="t"></span><span class="pl"></span><button class="lap" tabindex="-1" title="Lap (L)">Lap</button><button class="rst" tabindex="-1" title="Reset (R)">Reset</button></div><div class="laps"></div>';
const swT = swEl.querySelector('.t'), swP = swEl.querySelector('.pl'), swL = swEl.querySelector('.laps');
let swT0 = -1, swP0 = 0, lapT0 = 0, lapP0 = 0, laps = [], swSeen = -1, arr = {};   // arr: live seconds when each step was first reached in this timing
const swLive = () => (performance.now() - swT0) / 1000;
function swLapsShow() { swL.innerHTML = laps.slice(0, 5).map(l => `<div>Lap ${l.k} · ${l.who} · <b>${swFmt(l.live)}</b> · plan ${swFmt(Math.max(0, l.plan))} · ${Math.abs(l.d) < 1 ? 'on time' : swFmt(Math.abs(l.d)) + (l.d > 0 ? ' behind' : ' ahead')}</div>`).join(''); }
function swReset() { const n = performance.now(), p = planReal(pt); swT0 = lapT0 = n; swP0 = lapP0 = p; laps = []; arr = { [pk]: 0 }; swLapsShow(); updSw(); }
function swLap() { if (mode !== 'present') return; const n = performance.now(), p = planReal(pt), live = (n - lapT0) / 1000, plan = p - lapP0;
  laps.unshift({ k: laps.length + 1, who: TM.speakers[STEPS[pk].spk].name.split(' ')[0], live, plan, d: live - plan, at: (n - swT0) / 1000, p }); lapT0 = n; lapP0 = p; swLapsShow(); }
function swArrive(k) { if (swT0 >= 0 && arr[k] == null) arr[k] = swLive(); }   // called by next(): the first time a step is reached
function swBack(k) {                                                           // called by prev(): back to how the clock stood when step k was first reached
  if (swT0 < 0 || arr[k] == null) return; const L = arr[k]; swT0 = performance.now() - L * 1000;
  Object.keys(arr).forEach(j => { if (+j > k) delete arr[j]; }); laps = laps.filter(l => l.at <= L + .05);
  const last = laps[0]; lapT0 = swT0 + (last ? last.at : 0) * 1000; lapP0 = last ? last.p : swP0; swLapsShow(); }
function updSw() {
  if (!swOn || mode !== 'present' || (FINAL && !pvOn())) { swEl.style.display = 'none'; return; }
  if (swSeen !== liveT0) { swSeen = liveT0; swT0 = lapT0 = liveT0; swP0 = lapP0 = RS[FROM]; laps = []; arr = { [pk]: 0 }; swLapsShow(); }   // a new Present or Record run starts a new timing
  const live = swLive(), plan = Math.max(0, planReal(pt) - swP0), d = live - plan;
  swEl.style.display = 'block'; swEl.style.right = rec ? '104px' : '14px'; swEl.className = live >= 600 ? 'over' : live >= 540 ? 'warn' : '';
  swT.textContent = '⏱ ' + swFmt(live); swP.textContent = `plan ${swFmt(plan)} · ${Math.abs(d) < 1 ? 'on time' : swFmt(Math.abs(d)) + (d > 0 ? ' behind' : ' ahead')}`;
}
swEl.querySelector('.lap').onclick = e => { e.currentTarget.blur(); swLap(); }; swEl.querySelector('.rst').onclick = e => { e.currentTarget.blur(); swReset(); };
$('bSw').classList.toggle('on', swOn);
$('bSw').onclick = () => { swOn = !swOn; $('bSw').classList.toggle('on', swOn); try { localStorage.setItem('joule_r4_sw', swOn ? '1' : '0'); } catch (e) {} updSw(); };
addEventListener('keydown', e => { if (e.key === 't' || e.key === 'T') $('bSw').onclick(); if (mode === 'present' && swOn) { if (e.key === 'l' || e.key === 'L') swLap(); if (e.key === 'r' || e.key === 'R') swReset(); } });

// ---- Speeds panel: type each member's comfortable pace after a rehearsal; the deck's total at those paces updates as you type
const spdBox = $('spd'); spdBox.innerHTML = '<div class="hd">Speaking pace (words a minute)</div>' + SPK.map(k => `<label><span>${TM.speakers[k].name.split(' ')[0]}</span><input type="number" min="130" max="200" step="5" data-k="${k}"></label>`).join('') +
  '<div class="own"></div><div class="tot"></div><button type="button" id="spdReset">Speakers back to ' + BASE + '</button> <button type="button" id="stepReset">Undo ↑/↓ step changes</button>';
const spdIn = [...spdBox.querySelectorAll('input')];
function updSpd() { spdIn.forEach(inp => { if (document.activeElement !== inp) inp.value = SPD[inp.dataset.k]; });
  spdBox.querySelector('.own').textContent = 'Steps with their own pace: ' + STEPS.map((st, i) => (st.wpm || STEPP[st.id]) ? `${st.id} (${paceOf(i)}${STEPP[st.id] ? '*' : ''})` : '').filter(Boolean).join(' · ') + (Object.keys(STEPP).length ? '  (* = changed with ↑/↓)' : '');
  const tot = RS[RS.length - 1]; spdBox.querySelector('.tot').textContent = `Deck at these paces: ${Math.floor(tot / 60)}:${String(Math.round(tot % 60)).padStart(2, '0')} with every pause`; }
spdIn.forEach(inp => inp.addEventListener('input', () => { const v = +inp.value; if (v >= 130 && v <= 200) { SPD[inp.dataset.k] = v; respeed(true); } }));
$('spdReset').onclick = () => { SPK.forEach(k => { SPD[k] = BASE; }); respeed(true); };
$('stepReset').onclick = () => { Object.keys(STEPP).forEach(k => delete STEPP[k]); respeed(true); };
$('bSpd').onclick = () => { const on = spdBox.style.display !== 'block'; spdBox.style.display = on ? 'block' : 'none'; $('bSpd').classList.toggle('on', on); updSpd(); };
updSpd();
// ---- presenter window (P): the prompter, the stopwatch and what comes next, in a separate window. On Zoom, share only the deck window;
//      the presenter window stays on the laptop screen under the webcam and is never shared. Keys pressed in it drive the deck.
let PVW = null, pvInfo = null, pvLast = '';
const pvHome = { pr: pBox.parentNode, sw: swEl.parentNode };
const pvOn = () => !!(PVW && !PVW.closed);
const PV_KEYS = new Set([' ', 'ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown', 'PageDown', 'PageUp', 'Escape', 'l', 'L', 'r', 'R']);
const PV_CSS = `html,body{margin:0;background:#071a1a;color:#EAF3F0;font:500 15px "Segoe UI",Arial,sans-serif;overflow:hidden}
#top{display:flex;flex-direction:column;align-items:center;gap:12px}
#prompter{position:relative;width:640px;height:134px;box-sizing:border-box;overflow:hidden;display:none;background:#0B2424;border-radius:0 0 12px 12px;box-shadow:0 6px 24px rgba(0,0,0,.35);font:500 24px/36px "Segoe UI",Arial,sans-serif;color:#fff}
#prompter .pl{position:absolute;left:20px;right:20px;top:62px;height:36px;white-space:nowrap}
#prompter .who{font:700 12px "Segoe UI",Arial;color:#46C9BD;letter-spacing:1.5px;text-transform:uppercase;margin-right:8px;vertical-align:3px}
#prompter .meta{position:absolute;left:20px;right:20px;top:6px;font:600 11px "Segoe UI",Arial;color:#7FA39B;letter-spacing:1px;text-transform:uppercase}
#prompter::after{content:'';position:absolute;left:8px;top:74px;width:4px;height:14px;border-radius:2px;background:#46C9BD}
#prompter .end{color:#E05A3F;font-weight:700;margin-left:6px}
#sw{position:static!important;display:none;padding:6px 14px;border-radius:8px;background:#0E2B2B;color:#fff;font:700 22px "Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums}
#sw .row{display:flex;align-items:center;gap:10px} #sw .pl{font:500 14px "Segoe UI",Arial;color:#9FC0B8}
#sw button{font:600 12px "Segoe UI",Arial;padding:3px 9px;border-radius:5px;border:0;background:rgba(255,255,255,.16);color:#fff;cursor:pointer}
#sw .laps{font:500 13px "Segoe UI",Arial;color:#CFE3DD;margin-top:2px} #sw .laps b{color:#fff} #sw .laps:empty{display:none}
#sw.warn{background:#A9811A} #sw.over{background:#E05A3F} #sw.warn .pl,#sw.over .pl{color:#fff}
#info{margin:12px auto 0;width:640px;color:#B9D3CC;line-height:1.55} #info b{color:#fff}
#help{position:fixed;left:0;right:0;bottom:8px;text-align:center;font:12px "Segoe UI",Arial;color:#7FA39B}`;
function pvOpen() {
  if (pvOn()) { PVW.focus(); return; }
  PVW = window.open('', 'joule_presenter', 'width=760,height=470');
  if (!PVW) { alert('Allow pop-ups for this page to open the presenter window.'); return; }
  const d = PVW.document; d.open();
  d.write('<!doctype html><html><head><meta charset="utf-8"><title>Presenter (not shared) · Joule Initiative</title><style>' + PV_CSS + '</style></head><body><div id="top"></div><div id="info"></div>' +
    '<div id="help">→ / Space = next · ← = retake · ↑↓ = this step\'s pace · L = lap · R = reset · Esc = stop · keep this window out of the Zoom share</div></body></html>');
  d.close();
  const top = d.getElementById('top'); if (!FINAL) top.appendChild(d.adoptNode(pBox)); top.appendChild(d.adoptNode(swEl)); pvInfo = d.getElementById('info'); pvLast = '';
  PVW.addEventListener('keydown', e => { if (PV_KEYS.has(e.key)) { e.preventDefault(); window.dispatchEvent(new KeyboardEvent('keydown', { key: e.key })); } });
  PVW.addEventListener('pagehide', () => setTimeout(pvBack, 0));
  promptOn = !FINAL; swOn = true; $('bPV').classList.add('on'); pCache.fill(-2); updPrompter(true); updSw(); updPV(true);
}
function pvBack() {
  if (pBox.ownerDocument !== document) pvHome.pr.appendChild(document.adoptNode(pBox)); if (swEl.ownerDocument !== document) pvHome.sw.appendChild(document.adoptNode(swEl));
  PVW = null; pvInfo = null; $('bPV').classList.remove('on'); if (FINAL) promptOn = false; pCache.fill(-2); updPrompter(); updSw(); }
function updPV(force) {
  if (PVW && PVW.closed) { pvBack(); return; } if (!pvInfo) return;
  const st = STEPS[pk], nx = STEPS[pk + 1], held = mode === 'present' && !running, first = n => TM.speakers[n.spk].name.split(' ')[0];
  const s = mode !== 'present' ? `<b>Ready.</b> Press → or Space to start at step ${STEPS[FROM].id}.` :
    `<b>Now</b> · step ${st.id} of ${STEPS.length} · ${first(st)} · ${paceOf(pk)} wpm${held ? ' · <b>slide complete</b>' : ''}<br>` +
    (nx ? `<b>Next</b> · step ${nx.id} · ${first(nx)}${nx.spk !== st.spk ? ' (handover)' : ''}${FINAL ? '' : `: “${esc(nx.text.split(/\s+/).slice(0, 9).join(' '))}…”`}` : '<b>Last step</b>, then questions');
  if (force || s !== pvLast) { pvInfo.innerHTML = s; pvLast = s; } }
$('bPV').onclick = () => pvOpen();
addEventListener('keydown', e => { if (e.key === 'p' || e.key === 'P') pvOpen(); });
// the final deck (window.DECK_FINAL): no voices and no rehearsal tools; the prompter and stopwatch only ever appear in the presenter window
if (FINAL) { ['bPlay', 'bVoice', 'bCC', 'bRec', 'bSpd', 'bPrompt', 'bSw'].forEach(id => { $(id).style.display = 'none'; });
  $('help').textContent = 'Present: → / Space / click = next · ← = back · P = presenter window (keep it out of the Zoom share) · Esc = stop'; }
window.render = render; window.DURATION = DUR; window.HOLDS = HOLD; window.SPD = SPD; window.respeed = respeed; window.planReal = planReal;
render(RENDER ? 0 : STEPS[FROM].start); window.READY = true;
