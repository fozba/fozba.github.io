/* Guided access to the original atlas and the saved, final-round model outputs. */
const $ = id => document.getElementById(id)
const embedded = new URLSearchParams(location.search).has('embed')
document.body.classList.toggle('embedded', embedded)
if (!embedded) document.querySelector('.expand').textContent = 'Back to portfolio ↗'
if (!embedded) document.querySelector('.expand').href = '/portfolio/#slide-2'
const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const fmt = (v, digits = 0) => Number(v).toLocaleString('en-US', { maximumFractionDigits: digits })
let study, atlas, activeTab = 'evidence', activeLens = 'homes', activeDecision = 'L4'
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

function reportHeight () {
  if (embedded && window.parent !== window) window.parent.postMessage({ type: 'switch-study-height', height: document.querySelector('.study').getBoundingClientRect().height }, location.origin)
}
new ResizeObserver(reportHeight).observe(document.querySelector('.study'))

const lenses = {
  homes: {
    title: 'Where a wire is only the beginning',
    text: 'Click a governorate to compare heating, cooling, and grid connection in the 2024 census. Switch indicators to see why connection rates alone miss household energy needs.',
    note: 'Reported census values are aggregated by governorate; they do not locate individual households.',
    label: 'INS 2024 · Household heating', layers: [], social: 'solid_heat_total', bounds: [[30.1, 7.4], [37.6, 11.7]]
  },
  grid: {
    title: 'A grid connection with a stop rule',
    text: 'The Kebili outlet makes sense if the Tebaga wind project proceeds. The plan stages construction on the wind award and avoids duplicating infrastructure already financed by others. Select L4 or a network segment on the map.',
    note: 'STEG network status is as drawn in 2023. Routes are schematic, not surveyed alignments; planned infrastructure is not operating capacity.',
    label: 'STEG 2023 · Existing network + proposed L4 / L5', layers: ['steg23-existing', 'steg23-sites', 'plan-L4', 'plan-L5', 'plan-others'], social: 'none', bounds: [[33.1, 8.5], [35.2, 11.0]]
  },
  resources: {
    title: 'Resource quality is only one part of a project',
    text: 'Compare modeled wind resources with the state wind projects and the proposed public generation sites. The research combined resource layers with grid access, project status, costs, and delivery risk.',
    note: 'Global Wind Atlas gross capacity factor is modeled resource potential, before wake and availability losses. It is not the final model’s delivered generation.',
    label: 'Global Wind Atlas · Modeled resource + generation sites', layers: ['plan-L5', 'plan-L6', 'plan-L7', 'steg23-existing'], social: 'none', climate: 'WIND_CF', bounds: [[32.4, 8.3], [35.4, 11.5]]
  },
  partners: {
    title: 'Exchange energy at useful hours',
    text: 'The proposed Italy exchange brings summer-midday electricity into Tunisia and returns energy in separate spring and autumn evening hours. Algeria provides a different reliability partnership. Select the arrows and interconnections for details.',
    note: 'These are proposed exchanges, not signed contracts. Arrows show direction, not cable routes. Italy’s exchange depends on ELMED and capacity-allocation arrangements.',
    label: 'Proposed exchanges · Italy and Algeria', layers: ['plan-barter', 'plan-others', 'plan-L8', 'plan-L10'], social: 'none', bounds: [[33.6, 7.7], [38.2, 13.5]]
  }
}

function atlasSelect (id, value) {
  const el = $('atlas').contentDocument.getElementById(id)
  el.value = value
  const FrameEvent = $('atlas').contentWindow.Event
  el.dispatchEvent(new FrameEvent('change', { bubbles: true }))
}
function resetLayers (ids) {
  Object.keys(atlas.LAYER).forEach(id => atlas.setLayer(id, ids.includes(id)))
  atlas.showCard(null)
  atlas.map.closePopup()
}
function showLens (name) {
  activeLens = name
  const lens = lenses[name]
  document.querySelectorAll('[data-lens]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lens === name)))
  $('lens-title').textContent = lens.title
  $('lens-text').textContent = lens.text
  $('lens-note').textContent = lens.note
  $('map-label').textContent = name === 'homes' ? `INS 2024 · ${$('indicator').selectedOptions[0].textContent}` : lens.label
  $('indicator-field').hidden = name !== 'homes'
  $('map-caption').textContent = name === 'homes'
    ? 'Select a region to inspect the evidence. Use “Explore all layers” for climate, oil and gas, roads, land use, and all fifteen investments.'
    : 'Pan, zoom, and select mapped features. Solid and dashed lines retain the original atlas legend and source dates.'
  if (!atlas) return
  resetLayers(lens.layers)
  atlasSelect('social', name === 'homes' ? $('indicator').value : lens.social)
  atlasSelect('climate', lens.climate || 'none')
  atlas.map.invalidateSize()
  atlas.map.fitBounds(lens.bounds, { padding: [24, 24], animate: false })
}

function showDecision (id) {
  activeDecision = id
  if (!study) return
  const line = study.plan.lines.find(l => l.id === id)
  const item = study.decisions.find(l => l.id === id)
  $('decision-select').value = id
  $('decision-pillar').textContent = study.plan.pillars[line.pillar]
  $('decision-count').textContent = `${study.plan.lines.indexOf(line) + 1} / 15`
  $('decision-title').textContent = `${line.id} · ${line.short}`
  $('decision-body').innerHTML = `<p>${escapeHTML(item.a)}</p><dl class="decision-meta"><div><dt>Base cost · 2026 US$</dt><dd>$${line.cost} m</dd></div><div><dt>Implementation</dt><dd style="font-size:13px">${escapeHTML(line.when)}</dd></div></dl><p><strong>Modeled result:</strong> ${escapeHTML(line.result)}</p><p>${escapeHTML(item.pts[0])}</p>`
  $('decision-evidence').innerHTML = `<ul>${item.pts.slice(1).map(t => `<li>${escapeHTML(t)}</li>`).join('')}</ul><p><strong>Sources:</strong> ${escapeHTML(item.src)}</p>${line.note ? `<p>${escapeHTML(line.note)}</p>` : ''}`
  $('map-label').textContent = `${id} · ${line.national ? 'National programme' : 'Indicative locations and connections'}`
  $('map-caption').textContent = line.national
    ? 'This is a national measure; the offshore label is a map annotation, not a project location. Base costs exclude uncertainty, maintenance, and the household interest subsidy.'
    : 'Select the investment’s markers, areas, or lines for detail. Locations are indicative; new routes connect named substations schematically. Base costs exclude uncertainty and maintenance.'
  if (!atlas) return
  resetLayers(['steg23-existing', 'plan-others'])
  atlasSelect('social', 'none')
  atlasSelect('climate', 'none')
  atlas.map.invalidateSize()
  atlas.planOnly(id)
}

const tabs = Array.from(document.querySelectorAll('[data-tab]'))
function selectTab (name) {
  activeTab = name
  tabs.forEach(b => {
    const active = b.dataset.tab === name
    b.setAttribute('aria-selected', String(active))
    b.tabIndex = active ? 0 : -1
  })
  $('panel-map').hidden = name === 'risk'
  $('panel-risk').hidden = name !== 'risk'
  $('panel-map').setAttribute('aria-labelledby', `tab-${name === 'plan' ? 'plan' : 'evidence'}`)
  $('evidence-story').hidden = name !== 'evidence'
  $('decision-story').hidden = name !== 'plan'
  if (name === 'evidence') showLens(activeLens)
  if (name === 'plan') showDecision(activeDecision)
  reportHeight()
}
tabs.forEach((button, index) => {
  button.addEventListener('click', () => selectTab(button.dataset.tab))
  button.addEventListener('keydown', e => {
    let next
    if (e.key === 'ArrowRight') next = (index + 1) % tabs.length
    if (e.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length
    if (e.key === 'Home') next = 0
    if (e.key === 'End') next = tabs.length - 1
    if (next === undefined) return
    e.preventDefault()
    tabs[next].focus()
    selectTab(tabs[next].dataset.tab)
  })
})
document.querySelectorAll('[data-lens]').forEach(b => b.addEventListener('click', () => showLens(b.dataset.lens)))
$('indicator').addEventListener('change', () => {
  if (atlas) atlasSelect('social', $('indicator').value)
  $('map-label').textContent = `INS 2024 · ${$('indicator').selectedOptions[0].textContent}`
})
$('decision-select').addEventListener('change', e => showDecision(e.target.value))
for (const [id, delta] of [['decision-prev', -1], ['decision-next', 1]]) {
  $(id).addEventListener('click', () => {
    if (!study) return
    const i = study.plan.lines.findIndex(l => l.id === activeDecision)
    showDecision(study.plan.lines[(i + delta + 15) % 15].id)
  })
}
function connectAtlas () {
  atlas = $('atlas').contentWindow?.tunisiaAtlas
  if (!atlas) { $('map-status').innerHTML = 'Atlas could not load. <a href="atlas/tunisia-layered-map.html" target="_blank" rel="noopener">Open the research atlas directly ↗</a>'; return }
  $('map-status').hidden = true
  atlas.map.scrollWheelZoom.disable()
  if (reduced) atlas.map.flyToBounds = (b, options) => atlas.map.fitBounds(b, { ...options, animate: false })
  if (activeTab === 'plan') showDecision(activeDecision)
  else showLens(activeLens)
}
$('atlas').addEventListener('load', connectAtlas)
if ($('atlas').contentWindow?.tunisiaAtlas) connectAtlas()

// Small SVG charts use the saved histogram and annual quantiles; no simulation
// or chart runtime is downloaded. Numeric text and a year slider expose the data.
const svgStart = label => `<svg viewBox="0 0 460 235" role="group" aria-label="${label}">`
function drawBudget () {
  const h = study.model.hist
  const x = v => 42 + (v - 1.75) / .875 * 397
  const y = v => 192 - v / 1600 * 146
  let s = svgStart('Distribution of total public cost across 20,000 simulations')
  for (const v of [0, 500, 1000, 1500]) s += `<path d="M42 ${y(v)}H439" stroke="#e1e8e3"/><text x="34" y="${y(v) + 3}" text-anchor="end">${fmt(v)}</text>`
  s += '<text x="42" y="14">Simulations</text>'
  h.counts.forEach((count, i) => {
    const lo = h.edges[i], hi = h.edges[i + 1]
    const color = lo >= h.ceiling ? '#cb684d' : hi > h.ceiling ? '#9a8c73' : '#087d77'
    s += `<rect x="${x(lo) + 1}" y="${y(count)}" width="${x(hi) - x(lo) - 2}" height="${192 - y(count)}" fill="${color}" tabindex="0" aria-label="$${lo.toFixed(3)}–${hi.toFixed(3)} billion: ${fmt(count)} runs"><title>$${lo.toFixed(3)}–${hi.toFixed(3)} bn: ${fmt(count)} runs</title></rect>`
  })
  for (const v of [1.8, 2.0, 2.2, 2.4, 2.6]) s += `<text x="${x(v)}" y="211" text-anchor="middle">${v.toFixed(1)}</text>`
  s += `<path d="M${x(h.p80)} 38V192" stroke="#17313b" stroke-width="1.5"/><text x="${x(h.p80) - 4}" y="30" text-anchor="end">P80 · $2.191 bn</text>`
  s += `<path d="M${x(h.ceiling)} 44V192" stroke="#cb684d" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${x(h.ceiling) + 4}" y="43">Ceiling · $2.303 bn</text>`
  $('budget-chart').innerHTML = s + '</svg>'
}
function drawPayback () {
  const data = study.model.cum
  const x = v => 35 + (v - 2027) / 23 * 404
  const y = v => 193 - v / 6000 * 165
  const points = key => data.map(d => `${x(d.y)},${y(d[key])}`).join(' ')
  let s = svgStart('Cumulative spending and net gas savings, 2027 to 2050, with savings P10 to P90 range')
  for (const v of [0, 2000, 4000, 6000]) s += `<path d="M35 ${y(v)}H439" stroke="#e1e8e3"/><text x="27" y="${y(v) + 4}" text-anchor="end">${v / 1000}</text>`
  s += `<polygon points="${points('s90')} ${[...data].reverse().map(d => `${x(d.y)},${y(d.s10)}`).join(' ')}" fill="#c5e3db"/>`
  s += `<polyline points="${points('sp')}" fill="none" stroke="#17313b" stroke-width="2.2"/><polyline points="${points('s50')}" fill="none" stroke="#087d77" stroke-width="2.5"/>`
  for (const v of [2027, 2036, 2041, 2050]) s += `<text x="${x(v)}" y="212" text-anchor="middle">${v}</text>`
  s += '<text x="35" y="14">US$ bn</text><path id="year-marker" stroke="#647e76" stroke-dasharray="3 3"/><circle id="year-spend" r="4" fill="#17313b"/><circle id="year-save" r="4" fill="#087d77"/></svg>'
  $('payback-chart').innerHTML = s
  updateYear()
}
function updateYear () {
  if (!study) return
  const year = +$('year').value
  const row = study.model.cum.find(r => r.y === year)
  const x = 35 + (year - 2027) / 23 * 404
  $('year-label').textContent = year
  $('year-marker').setAttribute('d', `M${x} 27V193`)
  for (const [id, val] of [['year-spend', row.sp], ['year-save', row.s50]]) {
    $(id).setAttribute('cx', x)
    $(id).setAttribute('cy', 193 - val / 6000 * 165)
  }
  $('year-readout').innerHTML = `<strong>${year}:</strong> $${(row.s50 / 1000).toFixed(2)} bn median savings against $${(row.sp / 1000).toFixed(2)} bn spending.<br>Savings P10–P90: $${(row.s10 / 1000).toFixed(2)}–${(row.s90 / 1000).toFixed(2)} bn.`
}
function updateCut () {
  if (!study) return
  const index = +$('cut').value, c = study.cuts[index], base = study.cuts[0]
  const metrics = [
    [`$${(c.budget / 1000).toFixed(3)} bn`, 'P80 public budget', index ? `$${base.budget - c.budget} m lower` : '$112 m below ceiling'],
    [`${c.over}%`, 'Runs above the ceiling', index ? `${(base.over - c.over).toFixed(1)} percentage points lower` : 'Full plan risk'],
    [`${c.energy.toFixed(2)} TWh`, 'Clean / saved power in 2036', index ? `${(base.energy - c.energy).toFixed(2)} TWh less per year` : 'Median modeled annual output'],
    [fmt(c.homes), 'Additional homes off wood', index ? `${fmt(base.homes - c.homes)} fewer homes` : 'Median vs census trend']
  ]
  $('cut-results').innerHTML = metrics.map(([value, label, delta]) => `<div class="metric"><strong>${value}</strong><span>${label}</span><small>${delta}</small></div>`).join('')
  $('cut-note').textContent = index === 0
    ? 'Full plan is selected. Charts above show this plan. Each alternative below is a separate saved model run, not a live re-optimization.'
    : `${index >= 2 ? 'The narrower homes programme retains interior delegations with at least 75% wood heating, with Mezzouna retained. ' : ''}The charts above continue to show the full plan; these figures show the selected cut package. The cuts are cumulative.`
}
$('year').addEventListener('input', updateYear)
$('cut').addEventListener('change', updateCut)
async function loadStudy () {
  try {
    const response = await fetch('study.json')
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    study = await response.json()
    $('decision-select').innerHTML = study.plan.lines.map(l => `<option value="${l.id}">${l.id} · ${escapeHTML(l.short)}</option>`).join('')
    drawBudget()
    drawPayback()
    updateCut()
    if (activeTab === 'plan') showDecision(activeDecision)
    else $('decision-select').value = activeDecision
  } catch (error) {
    $('data-status').textContent = 'The model data could not load. Refresh to try again, or use the original presentation and atlas linked below.'
    console.error('Switch study:', error)
  }
}
loadStudy()
