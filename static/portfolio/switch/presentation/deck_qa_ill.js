/* Illustrations for the Q&A pages (4 Dec 2026): maps, charts and diagrams drawn from our own data, in the deck's style.
   Uses the deck's map (GEO), icons and colours. Every number is the one on the page (locked final run or named source).
   window.QA_ILL[id](svg) draws into a 640 × 340 SVG. */
(() => {
  let UID = 0;
  const E = (t, a, p) => el(t, a, p);
  const X = (p, x, y, s, size = 17, o = {}) => { const t = E('text', { x, y, 'font-size': size, 'font-family': o.head ? FONT.head : FONT.body, 'font-weight': o.w || (o.head ? 700 : 500),
      fill: o.f || '#2b4747', 'text-anchor': o.a || 'start', 'letter-spacing': o.ls || null }, p); t.textContent = s;
    if (o.halo) { t.setAttribute('paint-order', 'stroke'); t.setAttribute('stroke', o.halo === true ? 'rgba(247,251,249,.92)' : o.halo); t.setAttribute('stroke-width', 5); t.setAttribute('stroke-linejoin', 'round'); } return t; };
  const cap = (p, s, x = 18, y = 26) => X(p, x, y, s.toUpperCase(), 13, { head: true, f: C.teal, ls: 1.6 });
  const ICN = (p, k, x, y, s = 1, col) => { const g = E('g', { transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${s})` }, p); ICON[k](g, col); return g; };
  // horizontal bars; rows {l, v | lo+hi, t, c}; o {x, y, w, lw, bh, gap, min, max, ref:{v,l,c}, fs}
  function bars(p, rows, o) {
    const fs = o.fs || 16, bh = o.bh || 30, gap = o.gap || 14, min = o.min || 0, x0 = o.x + o.lw, bw = o.w - o.lw - (o.tw || 120), sc = v => bw * (v - min) / (o.max - min);
    rows.forEach((r, i) => { const y = o.y + i * (bh + gap), a = r.lo !== undefined ? r.lo : min, b = r.lo !== undefined ? r.hi : r.v;
      const lines = String(r.l).split('\n'); lines.forEach((s, j) => X(p, x0 - 12, y + bh * .66 + (j - (lines.length - 1) / 2) * (fs + 1), s, fs, { a: 'end' }));
      E('rect', { x: x0 + sc(a), y, width: Math.max(4, sc(b) - sc(a)), height: bh, rx: 5, fill: r.c || C.teal, opacity: r.op || 1 }, p);
      X(p, x0 + sc(b) + 10, y + bh * .68, r.t, fs + 1, { w: 700, f: C.ink, halo: true }); });
    if (o.ref) { const xr = x0 + sc(o.ref.v), yb = o.y + rows.length * (bh + gap) - gap + 8;
      E('line', { x1: xr, x2: xr, y1: o.y - 12, y2: yb, stroke: o.ref.c || C.coral, 'stroke-width': 3, 'stroke-dasharray': '6 4' }, p);
      X(p, xr, o.y - 18, o.ref.l, 14, { a: o.ref.a || 'middle', w: 700, f: o.ref.c || C.coral }); }
  }
  // bars around zero (negative to the left); rows {l, v | lo+hi, t, c}
  function dbars(p, rows, o) {
    const fs = o.fs || 16, bh = o.bh || 30, gap = o.gap || 16, x0 = o.x + o.lw, bw = o.w - o.lw - 20, sc = v => x0 + bw * (v - o.min) / (o.max - o.min);
    rows.forEach((r, i) => { const y = o.y + i * (bh + gap), a = r.lo !== undefined ? r.lo : Math.min(0, r.v), b = r.lo !== undefined ? r.hi : Math.max(0, r.v);
      X(p, x0 - 12, y + bh * .66, r.l, fs, { a: 'end' }); E('rect', { x: sc(a), y, width: Math.max(4, sc(b) - sc(a)), height: bh, rx: 5, fill: r.c || C.teal }, p);
      const neg = r.lo === undefined && r.v < 0; X(p, neg ? sc(a) - 8 : sc(b) + 8, y + bh * .68, r.t, fs + 1, { w: 700, f: C.ink, a: neg ? 'end' : 'start', halo: true }); });
    const yb = o.y + rows.length * (bh + gap) - gap + 8; E('line', { x1: sc(0), x2: sc(0), y1: o.y - 10, y2: yb, stroke: C.ink, 'stroke-width': 2 }, p);
    if (o.zl) X(p, sc(0), o.y - 16, o.zl, 13, { a: 'middle', w: 700, f: C.ink });
  }
  // one stacked bar; parts {l, v, c}; legend underneath
  function stack(p, parts, o) {
    const tot = o.total || parts.reduce((s, q) => s + q.v, 0); let x = o.x;
    parts.forEach(q => { const w = o.w * q.v / tot; E('rect', { x, y: o.y, width: Math.max(2, w - 2), height: o.h, fill: q.c, rx: 3 }, p);
      if (w > (o.inside || 70)) X(p, x + w / 2, o.y + o.h / 2 + 7, q.in || q.l, 18, { a: 'middle', w: 700, f: '#fff' }); x += w; });
    if (o.legend !== false) parts.forEach((q, i) => { const col = i % (o.cols || 1), row = Math.floor(i / (o.cols || 1)), lx = o.x + col * (o.w / (o.cols || 1)), ly = o.y + o.h + 32 + row * 27;
      E('rect', { x: lx, y: ly - 13, width: 15, height: 15, rx: 3, fill: q.c }, p); X(p, lx + 23, ly, q.l, 16); });
  }
  function donut(p, parts, cx, cy, r, mid, sub) {
    const tot = parts.reduce((s, q) => s + q.v, 0); let a0 = -Math.PI / 2;
    parts.forEach(q => { const a1 = a0 + 2 * Math.PI * q.v / tot, big = a1 - a0 > Math.PI ? 1 : 0, ri = r * .58;
      const P_ = (a, rr) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a)].map(v => v.toFixed(1)).join(',');
      E('path', { d: `M${P_(a0, r)} A${r},${r} 0 ${big} 1 ${P_(a1, r)} L${P_(a1, ri)} A${ri},${ri} 0 ${big} 0 ${P_(a0, ri)}Z`, fill: q.c, stroke: '#F7FBF9', 'stroke-width': 2 }, p); a0 = a1; });
    if (mid) X(p, cx, cy + 6, mid, 24, { a: 'middle', head: true, f: C.ink }); if (sub) X(p, cx, cy + 28, sub, 13, { a: 'middle' });
  }
  function legend(p, parts, x, y, dy = 30, fs = 16) { parts.forEach((q, i) => { E('rect', { x, y: y + i * dy - 13, width: 15, height: 15, rx: 3, fill: q.c }, p); X(p, x + 23, y + i * dy, q.l, fs); }); }
  // the deck's map: land raster, Tunisia, optional governorate fill, lines, icons and labels, all in GEO coordinates
  const TUN = [1330, 1760, 2200, 3460];
  function map(p, o) {
    const [x0, y0, x1, y1] = o.box || TUN, k = Math.min(o.w / (x1 - x0), o.h / (y1 - y0)), ox = o.x + (o.w - (x1 - x0) * k) / 2 - x0 * k, oy = o.y + (o.h - (y1 - y0) * k) / 2 - y0 * k;
    const id = 'qaclip' + (++UID); const cp = E('clipPath', { id }, p); E('rect', { x: o.x, y: o.y, width: o.w, height: o.h, rx: 10 }, cp);
    const root = E('g', { 'clip-path': `url(#${id})` }, p); E('rect', { x: o.x, y: o.y, width: o.w, height: o.h, fill: '#CFE2E5' }, root);
    const g = E('g', { transform: `translate(${ox.toFixed(2)},${oy.toFixed(2)}) scale(${k.toFixed(5)})` }, root);
    E('image', { href: 'assets/land_z8.png', x: 0, y: 0, width: G.W, height: G.H, preserveAspectRatio: 'none' }, g);
    E('path', { d: G.country, fill: o.govFill ? 'none' : '#EEF3F1', stroke: 'none' }, g);
    if (o.govFill) G.govs.forEach(gv => E('path', { d: gv.d, fill: o.govFill(gv) || '#EEF3F1', stroke: '#fff', 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke' }, g));
    if (o.grid) G.lines.forEach(l => E('path', { d: l.d, fill: 'none', stroke: '#9AA9A5', 'stroke-width': 1, opacity: .7, 'vector-effect': 'non-scaling-stroke' }, g));
    E('path', { d: G.country, fill: 'none', stroke: C.band, 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke' }, g);
    const mp = q => [ox + q[0] * k, oy + q[1] * k];
    (o.lines || []).forEach(l => { const pts = l.pts.map(mp), off = l.off || 0;
      const d = 'M' + pts.map(q => [q[0] + off, q[1] + (l.offy || 0)].map(v => v.toFixed(1)).join(',')).join('L');
      E('path', { d, fill: 'none', stroke: l.c || C.band, 'stroke-width': l.w || 4, 'stroke-dasharray': l.dash || null, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, root); });
    (o.icons || []).forEach(i => { const q = mp(i.pt); ICN(root, i.k, q[0], q[1], i.s || .8, i.c); });
    (o.labels || []).forEach(l => { const q = mp(l.pt); X(root, q[0] + (l.dx || 0), q[1] + (l.dy || 0), l.t, l.fs || 14, { a: l.a || 'start', w: 700, f: l.c || C.ink, halo: true }); });
    E('rect', { x: o.x, y: o.y, width: o.w, height: o.h, rx: 10, fill: 'none', stroke: '#C3D6D0', 'stroke-width': 1.5 }, p);
    return mp;
  }
  // a small house: walls, roof, solar panel, the heat pump's indoor and outdoor units
  function house(p, x, y, s, o = {}) {
    const g = E('g', { transform: `translate(${x},${y}) scale(${s})` }, p);
    E('rect', { x: 0, y: 70, width: 220, height: 130, fill: '#F3E9D8', stroke: '#8C7A5B', 'stroke-width': 3 }, g);
    E('path', { d: 'M-14,74 L110,0 L234,74Z', fill: '#B6654A', stroke: '#7E412F', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
    if (o.panel !== false) { E('path', { d: 'M126,22 L196,62 L180,70 L110,30Z', fill: C.cobalt, stroke: '#fff', 'stroke-width': 2 }, g);
      for (let i = 1; i < 3; i++) E('path', { d: `M${126 - i * 5.3},${22 + i * 2.7} L${196 - i * 5.3},${62 + i * 2.7}`, stroke: '#9DB8E8', 'stroke-width': 1.2 }, g); }
    E('rect', { x: 26, y: 120, width: 44, height: 80, fill: '#7E5B3F' }, g); E('rect', { x: 140, y: 120, width: 52, height: 42, fill: '#CFE7F2', stroke: '#8C7A5B', 'stroke-width': 2.5 }, g);
    E('rect', { x: 92, y: 88, width: 74, height: 22, rx: 5, fill: '#fff', stroke: '#9AA9A5', 'stroke-width': 2 }, g);
    E('rect', { x: 232, y: 150, width: 46, height: 40, rx: 4, fill: '#fff', stroke: '#9AA9A5', 'stroke-width': 2 }, g); E('circle', { cx: 252, cy: 170, r: 13, fill: 'none', stroke: '#9AA9A5', 'stroke-width': 2 }, g);
    E('path', { d: 'M166,99 L240,99 L240,150', fill: 'none', stroke: '#9AA9A5', 'stroke-width': 2 }, g);
    if (o.cool) [0, 1, 2].forEach(i => E('path', { d: `M${104 + i * 22},116 q8,9 0,18 q-8,9 0,18`, fill: 'none', stroke: C.cobalt, 'stroke-width': 3, 'stroke-linecap': 'round' }, g));
    if (o.warm) [0, 1, 2].forEach(i => E('path', { d: `M${104 + i * 22},116 q8,9 0,18 q-8,9 0,18`, fill: 'none', stroke: C.copper, 'stroke-width': 3, 'stroke-linecap': 'round' }, g));
    if (o.alarm) { E('circle', { cx: 120, cy: 182, r: 9, fill: '#fff', stroke: C.coral, 'stroke-width': 3 }, g); E('circle', { cx: 120, cy: 182, r: 3, fill: C.coral }, g); }
    return g;
  }
  // boxes and arrows; box {x,y,w,h,t:[lines],c,fill,fs}
  function box(p, b) { E('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 10, fill: b.fill || '#fff', stroke: b.c || C.teal, 'stroke-width': b.sw || 2.5, 'stroke-dasharray': b.dash || null }, p);
    const fs = b.fs || 16, n = b.t.length; b.t.forEach((s, i) => X(p, b.x + b.w / 2, b.y + b.h / 2 + (i - (n - 1) / 2) * (fs + 4) + fs * .35, s, fs, { a: 'middle', w: i === 0 ? 700 : 500, f: i === 0 ? (b.tc || C.ink) : '#2b4747' })); }
  function arrow(p, a, b, c = C.band, label, lo = {}) {
    const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), hx = b[0] - 12 * Math.cos(ang), hy = b[1] - 12 * Math.sin(ang);
    E('path', { d: `M${a[0]},${a[1]} L${hx},${hy}`, stroke: c, 'stroke-width': 3, fill: 'none', 'stroke-dasharray': lo.dash || null }, p);
    E('path', { d: `M${b[0]},${b[1]} L${hx - 7 * Math.sin(ang)},${hy + 7 * Math.cos(ang)} L${hx + 7 * Math.sin(ang)},${hy - 7 * Math.cos(ang)}Z`, fill: c }, p);
    if (label) X(p, (a[0] + b[0]) / 2 + (lo.dx || 0), (a[1] + b[1]) / 2 + (lo.dy || -8), label, lo.fs || 14, { a: 'middle', w: 600, f: c, halo: true }); }
  // battery blocks: width ~ MW, height ~ hours
  function batteries(p, list, x, y) { let cx = x; list.forEach(b => { const w = b.mw * .55, h = b.h * 46; E('rect', { x: cx, y: y + 150 - h, width: w, height: h, rx: 8, fill: b.c, opacity: .9 }, p);
      E('rect', { x: cx + w / 2 - 14, y: y + 142 - h, width: 28, height: 10, rx: 3, fill: b.c }, p);
      X(p, cx + w / 2, y + 150 - h / 2 + 7, `${b.mw} MW × ${b.h} h`, 17, { a: 'middle', w: 700, f: '#fff' });
      X(p, cx + w / 2, y + 176, b.l, 16, { a: 'middle', w: 700, f: C.ink }); X(p, cx + w / 2, y + 197, `${b.mw * b.h} MWh`, 15, { a: 'middle' }); cx += w + 50; }); }
  // the four seasons × two hours: who sends power to whom
  function seasons(p0, x0, y0, hi, sc0 = 1) {
    const p = E('g', { transform: `translate(${x0},${y0}) scale(${sc0})` }, p0), x = 0, y = 0;
    const cols = ['Winter', 'Spring', 'Summer', 'Autumn'], rows = ['Midday', 'Evening'], cw = 112, ch = 86;
    const cell = { 'Summer|Midday': ['Italy → Tunisia', 'up to 300 MW', C.elmed, 'it'], 'Spring|Evening': ['Tunisia → Italy', '× 0.65', C.elmed, 'it'], 'Autumn|Evening': ['Tunisia → Italy', '× 0.65', C.elmed, 'it'],
      'Winter|Evening': ['Algeria → Tunisia', 'spare power', C.gas, 'dz'], 'Spring|Midday': ['Tunisia → Algeria', 'frees gas', C.gas, 'dz'], 'Autumn|Midday': ['Tunisia → Algeria', 'frees gas', C.gas, 'dz'] };
    cols.forEach((c, i) => X(p, x + 86 + i * cw + cw / 2, y, c, 15, { a: 'middle', w: 700, f: C.ink }));
    rows.forEach((r, j) => { X(p, x + 78, y + 22 + j * ch + ch / 2 + 5, r, 15, { a: 'end', w: 700, f: C.ink });
      cols.forEach((c, i) => { const v = cell[c + '|' + r], cx = x + 86 + i * cw, cy = y + 16 + j * ch, dim = hi && v && v[3] !== hi;
        E('rect', { x: cx + 3, y: cy + 3, width: cw - 6, height: ch - 6, rx: 8, fill: v ? v[2] : '#E7EFEC', opacity: v ? (dim ? .25 : .92) : 1 }, p);
        if (v) { X(p, cx + cw / 2, cy + ch / 2 - 2, v[0], 13.5, { a: 'middle', w: 700, f: '#fff' }); X(p, cx + cw / 2, cy + ch / 2 + 18, v[1], 13, { a: 'middle', f: '#fff' }); }
        else X(p, cx + cw / 2, cy + ch / 2 + 5, '—', 16, { a: 'middle', f: '#9AA9A5' }); }); });
  }
  function timeline(p, x, y, w, y0, y1, marks) {
    const sc = v => x + w * (v - y0) / (y1 - y0); E('line', { x1: x, x2: x + w, y1: y, y2: y, stroke: C.band, 'stroke-width': 3 }, p);
    for (let v = y0; v <= y1; v++) { E('line', { x1: sc(v), x2: sc(v), y1: y - 5, y2: y + 5, stroke: C.band, 'stroke-width': 2 }, p); if ((v - y0) % (marks.step || 1) === 0) X(p, sc(v), y + 24, String(v), 13, { a: 'middle' }); }
    marks.list.forEach((m, i) => { const xx = sc(m.v), up = m.up !== undefined ? m.up : i % 2 === 0, yy = up ? y - 34 - (m.lift || 0) : y + 56 + (m.lift || 0);
      E('circle', { cx: xx, cy: y, r: 8, fill: m.c || C.teal, stroke: '#fff', 'stroke-width': 2.5 }, p); E('line', { x1: xx, x2: xx, y1: y + (up ? -8 : 8), y2: yy + (up ? 8 : -20), stroke: m.c || C.teal, 'stroke-width': 2 }, p);
      String(m.t).split('\n').forEach((s, j) => X(p, xx, yy + j * 18 - (up ? (String(m.t).split('\n').length - 1) * 18 : 0), s, 15, { a: m.a || 'middle', w: j ? 500 : 700, f: j ? '#2b4747' : (m.c || C.ink), halo: true })); });
  }
  const SOUTH = [1560, 2420, 2010, 2900], NORTH = [1420, 1860, 2060, 2200];
  const pct = (gv, lo, hi, c0, c1) => { const t = Math.max(0, Math.min(1, (gv.wood - lo) / (hi - lo))); const h2 = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
    const a = h2(c0), b = h2(c1); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; };
  const woodFill = gv => pct(gv, 0, 70, '#F4EEE4', '#B8642F');

  window.QA_ILL = {
    // ---------------- the fifteen lines ----------------
    L1(s) { cap(s, 'Where'); map(s, { x: 14, y: 40, w: 200, h: 290, box: [1700, 1860, 2060, 2110], grid: true,
        icons: [{ k: 'turbine', pt: P.SidiDaoud }, { k: 'turbine', pt: ll(9.91581, 37.11914) }, { k: 'turbine', pt: ll(10.06078, 37.19444) }],
        labels: [{ t: 'Sidi Daoud', pt: P.SidiDaoud, dx: -6, dy: 36, a: 'end' }, { t: 'Kchabta', pt: ll(9.91581, 37.11914), dx: -4, dy: 34, a: 'middle' }, { t: 'Metline', pt: ll(10.06078, 37.19444), dx: 8, dy: -26, a: 'middle' }] });
      cap(s, 'Metline–Kchabta: 143 turbines', 236); const g = E('g', {}, s);
      for (let i = 0; i < 143; i++) { const c = i % 13, r = Math.floor(i / 13); ICN(g, 'turbine', 252 + c * 29, 70 + r * 23, .42, i < 17 ? C.coral : C.teal); }
      X(s, 236, 330, '17 down since 2015 (coral) · fleet ≈12% capacity factor', 15, { w: 600 }); },
    L2(s) { cap(s, 'Efficiency label: the standard moves up');
      const lx = 40, ly = 50, CL = [['EU level (the new minimum)', '#1E8E3E'], ['', '#7CB342'], ['', '#F2C230'], ['', '#F08A24'], ["today's minimum", '#D84315']];
      CL.forEach(([lab, col], i) => { E('rect', { x: lx, y: ly + i * 44, width: 110 + i * 34, height: 34, rx: 5, fill: col }, s); if (lab) X(s, lx + 110 + i * 34 + 14, ly + i * 44 + 23, lab, 16, { w: 700 }); });
      arrow(s, [lx - 16, ly + 4 * 44 + 17], [lx - 16, ly + 17], C.ink); house(s, 420, 60, .62, { cool: true, panel: false });
      X(s, 40, 300, 'Same cooling, less electricity', 20, { head: true, f: C.band }); X(s, 40, 326, '≈US$50 back per efficient unit · checked at import', 16); },
    L3(s) { cap(s, 'Nine cement plants');
      const nx = [['Bizerte', ll(9.83, 37.235)], ['Djebel Jelloud', ll(10.21, 36.77)], ['Djebel Ressas', ll(10.33, 36.61)], ['Enfidha', ll(10.38, 36.13)], ['Tajerouine', ll(8.55, 35.89)], ['Kairouan', ll(9.75, 35.80)], ['Kasserine', ll(8.43, 34.89)], ['Gabès', P.Gabes]];
      map(s, { x: 14, y: 40, w: 230, h: 290, box: [1330, 1800, 2160, 2720], icons: [...nx.map(n => ({ k: 'cementNext', pt: n[1], s: .65 })), { k: 'cement', pt: P.JbelOust, s: .75 }],
        labels: [{ t: 'Jbel Oust: built', pt: P.JbelOust, dx: 14, dy: 22, c: C.teal }] });
      cap(s, 'Waste-heat power (MW)', 262); bars(s, [{ l: 'Potential', v: 70, t: '≈70' }, { l: 'Central case', v: 45, t: '≈45' }, { l: 'Jbel Oust', v: 8, t: '8', c: C.band }], { x: 262, y: 64, w: 370, lw: 110, max: 80, tw: 50, bh: 34, gap: 22 });
      X(s, 262, 250, 'Jbel Oust\'s unit cut the plant\'s', 15); X(s, 262, 270, 'electricity use by 30%.', 15); X(s, 262, 300, 'Hollow diamonds: the 8 candidates.', 15, { f: '#4D6764' }); },
    L4(s) { cap(s, 'The two links');
      map(s, { x: 14, y: 40, w: 300, h: 290, box: SOUTH, grid: true, lines: [{ pts: [P.Skhira, P.Gabes], c: C.band, w: 6 }, { pts: [P.Kebili, P.TebagaIPP], c: C.coral, w: 6, dash: '9 6' }],
        icons: [{ k: 'hollow', pt: P.TebagaWind, s: .7 }, { k: 'state', pt: P.Skhira, s: .55 }, { k: 'state', pt: P.Gabes, s: .55 }],
        labels: [{ t: 'Skhira–Gabès', pt: P.Skhira, dx: -14, dy: -12, a: 'end' }, { t: 'Kebili outlet 225 kV', pt: P.Kebili, dx: -4, dy: 34 }, { t: 'Tebaga wind', pt: P.TebagaWind, dx: 10, dy: -14, c: '#4D6764' }] });
      cap(s, 'Order', 334); timeline(s, 344, 190, 280, 2028, 2034, { step: 2, list: [{ v: 2029, t: 'Tebaga award\n(gate G3)', c: C.coral, up: true }, { v: 2032, t: 'Skhira–Gabès', c: C.band, up: false }, { v: 2033, t: 'Kebili\noutlet', c: C.coral, up: true, lift: 0 }] }); },
    L5(s) { cap(s, '1.1 GW of state wind');
      map(s, { x: 14, y: 40, w: 250, h: 290, box: SOUTH, icons: [{ k: 'turbine', pt: P.TebagaWind, c: C.band }, { k: 'turbine', pt: P.KEJWind, c: C.band }],
        labels: [{ t: 'Tebaga 600 MW', pt: P.TebagaWind, dx: 0, dy: 34, a: 'middle' }, { t: 'Ksar El Jeri 500 MW', pt: P.KEJWind, dx: 0, dy: 34, a: 'middle' }] });
      cap(s, 'Delay to financial close (months)', 282);
      bars(s, [{ l: 'Slip, no plan', v: 22, t: '≈22 (0–48)', c: C.coral }, { l: 'Given back\nby L5', v: 8, t: '8 (0–18)' }, { l: 'Construction', lo: 0, hi: 19, t: '17–19', c: '#9AA9A5' }], { x: 282, y: 66, w: 350, lw: 110, max: 30, tw: 100, bh: 34, gap: 26 });
      X(s, 282, 300, '+10 points chance each farm is built', 16, { w: 700, f: C.band }); },
    L6(s) { cap(s, 'Two STEG plants');
      map(s, { x: 14, y: 40, w: 230, h: 290, box: [1500, 2250, 2050, 2900], icons: [{ k: 'sun', pt: P.Mezzouna }, { k: 'sun', pt: P.Labba }],
        labels: [{ t: 'Mezzouna 300 MWp', pt: P.Mezzouna, dy: -26, a: 'middle' }, { t: 'Labba 400 MWp', pt: P.Labba, dy: 38, dx: -20, a: 'middle' }] });
      cap(s, 'Cost per MWh (US$)', 262);
      bars(s, [{ l: 'Private bids', lo: 33, hi: 41, t: '33–41', c: '#9AA9A5' }, { l: 'STEG at 6%', v: 38, t: '≈38' }, { l: 'Concessional', v: 29, t: '≈29' }], { x: 262, y: 70, w: 370, lw: 120, max: 50, tw: 70, bh: 34, gap: 26 });
      X(s, 262, 270, 'No 25-year payment obligation;', 15); X(s, 262, 290, 'the gas saving stays with STEG.', 15); },
    L7(s) { cap(s, 'Beside Ksar El Jeri');
      map(s, { x: 14, y: 40, w: 230, h: 290, box: SOUTH, icons: [{ k: 'turbine', pt: P.Ridge, c: C.teal }, { k: 'hollow', pt: P.KEJWind, s: .6 }], labels: [{ t: '60 MW public wind', pt: P.Ridge, dy: 40, a: 'middle' }] });
      cap(s, 'What Tunisia returns to Italy (GWh/yr)', 262);
      stack(s, [{ l: 'L7 wind, evenings: 15.8', in: '15.8', v: 15.8, c: C.teal }, { l: 'Stored plan solar: 50.5', in: '50.5', v: 50.5, c: C.solar }], { x: 262, y: 60, w: 360, h: 48, inside: 40 });
      X(s, 262, 220, 'Evening output (20–22 h):', 16, { w: 700, f: C.ink }); X(s, 262, 244, '25–40% of capacity, when solar is gone', 16); },
    L8(s) { cap(s, 'Grombalia 2'); map(s, { x: 14, y: 40, w: 200, h: 290, box: NORTH, grid: true, icons: [{ k: 'bolt', pt: P.Grombalia, s: 1.1 }], labels: [{ t: 'Grombalia 2', pt: P.Grombalia, dy: 38, a: 'middle' }] });
      cap(s, 'Batteries: power × hours', 236); batteries(s, [{ l: "STEG's battery", mw: 300, h: 2, c: '#7E8F8A' }, { l: 'Ours (L8)', mw: 250, h: 3, c: C.teal }], 250, 70); },
    L9(s) { cap(s, 'Fields and pipelines');
      const EB = ll(9.34, 31.677), AD = ll(9.993, 31.395), NW = ll(9.919, 31.051);
      map(s, { x: 14, y: 40, w: 260, h: 290, box: [1560, 2560, 2040, 3200], lines: [{ pts: [EB, P.Gabes], c: C.gas, w: 4, dash: '8 5' }, { pts: [NW, P.Gabes], c: C.gas, w: 4, dash: '8 5' }],
        icons: [{ k: 'oil', pt: EB }, { k: 'oil', pt: AD }, { k: 'oil', pt: NW }, { k: 'sun', pt: [NW[0] + 40, NW[1] + 10], s: .55 }, { k: 'sun', pt: [EB[0] + 40, EB[1] + 10], s: .55 }, { k: 'sun', pt: [AD[0] + 40, AD[1] + 10], s: .55 }],
        labels: [{ t: 'El Borma', pt: EB, dy: -24, a: 'middle' }, { t: 'Adam', pt: AD, dx: 24, dy: -10 }, { t: 'Nawara', pt: NW, dy: 36, a: 'middle' }, { t: 'Gabès', pt: P.Gabes, dx: 10, dy: -6 }] });
      cap(s, 'Nawara–Gabès gas line (Mm³/day)', 292); bars(s, [{ l: 'Capacity', v: 10, t: '10', c: C.gas }, { l: 'Produced', v: 2.7, t: '≈2.7', c: '#9AA9A5' }], { x: 292, y: 70, w: 340, lw: 90, max: 12, tw: 60, bh: 34, gap: 22 });
      X(s, 292, 230, 'Spare room for the gas we free:', 16); X(s, 292, 256, '≈19 ktoe a year, to STEG', 18, { w: 700, f: C.band }); },
    L10(s) { cap(s, 'Jendouba–Chefia, doubled');
      map(s, { x: 14, y: 40, w: 260, h: 290, box: [1360, 1900, 1720, 2160], grid: true, lines: [{ pts: [P.Jendouba, P.Chefia], c: C.band, w: 4, offy: -5 }, { pts: [P.Jendouba, P.Chefia], c: C.teal, w: 4, offy: 5, dash: '8 5' }],
        icons: [{ k: 'state', pt: P.Jendouba, s: .6 }, { k: 'state', pt: P.Chefia, s: .6 }], labels: [{ t: 'Jendouba', pt: P.Jendouba, dy: 34, a: 'middle' }, { t: 'Chefia (Algeria)', pt: P.Chefia, dy: -18, a: 'middle' }] });
      cap(s, 'Emergency help from Algeria (MW)', 292); bars(s, [{ l: 'Today', v: 800, t: '≈800', c: '#9AA9A5' }, { l: 'With L10', v: 1500, t: '≈1,500' }], { x: 292, y: 70, w: 340, lw: 90, max: 1700, tw: 80, bh: 34, gap: 22 });
      X(s, 292, 230, 'Sonelgaz sent ≈1,000 MW', 16); X(s, 292, 252, 'in September 2024', 16); },
    L11(s) { cap(s, 'Wood heating');
      map(s, { x: 14, y: 40, w: 200, h: 290, govFill: woodFill, icons: [{ k: 'pin', pt: P.Tataouine, s: .6 }, { k: 'pin', pt: P.Mezzouna, s: .6 }],
        labels: [{ t: 'Tataouine 69%', pt: P.Tataouine, dx: 14, dy: 4 }, { t: 'Mezzouna', pt: P.Mezzouna, dx: 14, dy: 4 }] });
      cap(s, 'One package, US$2,300', 232);
      stack(s, [{ l: 'Heat pump ≈500', in: '500', v: 500, c: C.cobalt }, { l: '1 kWp panel 1,200–1,500', in: '≈1,350', v: 1350, c: C.solar }, { l: 'Insulation, CO alarm, fitting', in: '≈450', v: 450, c: C.copper }], { x: 232, y: 46, w: 396, h: 42, inside: 44 });
      cap(s, 'Who pays', 232, 214); stack(s, [{ l: 'Public 70%', in: '70% public', v: 70, c: C.teal }, { l: 'Household 30%: 3% loan on the STEG bill', in: '30%', v: 30, c: C.band }], { x: 232, y: 226, w: 396, h: 40, legend: false });
      X(s, 232, 292, 'Household: 3% loan, 10 years,', 15); X(s, 232, 312, 'repaid on the STEG bill (≈15 TND/month net)', 15); },
    L12(s) { cap(s, '+250 MW of rooftop ≈ 170,000–250,000 small systems');
      for (let i = 0; i < 25; i++) { const c = i % 9, r = Math.floor(i / 9), g = house(s, 24 + c * 68, 52 + r * 84, .21, { panel: true });
        if (i >= 17) g.setAttribute('opacity', '.35'); }
      X(s, 20, 318, 'Each house = 10,000 systems · solid: 170,000 · faded: up to 250,000', 15, { w: 600 }); },
    L13(s) { cap(s, 'Interior villages');
      const tgt = new Set(['Kairouan', 'Sidi bouzid', 'Kasserine']);
      map(s, { x: 14, y: 40, w: 220, h: 290, box: [1330, 1800, 2160, 2720], govFill: gv => tgt.has(gv.name) ? '#9CC7E4' : '#EEF3F1',
        icons: [{ k: 'drop', pt: P.Kairouan, s: .7 }, { k: 'drop', pt: P.SidiBouzid, s: .7 }, { k: 'drop', pt: P.Kasserine, s: .7 }] });
      cap(s, '≈300 villages · ≈320,000 people', 254);
      for (let i = 0; i < 30; i++) ICN(s, 'drop', 274 + (i % 10) * 35, 76 + Math.floor(i / 10) * 46, .7);
      X(s, 254, 232, 'Each drop = 10 villages', 15, { f: '#4D6764' }); X(s, 254, 268, 'Metered pumping limit per borehole', 16, { w: 700, f: C.band }); X(s, 254, 292, 'Builds on ≈100 solar water stations', 15); },
    L14(s) { cap(s, 'Who does what');
      box(s, { x: 20, y: 46, w: 286, h: 104, t: ['Algeria', 'builds and finances the', '1,400 MW plant'], c: '#7E8F8A' });
      box(s, { x: 334, y: 46, w: 286, h: 104, t: ['Tunisia (L14, US$32 m)', 'site · studies · permits', 'contracts · grid connection'], c: C.teal });
      box(s, { x: 120, y: 214, w: 400, h: 92, t: ['Gate G5: no financing by end-2029?', 'STEG converts 8 gas turbines', 'into 4 combined cycles'], c: C.coral, dash: '7 5' });
      arrow(s, [320, 152], [320, 210], C.coral, 'fallback', { dx: 44, dy: 4 }); X(s, 320, 178, '', 1); },
    L15(s) { cap(s, 'US$70 m, about 4% of the budget');
      donut(s, [{ v: 40, c: C.band }, { v: 10, c: C.teal }, { v: 20, c: C.gold }], 140, 190, 118, 'US$70 m');
      legend(s, [{ l: 'Delivery and independent checks ≈40', c: C.band }, { l: 'Panels and grievance desks ≈10', c: C.teal }, { l: 'Community fund ≈20', c: C.gold }], 290, 150, 38, 17); },
    // ---------------- barter ----------------
    B1(s) { cap(s, 'Partners');
      map(s, { x: 14, y: 40, w: 160, h: 290, box: [1150, 1560, 2500, 3000], lines: [{ pts: [P.CapBon, P.Sicily], c: C.elmed, w: 5, dash: '9 6' }, { pts: [P.Chefia, P.Jendouba], c: C.gas, w: 5 }],
        labels: [{ t: 'ELMED', pt: [2160, 1880], dx: 0, dy: -12, c: C.elmed, a: 'middle' }, { t: 'Algeria', pt: [1250, 2350], c: C.gas }, { t: 'Sicily', pt: P.Sicily, dx: 0, dy: -16, a: 'middle', c: C.elmed }] });
      seasons(s, 168, 66, null, .86); },
    B2(s) { cap(s, 'Value of one MWh (€)');
      bars(s, [{ l: 'Sicily midday\n(Italy sends)', v: 66.3, t: '€66.3', c: C.solar }, { l: 'Spring/autumn evening\n(Tunisia returns)', v: 108.6, t: '€108.6', c: C.elmed }], { x: 14, y: 56, w: 620, lw: 200, max: 125, tw: 80, bh: 40, gap: 26 });
      cap(s, 'Return ratio (MWh back per MWh)', 18, 210); const sx = v => 40 + 560 * (v - .5) / .25;
      E('line', { x1: sx(.5), x2: sx(.75), y1: 262, y2: 262, stroke: C.band, 'stroke-width': 3 }, s); [.5, .55, .6, .65, .7, .75].forEach(v => X(s, sx(v), 292, v.toFixed(2), 13, { a: 'middle' }));
      E('rect', { x: sx(.55), y: 250, width: sx(.69) - sx(.55), height: 24, rx: 5, fill: C.elmed, opacity: .2 }, s); X(s, sx(.62), 244, 'break-even range 0.55–0.69', 13, { a: 'middle', f: C.elmed, w: 700 });
      E('circle', { cx: sx(.61), cy: 262, r: 8, fill: '#fff', stroke: C.ink, 'stroke-width': 3 }, s); X(s, sx(.61), 322, '0.61 break-even', 14, { a: 'end', w: 700 });
      E('circle', { cx: sx(.65), cy: 262, r: 10, fill: C.elmed }, s); X(s, sx(.65) + 6, 322, '0.65 ours: Italy gains ≈6–7%', 14, { w: 700, f: C.elmed }); },
    B3(s) { cap(s, 'How the exchange uses the cable');
      box(s, { x: 14, y: 46, w: 190, h: 112, t: ['1 · Capacity', 'STEG books ≈300 MW', 'for the barter hours'], c: C.elmed, fs: 15 });
      box(s, { x: 224, y: 46, w: 190, h: 112, t: ['2 · Nomination', 'Terna and STEG', 'schedule the flow'], c: C.elmed, fs: 15 });
      box(s, { x: 434, y: 46, w: 192, h: 112, t: ['3 · MWh ledger', 'returns at 0.65,', 'no cash'], c: C.elmed, fs: 15 });
      arrow(s, [205, 102], [222, 102], C.elmed); arrow(s, [415, 102], [432, 102], C.elmed);
      box(s, { x: 14, y: 198, w: 300, h: 108, t: ['Precedent', 'Italy–Montenegro cable:', 'explicit auctions (JAO)'], c: '#7E8F8A', fs: 15 });
      box(s, { x: 334, y: 198, w: 292, h: 108, t: ['Fallback', 'no capacity booked:', 'settle in cash, same prices'], c: C.coral, dash: '7 5', fs: 15 }); },
    B4(s) { cap(s, 'Return to Italy, and what backs it (GWh/yr)');
      stack(s, [{ l: 'L7 public wind 15.8: counts for Italy', in: '15.8', v: 15.8, c: C.teal }, { l: 'Stored plan solar 50.5: green, not claimed', in: '50.5', v: 50.5, c: C.solar }], { x: 20, y: 70, w: 600, h: 54, total: 70, inside: 40 });
      const xr = 20 + 600 * 65 / 70; E('line', { x1: xr, x2: xr, y1: 56, y2: 140, stroke: C.elmed, 'stroke-width': 3, 'stroke-dasharray': '6 4' }, s); X(s, xr, 50, 'return ≈65', 14, { a: 'middle', w: 700, f: C.elmed });
      X(s, 20, 250, 'Counts for Italy: only L7’s wind (same hours, RED Art. 11).', 16, { w: 700, f: C.teal }); X(s, 20, 274, 'Stored solar: green, but not claimed.', 16); X(s, 20, 306, 'Exports ≈0.2 TWh a year.', 16, { w: 700, f: C.band }); },
    B5(s) { cap(s, 'The Algeria half of the barter'); seasons(s, 40, 60, 'dz'); X(s, 40, 330, 'Tied to the gas renewal · capped at 15% of our power', 15, { w: 700, f: C.gas }); },
    // ---------------- money ----------------
    M1(s) { cap(s, 'Budget (US$ m) against the ceiling');
      bars(s, [{ l: 'Base, 2026 prices', v: 1694, t: '1,694', c: '#9AA9A5' }, { l: 'P50', v: 2080, t: '2,080', c: C.teal, op: .6 }, { l: 'P80 (our budget)', v: 2191, t: '2,191', c: C.teal }, { l: 'P90', v: 2252, t: '2,252', c: C.teal, op: .6 }],
        { x: 14, y: 64, w: 620, lw: 160, min: 1500, max: 2400, tw: 70, bh: 34, gap: 18, ref: { v: 2303, l: 'ceiling 2,303', c: C.coral } });
      X(s, 20, 300, 'Under the ceiling in 95% of 20,000 runs · headroom US$112 m', 16, { w: 700, f: C.band }); },
    M2(s) { cap(s, 'P80 budget by source of money (US$ m)');
      stack(s, [{ l: 'Concessional loans to STEG 1,318', in: '60%', v: 1318, c: C.band }, { l: 'Energy Transition Fund + grants 581', in: '26%', v: 581, c: C.teal }, { l: 'Donor grants 94', v: 94, c: C.gold }, { l: 'State budget, ETAP 93', v: 93, c: C.copper }, { l: 'Risk allowance 106', v: 106, c: '#9AA9A5' }],
        { x: 20, y: 52, w: 600, h: 56, inside: 60, cols: 1 }); },
    M3(s) { cap(s, 'P80 budget after each cut (US$ m)');
      bars(s, [{ l: 'Plan', v: 2191, t: '2,191 · 4.9% over', c: C.teal }, { l: '1 · rooftop top-up', v: 2169, t: '2,169 · 3.4%', c: C.teal, op: .8 }, { l: '2 · interior < 75% wood', v: 2093, t: '2,093 · 0.7%', c: C.teal, op: .6 }, { l: '3 · half of Mezzouna', v: 1969, t: '1,969 · 0.1%', c: C.teal, op: .45 }],
        { x: 14, y: 64, w: 620, lw: 190, min: 1800, max: 2400, tw: 150, bh: 34, gap: 18, ref: { v: 2303, l: 'ceiling', c: C.coral } }); },
    M4(s) { cap(s, 'Value per dollar spent');
      bars(s, [{ l: 'Whole plan, gas only', v: .94, t: '0.94', c: '#9AA9A5' }, { l: 'Whole plan, WB low carbon', v: 1.18, t: '1.18', c: C.teal, op: .7 }, { l: 'Whole plan, CO₂ US$80/t', v: 1.33, t: '1.33', c: C.teal, op: .7 }, { l: 'Energy lines, gas only', v: 1.30, t: '1.30', c: C.teal }, { l: 'Energy lines, WB low carbon', v: 1.64, t: '1.64', c: C.teal }],
        { x: 14, y: 56, w: 620, lw: 230, max: 1.8, tw: 60, bh: 28, gap: 14, fs: 15, ref: { v: 1, l: 'pays back 1:1', c: C.coral } });
      X(s, 20, 330, 'Payback 2041 (net) · 2049 at 6% · 95% of runs by 2050', 16, { w: 700, f: C.band }); },
    M5(s) { cap(s, 'Gas avoided in 2036, by gas-price group (US$ m/yr)');
      bars(s, [{ l: 'Cheapest 20%', v: 169, t: '169 · payback 2048', c: '#9AA9A5' }, { l: 'Middle 60%', v: 257, t: '257 · 2041', c: C.teal }, { l: 'Dearest 20%', v: 392, t: '392 · 2037', c: C.band }], { x: 14, y: 70, w: 620, lw: 140, max: 420, tw: 160, bh: 40, gap: 24 }); },
    M6(s) { cap(s, 'US$ m a year');
      bars(s, [{ l: "STEG's cost-price gap", v: 960, t: '≈960', c: '#9AA9A5' }, { l: 'Our gas saving, net (2036)', v: 237, t: '237 ≈ a quarter', c: C.teal }], { x: 14, y: 70, w: 620, lw: 220, max: 1100, tw: 140, bh: 44, gap: 30 });
      X(s, 20, 260, '≈16% of the saving lands in STEG\'s accounts;', 16); X(s, 20, 284, 'the rest cuts the national import bill.', 16); },
    // ---------------- risks ----------------
    R1(s) { cap(s, 'Tunisian tenders: months from award to close');
      bars(s, [{ l: '2018 round', lo: 45, hi: 56, t: '45–56', c: C.coral }, { l: '2022–24 round', lo: 18, hi: 30, t: '18–30', c: C.gold }, { l: 'Construction', lo: 17, hi: 19, t: '17–19', c: '#9AA9A5' }, { l: 'L5 gives back', lo: 0, hi: 8, t: '8 (0–18)', c: C.teal }],
        { x: 14, y: 60, w: 620, lw: 150, max: 60, tw: 90, bh: 32, gap: 18 }); X(s, 20, 320, 'The years are lost before financial close, not in construction.', 15, { w: 600 }); },
    R2(s) { cap(s, 'ELMED timeline');
      timeline(s, 40, 150, 560, 2026, 2032, { list: [{ v: 2026.45, t: 'Converter stations\ncontracted (June 2026)', c: C.elmed, up: true }, { v: 2031, t: 'We assume\noperation ≈2031', c: C.elmed, up: true }] });
      box(s, { x: 40, y: 226, w: 560, h: 82, t: ['Late ELMED changes neither the budget nor the evening:', 'Italian power counts only at midday'], c: C.teal, fs: 16 }); },
    R3(s) { cap(s, 'Cautious 2036 evening balance (MW)');
      dbars(s, [{ l: 'Plant built, no plan', v: -312, t: '−312', c: '#9AA9A5' }, { l: 'Plant built, with plan', v: -11, t: '−11', c: C.teal }, { l: 'No plant, no plan', v: -1712, t: '−1,712', c: '#9AA9A5' }, { l: 'No plant, with plan', v: -1411, t: '−1,411', c: C.coral }],
        { x: 14, y: 60, w: 620, lw: 200, min: -1900, max: 150, bh: 34, gap: 20, zl: 'balance 0' }); },
    R4(s) { cap(s, '2036 balance at two hours (MW, low–high)');
      dbars(s, [{ l: 'Evening, no plan', lo: -312, hi: 697, t: '−312 to +697', c: '#9AA9A5' }, { l: 'Evening, with plan', lo: -11, hi: 1204, t: '−11 to +1,204', c: C.teal }, { l: 'Afternoon, with plan', lo: 1571, hi: 2688, t: '+1,571 to +2,688', c: C.solar }],
        { x: 14, y: 64, w: 560, lw: 170, min: -500, max: 2800, bh: 36, gap: 26, zl: '0' }); X(s, 20, 320, 'Cautious case: half of STEG\'s package, Algeria\'s plant built', 15); },
    // ---------------- homes, grid, impacts ----------------
    H1(s) { cap(s, 'Rural household, TND a month');
      stack(s, [{ l: 'STEG bill ≈38', in: '38', v: 38, c: C.cobalt }, { l: 'Bottled gas, charcoal, kerosene ≈9', in: '9', v: 9, c: C.copper }], { x: 20, y: 56, w: 470, h: 48, total: 60, inside: 30 });
      X(s, 20 + 470 * 47 / 60 + 10, 88, '≈47 today', 18, { w: 700, f: C.ink });
      stack(s, [{ l: 'Package, net ≈15 (12–17)', in: '≈15', v: 15, c: C.teal }], { x: 20, y: 200, w: 470, h: 48, total: 60, inside: 30 }); X(s, 20 + 470 * 15 / 60 + 10, 232, 'added by the package', 16, { w: 700 }); },
    H2(s) { cap(s, 'Target homes by distance to a substation');
      donut(s, [{ v: 28, c: C.coral }, { v: 72, c: C.teal }], 150, 190, 120, '28%', '> 25 km');
      legend(s, [{ l: 'More than 25 km: later waves', c: C.coral }, { l: 'Within 25 km: first waves', c: C.teal }], 300, 150, 36, 17); X(s, 300, 250, 'Sbeitla-sized delegation:', 16); X(s, 300, 274, '≈5 MW winter-evening load', 16, { w: 700 }); },
    H3(s) { cap(s, 'Network losses (% of electricity)');
      bars(s, [{ l: 'Today', v: 18.4, t: '18.4%', c: C.coral }, { l: 'By 2028 (TEREG)', v: 15, t: '15%', c: C.teal }], { x: 14, y: 70, w: 620, lw: 180, max: 22, tw: 80, bh: 44, gap: 30 });
      X(s, 20, 260, 'Already funded (World Bank, AFD), so it sits in our baseline.', 16); X(s, 20, 286, 'Our lines avoid another ≈83 GWh a year.', 16, { w: 700, f: C.band }); },
    H4(s) { cap(s, 'CO₂ from gas-fired power (Mt a year)');
      bars(s, [{ l: '2025', v: 8.36, t: '8.36', c: '#9AA9A5' }, { l: '2036, no plan', v: 7.61, t: '7.61 (−9%)', c: C.coral }, { l: '2036, with plan', v: 6.32, t: '6.32 (−24%)', c: C.teal }], { x: 14, y: 64, w: 620, lw: 160, max: 9, tw: 110, bh: 40, gap: 22 });
      X(s, 20, 300, '1.25 Mt a year avoided by 2036 · 6.1 Mt over 2027–36', 16, { w: 700, f: C.band }); },
    H5(s) { cap(s, 'Main cooking fuel, households (INS 2024)');
      donut(s, [{ v: 72.3, c: C.copper }, { v: 24.9, c: C.cobalt }, { v: 2.8, c: '#9AA9A5' }], 150, 190, 120, 'LPG', '72.3%');
      legend(s, [{ l: 'Bottled LPG 72.3%', c: C.copper }, { l: 'Natural gas 24.9%', c: C.cobalt }, { l: 'Other 2.8%', c: '#9AA9A5' }], 310, 160, 38, 17); },
    H6(s) { cap(s, 'Energy-independence rate, 2036');
      bars(s, [{ l: 'No plan', v: 23.3, t: '23.3%', c: '#9AA9A5' }, { l: 'With plan', v: 26.3, t: '26.3%', c: C.teal }, { l: '+ upstream reform', v: 35, t: '≈35%', c: C.band, op: .6 }], { x: 14, y: 70, w: 620, lw: 170, max: 40, tw: 70, bh: 40, gap: 26 }); },
    // ---------------- Andrew ----------------
    A1(s) { cap(s, 'Wood heating, gas, ELMED');
      map(s, { x: 14, y: 40, w: 250, h: 290, box: [1150, 1720, 2420, 3460], govFill: woodFill, lines: [{ pts: G.transmed.algeria.concat(G.transmed.onshore), c: C.gas, w: 3 }, { pts: [P.CapBon, P.Sicily], c: C.elmed, w: 4, dash: '8 5' }],
        labels: [{ t: 'gas from Algeria', pt: [1180, 2520], c: C.gas }, { t: 'ELMED', pt: P.Sicily, dy: 28, a: 'middle', c: C.elmed }] });
      cap(s, "Tunisia's gas supply (ONEM 2025)", 284); donut(s, [{ v: 57, c: C.gas }, { v: 20, c: '#A9BF6E' }, { v: 23, c: '#9AA9A5' }], 370, 190, 84, '77%', 'Algerian');
      legend(s, [{ l: 'Bought 57%', c: C.gas }, { l: 'Transit royalty 20%', c: '#A9BF6E' }, { l: 'Domestic 23%', c: '#9AA9A5' }], 470, 160, 32, 15); },
    A2(s) { cap(s, 'Gas Tunisia must buy in 2036, vs 2025');
      bars(s, [{ l: 'No plan', v: 26, t: '+26%', c: C.coral }, { l: 'With plan', v: 6, t: '+6%', c: C.teal }], { x: 14, y: 70, w: 620, lw: 130, max: 32, tw: 70, bh: 48, gap: 30 });
      X(s, 20, 264, 'Gas supply contract to 2027 (+2) · transit to 2029', 16); X(s, 20, 290, 'Barter negotiated with the renewal', 16, { w: 700, f: C.gas }); },
    A3(s) { cap(s, 'Imported gas avoided (US$ m a year)');
      bars(s, [{ l: '2030', v: 20, t: '≈20', c: '#9AA9A5' }, { l: '2036 (P50)', v: 260, t: '260 (166–424)', c: C.teal }, { l: '2036, net of wind', v: 237, t: '237', c: C.band }], { x: 14, y: 64, w: 620, lw: 160, max: 320, tw: 140, bh: 38, gap: 22 });
      X(s, 20, 290, '≈US$1.26 bn over 2027–36 · payback 2041', 16, { w: 700, f: C.band }); },
    A4(s) { cap(s, 'US cents per kWh');
      bars(s, [{ l: 'Solar bids', lo: 3.3, hi: 4.1, t: '3.3–4.1', c: C.solar }, { l: 'Gas fuel per kWh', v: 9.2, t: '9.2: what solar replaces', c: C.gas }, { l: "STEG's whole cost", v: 15, t: '≈15: networks stay', c: '#9AA9A5' }], { x: 14, y: 64, w: 620, lw: 150, max: 22, tw: 160, bh: 40, gap: 24 });
      X(s, 20, 260, 'The limit is the grid and the hours:', 16); X(s, 20, 284, 'middays already fill up; Kebili has one 150 kV exit.', 16, { w: 700 }); },
    A5(s) { cap(s, 'Storage in the system: power × hours'); batteries(s, [{ l: "STEG's battery", mw: 300, h: 2, c: '#7E8F8A' }, { l: 'Ours (L8)', mw: 250, h: 3, c: C.teal }], 60, 60);
      X(s, 470, 120, 'More beside', 16, { w: 700, f: C.band }); X(s, 470, 142, 'L6 solar as', 16, { w: 700, f: C.band }); X(s, 470, 166, 'prices fall:', 16); X(s, 470, 188, 'a next phase', 16); },
    A6(s) { cap(s, 'One machine, two seasons'); house(s, 30, 60, .78, { warm: true, panel: true }); house(s, 350, 60, .78, { cool: true, panel: true });
      X(s, 120, 250, 'Winter: warm', 18, { a: 'middle', head: true, f: C.copper }); X(s, 440, 250, 'Summer: cool', 18, { a: 'middle', head: true, f: C.cobalt });
      X(s, 320, 300, 'A reversible split air conditioner, the unit Tunisians already buy', 15, { a: 'middle' }); },
    A7(s) { cap(s, 'Installations a year');
      bars(s, [{ l: 'Air conditioners\nsold in Tunisia', v: 240000, t: '≈240,000', c: '#9AA9A5' }, { l: 'Our homes\nat full speed', v: 24000, t: '≈24,000 (a tenth)', c: C.teal }], { x: 14, y: 70, w: 620, lw: 170, max: 270000, tw: 160, bh: 48, gap: 34 });
      X(s, 20, 290, 'Pilot 2027–28: 5,000 homes, local crews first', 16, { w: 700, f: C.band }); },
    A8(s) { cap(s, 'What keeps running costs low'); house(s, 40, 70, .82, { warm: true, panel: true, alarm: true });
      const t = [['The panel', 'pays the heat pump\'s power'], ['Warranty + service visit', 'in the installer contract'], ['Repairs', 'can ride on the on-bill loan']];
      t.forEach((r, i) => { X(s, 330, 110 + i * 70, r[0], 17, { w: 700, f: C.band }); X(s, 330, 134 + i * 70, r[1], 16); }); },
    A9(s) { cap(s, 'The ledger settles in MWh (GWh a year)');
      bars(s, [{ l: 'Italy sends', v: 100, t: '100', c: C.solar }, { l: 'Tunisia returns', v: 65, t: '65 (× 0.65)', c: C.elmed }, { l: 'If Italy sends half', v: 50, t: '50', c: C.solar, op: .5 }, { l: 'Tunisia returns', v: 32.5, t: '32.5', c: C.elmed, op: .5 }],
        { x: 14, y: 56, w: 620, lw: 150, max: 120, tw: 100, bh: 30, gap: 14 }); X(s, 20, 300, 'A shortfall cancels on both sides; no budget line depends on it.', 16, { w: 700 }); },
    A10(s) { cap(s, 'Who decides, builds and checks');
      box(s, { x: 170, y: 40, w: 300, h: 62, t: ['Steering committee', 'chaired by the Minister'], c: C.band, fs: 15 });
      box(s, { x: 20, y: 160, w: 330, h: 80, t: ['Delivery unit within STEG', 'with ANME, ETAP and the', 'regional agriculture offices'], c: C.teal, fs: 15 });
      box(s, { x: 380, y: 160, w: 240, h: 80, t: ['Independent agent', 'checks every result'], c: C.gold, fs: 15 });
      arrow(s, [270, 104], [200, 156], C.band, 'decides', { dx: -30 }); arrow(s, [500, 156], [420, 106], C.gold, 'reports', { dx: 34 });
      X(s, 320, 290, 'Kept in place by a decree, the finance law and the loan agreements', 15, { a: 'middle' }); X(s, 320, 316, 'Gates G1–G5, each with a fallback', 15, { a: 'middle', w: 700, f: C.band }); },
    A11(s) { cap(s, 'Every year');
      box(s, { x: 14, y: 70, w: 180, h: 110, t: ['Built and', 'measured', '(each line)'], c: C.teal, fs: 15 }); box(s, { x: 230, y: 70, w: 180, h: 110, t: ['Independent', 'agent checks vs', 'no-plan baseline'], c: C.gold, fs: 15 });
      box(s, { x: 446, y: 70, w: 180, h: 110, t: ['Steering', 'committee and', 'lenders act'], c: C.band, fs: 15 }); arrow(s, [196, 125], [228, 125], C.ink); arrow(s, [412, 125], [444, 125], C.ink);
      X(s, 20, 250, 'Baseline: ONEM\'s energy balance · paid from L15', 16); X(s, 20, 276, 'The World Bank\'s TEREG model, already used with STEG', 16, { w: 700, f: C.band }); },
    A12(s) { cap(s, 'Four groups, one council');
      [['Government', 'Fehmi'], ['Builders', 'Yevgeny'], ['Communities', 'Jackson'], ['Partners', 'Yiya']].forEach((r, i) => { box(s, { x: 14 + i * 156, y: 44, w: 144, h: 70, t: [r[0], r[1]], c: C.teal, fs: 15 }); arrow(s, [86 + i * 156, 116], [320, 176], C.teal); });
      box(s, { x: 190, y: 180, w: 260, h: 56, t: ['Our council → options'], c: C.band, fs: 16 }); arrow(s, [320, 238], [320, 266], C.band);
      X(s, 320, 290, 'Steering committee decides · UGTT jobs agreement first (G1)', 15, { a: 'middle', w: 700 }); X(s, 320, 316, 'Community panels in six governorates · US$20 m community fund', 15, { a: 'middle' }); },
    A13(s) { cap(s, 'Private money outside the ceiling (US$ m, P50 240)');
      stack(s, [{ l: 'Households (30% of L11) 94', in: '94', v: 94, c: C.copper }, { l: 'Rooftop owners (L12) 75', in: '75', v: 75, c: C.solar }, { l: 'Cement and oilfield partners 71', in: '71', v: 71, c: C.gas }], { x: 20, y: 52, w: 600, h: 52, inside: 40 });
      X(s, 20, 230, 'Plus 1.1 GW of private state wind, paid per MWh,', 16, { w: 700, f: C.band }); X(s, 20, 254, 'made bankable by the L5 payment reserve (MIGA cover)', 16); },
    A14(s) { cap(s, 'Homes still heating with wood in 2036 (six governorates)');
      bars(s, [{ l: 'No plan', v: 305.8, t: '≈305,800', c: '#9AA9A5' }, { l: 'With plan', v: 213.8, t: '≈213,800', c: C.teal }, { l: '+ savings account', v: 134.8, t: '≈134,800', c: C.band, op: .65 }], { x: 14, y: 66, w: 620, lw: 170, max: 340, tw: 110, bh: 40, gap: 24 });
      X(s, 20, 296, 'Savings account: conditional, outside the ceiling', 15); },
    A15(s) { cap(s, 'Energy imports, 2024 (ktoe)');
      donut(s, [{ v: 4045, c: C.copper }, { v: 3474, c: C.gas }, { v: 775, c: '#4f5d63' }, { v: 241, c: C.gold }], 150, 190, 120, '8,534', 'ktoe');
      legend(s, [{ l: 'Petroleum products 4,045', c: C.copper }, { l: 'Natural gas 3,474', c: C.gas }, { l: 'Crude oil 775', c: '#4f5d63' }, { l: 'Electricity 241', c: C.gold }], 310, 140, 36, 17); },
    A16(s) { cap(s, 'Where projects stall');
      bars(s, [{ l: '2018 tender\nto financial close', lo: 45, hi: 56, t: '45–56 months', c: C.coral }, { l: 'Construction', lo: 17, hi: 19, t: '17–19', c: '#9AA9A5' }], { x: 14, y: 60, w: 620, lw: 180, max: 60, tw: 130, bh: 40, gap: 24 });
      X(s, 20, 200, 'STEG spends 27–58% of its planned investment', 16); X(s, 20, 226, '2 of 5 plants from 2018 not closed ≈7 years later', 16); X(s, 20, 252, 'Union blocked a 10 MW plant, 2019–22', 16);
      X(s, 20, 296, 'So we fund delivery: L5 and L15', 17, { w: 700, f: C.band }); },
  };
  Object.assign(window.QA_ILL, {
    A6(s) { cap(s, 'Homes, not everyone says yes (Monte Carlo)');
      bars(s, [{ l: 'Offered', v: 182, t: '≈182,000', c: '#9AA9A5' }, { l: 'Reached\n(P10–P90)', lo: 97.2, hi: 154.2, t: '97,000–154,000', c: C.teal, op: .55 }, { l: 'Reached, median', v: 123.4, t: '≈123,000', c: C.teal }, { l: 'Off wood (added)', v: 92, t: '≈92,000', c: C.band }],
        { x: 14, y: 56, w: 620, lw: 150, max: 230, tw: 150, bh: 34, gap: 18 }); X(s, 20, 318, 'Uptake is drawn in every run; the plan never assumes 100%.', 15, { w: 700 }); },
    A7(s) { cap(s, 'Ordinary units, local repairers'); house(s, 24, 70, .7, { warm: true, panel: true, alarm: true });
      bars(s, [{ l: 'Heat pump', v: 12.5, lo: 10, hi: 15, t: '10–15 yrs', c: C.cobalt }, { l: 'Panel', v: 25, t: '≈25 yrs', c: C.solar }, { l: 'Inverter', v: 10, t: '≈10 yrs', c: '#9AA9A5' }], { x: 230, y: 70, w: 410, lw: 100, max: 30, tw: 80, bh: 28, gap: 16, fs: 15 });
      X(s, 250, 250, '≈24,000 homes a year = a tenth of', 15); X(s, 250, 272, 'the 240,000 ACs installed yearly', 15, { w: 700, f: C.band }); },
    A9(s) { cap(s, 'If Italy delivers less (GWh a year)');
      bars(s, [{ l: '100%: Italy sends', v: 100, t: '100 → returns 65 · net +35', c: C.solar }, { l: '50%', v: 50, t: '50 → 32.5 · net +17.5', c: C.solar, op: .6 }, { l: '0%', v: 0.01, t: '0 → 0 · net 0', c: C.solar, op: .3 }],
        { x: 14, y: 60, w: 620, lw: 150, max: 150, tw: 230, bh: 34, gap: 20 });
      box(s, { x: 20, y: 222, w: 600, h: 96, t: ['Unchanged in all three cases', 'budget US$2.19 bn · evening balance · 2.78 TWh · payback 2041'], c: C.teal, fs: 16 }); },
    A10(s) { cap(s, 'Decide, build, check');
      box(s, { x: 170, y: 36, w: 300, h: 56, t: ['Steering committee', 'chaired by the Minister'], c: C.band, fs: 14 });
      box(s, { x: 14, y: 128, w: 300, h: 70, t: ['Delivery unit within STEG', 'with ANME, ETAP, agriculture offices'], c: C.teal, fs: 14 });
      box(s, { x: 344, y: 128, w: 282, h: 70, t: ['Independent agent', 'checks every result, every year'], c: C.gold, fs: 14 });
      arrow(s, [260, 94], [190, 124], C.band); arrow(s, [470, 124], [400, 96], C.gold);
      const G5 = [['G1', 'jobs agreement'], ['G2', 'concessions'], ['G3', 'Tebaga award'], ['G4', 'pilot review'], ['G5', 'Algeria plant']];
      G5.forEach((g, i) => { const x = 22 + i * 122; E('path', { d: `M${x + 50},230 l22,22 l-22,22 l-22,-22z`, fill: C.coral }, s); X(s, x + 50, 258, g[0], 13, { a: 'middle', w: 700, f: '#fff' }); X(s, x + 50, 296, g[1], 13, { a: 'middle', w: 600 }); });
      X(s, 320, 330, 'Each gate has a fallback · decree, finance law, loan agreements', 13, { a: 'middle', f: '#4D6764' }); },
    A11(s) { cap(s, 'The yearly check');
      const st = [['Measure', 'what each line built,', 'produced and saved', C.teal], ['Compare', 'with a no-plan baseline', '(ONEM energy balance)', C.gold], ['Report', 'to the committee,', 'lenders and the public', C.band]];
      st.forEach((r, i) => { const x = 14 + i * 212; box(s, { x, y: 50, w: 190, h: 112, t: [r[0], r[1], r[2]], c: r[3], fs: 14 }); if (i < 2) arrow(s, [x + 192, 106], [x + 210, 106], C.ink); });
      E('path', { d: 'M532,166 C532,240 108,240 108,170', fill: 'none', stroke: '#9AA9A5', 'stroke-width': 3, 'stroke-dasharray': '7 5' }, s); E('path', { d: 'M108,166 l-7,12 l14,0z', fill: '#9AA9A5' }, s);
      X(s, 320, 262, 'next year\'s plan and loan tranches follow the checked numbers', 14, { a: 'middle', w: 600 }); X(s, 320, 300, 'Independent of STEG · paid from L15 · the TEREG model', 15, { a: 'middle', w: 700, f: C.band }); },
    A12(s) { cap(s, 'Who we listen to, and how');
      const L = [['Government', 'ministry, STEG, ANME', 'Fehmi'], ['Builders', 'developers, installers, UGTT', 'Yevgeny'], ['Communities', 'households, villages', 'Jackson'], ['Partners', 'Italy, Algeria, lenders', 'Yiya']];
      L.forEach((r, i) => { const y = 40 + i * 52; E('rect', { x: 14, y, width: 360, height: 44, rx: 8, fill: '#fff', stroke: C.teal, 'stroke-width': 2 }, s); X(s, 26, y + 20, r[0], 14, { w: 700, f: C.ink }); X(s, 26, y + 37, r[1], 12.5); X(s, 362, y + 28, r[2], 13, { a: 'end', w: 700, f: C.teal }); arrow(s, [376, y + 22], [430, 140], C.teal); });
      box(s, { x: 432, y: 108, w: 196, h: 66, t: ['Our council', 'turns needs into options'], c: C.band, fs: 14 });
      X(s, 20, 270, 'Panels in six governorates · grievance desks · US$20 m community fund', 14, { w: 600 }); X(s, 20, 296, 'UGTT jobs agreement before the first award (gate G1)', 15, { w: 700, f: C.band }); },
    A13(s) { cap(s, 'Inside the ceiling: P80 by source (US$ m)');
      stack(s, [{ l: 'Concessional loans 1,318', in: '60%', v: 1318, c: C.band }, { l: 'FTE + donor grants 581', in: '26%', v: 581, c: C.teal }, { l: 'Grants 94', v: 94, c: C.gold }, { l: 'State budget 93 (4%)', v: 93, c: C.coral }, { l: 'Risk allowance 106', v: 106, c: '#9AA9A5' }], { x: 20, y: 44, w: 600, h: 40, inside: 60, legend: false });
      legend(s, [{ l: 'Loans 1,318', c: C.band }, { l: 'FTE 581', c: C.teal }, { l: 'Grants 94', c: C.gold }], 20, 116, 24, 14); legend(s, [{ l: 'State budget 93', c: C.coral }, { l: 'Risk 106', c: '#9AA9A5' }], 220, 116, 24, 14);
      cap(s, 'Outside the ceiling: private (US$ m)', 18, 196); stack(s, [{ l: 'Households 94', in: '94', v: 94, c: C.copper }, { l: 'Rooftops 75', in: '75', v: 75, c: C.solar }, { l: 'Cement, oilfields 71', in: '71', v: 71, c: C.gas }], { x: 20, y: 208, w: 600 * 240 / 2191, h: 40, inside: 30, legend: false });
      X(s, 20 + 600 * 240 / 2191 + 14, 234, '≈US$240 m · plus 1.1 GW of private state wind', 14, { w: 700, f: C.copper }); X(s, 20, 300, 'The state budget itself pays only ≈4%.', 16, { w: 700, f: C.coral }); },
    A16(s) { cap(s, 'Where projects stall, and our answer');
      const B = [['Payment risk', 'L5 reserve + MIGA'], ['Slow tenders', 'L5 tender team, wind data'], ['No grid outlet', 'L4 Kebili + Skhira–Gabès'], ['Social consent', 'UGTT deal (G1), L15 fund']];
      B.forEach((b, i) => { const y = 42 + i * 70; box(s, { x: 14, y, w: 250, h: 56, t: [b[0]], c: C.coral, fs: 16 }); arrow(s, [268, y + 28], [330, y + 28], C.ink); box(s, { x: 334, y, w: 292, h: 56, t: [b[1]], c: C.teal, fs: 15 }); }); },
    M0(s) { cap(s, 'From unit costs to the budget (US$ m)');
      bars(s, [{ l: 'Base: quantity\n× unit cost', v: 1694, t: '1,694', c: '#9AA9A5' }, { l: '+ overruns, inflation,\nO&M (P50)', v: 2080, t: '2,080', c: C.teal, op: .6 }, { l: 'P80 budget', v: 2191, t: '2,191', c: C.teal }], { x: 14, y: 60, w: 620, lw: 190, min: 1500, max: 2400, tw: 60, bh: 40, gap: 26, ref: { v: 2303, l: 'ceiling 2,303', c: C.coral } });
      X(s, 20, 300, 'Unit costs from Tunisian contracts, tenders and precedents', 15, { w: 700 }); },
    R0(s) { cap(s, 'No plan → with plan, 2036 (same draws)');
      dbars; bars(s, [{ l: 'Renewables, no plan', v: 30.3, t: '30.3%', c: '#9AA9A5' }, { l: 'with plan', v: 39.7, t: '39.7%', c: C.teal }, { l: 'Wood homes, no plan', v: 30.58, t: '≈305,800', c: '#9AA9A5' }, { l: 'with plan', v: 21.38, t: '≈213,800', c: C.copper }],
        { x: 14, y: 56, w: 620, lw: 190, max: 45, tw: 110, bh: 34, gap: 18 }); X(s, 20, 318, 'No plan = the state\'s own tenders and projects, with their usual delays', 14, { w: 600 }); },
    M7(s) { cap(s, 'What each run draws (20,000 runs)');
      INP.forEach(([n, sub, kind, col, key, ax], i) => { const cx = 14 + (i % 3) * 212, cy = 40 + Math.floor(i / 3) * 146, w = 190, hh = 56, base = cy + 106;
        X(s, cx, cy + 16, n, 14.5, { w: 700, f: C.ink }); X(s, cx, cy + 33, sub, 11.5);
        if (kind === 'bern') [[.25, 1, '80%: none'], [.75, .25, '20%: stop']].forEach(([x, v, lab]) => { E('rect', { x: cx + x * w - 14, y: base - v * hh, width: 28, height: v * hh, fill: col, opacity: .6 }, s); X(s, cx + x * w, base + 14, lab, 11, { a: 'middle' }); });
        else { const f = SHAPES[kind], mx = Math.max(...Array.from({ length: 101 }, (_, j) => f(j / 100)));
          E('path', { d: 'M' + Array.from({ length: 61 }, (_, j) => [cx + j / 60 * w, base - f(j / 60) / mx * hh].join(',')).join('L') + `L${cx + w},${base} L${cx},${base}Z`, fill: col, 'fill-opacity': .35, stroke: col, 'stroke-width': 2 }, s); }
        E('line', { x1: cx, x2: cx + w, y1: base, y2: base, stroke: '#4D6764', 'stroke-width': 1.5 }, s);
        if (ax) { X(s, cx, base + 14, ax[0], 11); X(s, cx + w, base + 14, ax[1], 11, { a: 'end' }); } });
      X(s, 14, 334, 'Gas price, wind, sun and demand vary too: they move the savings, not the budget.', 12.5, { f: '#4D6764' }); },
    M7_old(s) { cap(s, 'One run, 20,000 times');
      const st = [['Draw', 'overruns · delays', 'uptake · gas price', C.gold], ['Run 2026–36', 'no plan and with plan,', 'same draws', C.teal], ['Record', 'cost · TWh · gas', 'avoided · payback', C.band]];
      st.forEach((r, i) => { const x = 14 + i * 212; box(s, { x, y: 46, w: 190, h: 100, t: [r[0], r[1], r[2]], c: r[3], fs: 14 }); if (i < 2) arrow(s, [x + 192, 96], [x + 210, 96], C.ink); });
      const hb = [2, 5, 11, 20, 31, 40, 44, 41, 33, 24, 15, 9, 5, 3, 1], bw = 30; hb.forEach((v, i) => { const x = 110 + i * bw; E('rect', { x, y: 300 - v * 2.6, width: bw - 3, height: v * 2.6, fill: i < 10 ? C.teal : i < 12 ? C.gold : C.coral, opacity: .85 }, s); });
      E('line', { x1: 110 + 10 * bw, x2: 110 + 10 * bw, y1: 170, y2: 304, stroke: C.ink, 'stroke-width': 2, 'stroke-dasharray': '5 4' }, s); X(s, 110 + 10 * bw + 6, 182, 'P80', 14, { w: 700, f: C.ink });
      X(s, 110, 326, 'shape illustrative: cost of each run, cheapest to dearest', 13, { f: '#4D6764' }); },
    S1(s) { cap(s, 'A portfolio of pilots');
      const P_ = [['Fix what exists', 'wind fleet · cooling · waste heat', C.lime], ['Clean power', 'state wind · STEG solar · public wind · battery', C.teal], ['Homes and villages', 'heat pumps · rooftops · village water', C.copper], ['Delivery', 'grid links · tenders · programme unit', C.band]];
      P_.forEach((r, i) => { const y = 40 + i * 58; E('rect', { x: 14, y, width: 400, height: 48, rx: 8, fill: r[2], opacity: .9 }, s); X(s, 28, y + 21, r[0], 15, { w: 700, f: '#fff' }); X(s, 28, y + 40, r[1], 13, { f: '#fff' }); });
      arrow(s, [420, 150], [478, 150], C.ink); box(s, { x: 482, y: 96, w: 146, h: 110, t: ['Scale', 'what works,', 'with the savings'], c: C.band, fs: 14 });
      X(s, 20, 300, 'Risk spread over 15 lines; each one a test that can grow', 15, { w: 700 }); },
    S2(s) { cap(s, 'Next steps with more money');
      const N = [['More homes off wood', '≈214,000 still on wood in 2036', C.copper], ['Storage beside L6 solar', 'midday power for the evening', C.cobalt], ['Full Skhira–Tataouine line', 'room for more southern plants', C.band], ['More waste heat and rooftops', 'once their costs are proven', C.teal]];
      N.forEach((r, i) => { const y = 40 + i * 64; E('circle', { cx: 34, cy: y + 24, r: 16, fill: r[2] }, s); X(s, 34, y + 30, String(i + 1), 16, { a: 'middle', w: 700, f: '#fff' }); X(s, 62, y + 20, r[0], 17, { w: 700, f: C.ink }); X(s, 62, y + 42, r[1], 14); });
      X(s, 20, 320, 'First funding: the savings account (≈US$243 m by 2036, conditional)', 14, { w: 600 }); },
  });
})();
