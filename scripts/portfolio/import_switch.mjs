// Import the team's final artifacts without executing the Python model or changing its sources.
// Usage: .tools/bin/node scripts/portfolio/import_switch.mjs /path/to/switch_competition
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const source = process.argv[2]
assert(source, 'Supply the competition folder')
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const out = path.join(root, 'static/portfolio/switch')
const final = path.join(source, 'output/final/199_JouleInitiative_R4_FinalDeck')
fs.mkdirSync(out, { recursive: true })
const read = p => fs.readFileSync(p, 'utf8')
function readData(file, name) {
  const context = { window: {} }
  vm.runInNewContext(read(file), context, { timeout: 1000 })
  return JSON.parse(JSON.stringify(context.window[name]))
}
const plan = readData(path.join(final, 'atlas/data/plan-lines.js'), 'TUNISIA_PLAN')
const qa = readData(path.join(final, 'assets/qa.js'), 'QA')
const model = readData(path.join(final, 'assets/r4.js'), 'R4')
assert.equal(plan.lines.length, 15)
assert.equal(plan.lines.reduce((s, l) => s + l.cost, 0), 1694)
assert.equal(model.hist.counts.reduce((a, b) => a + b, 0), 20000)
assert.equal(model.hist.p80, 2.191)

// The atlas geometry is from November 5. Reconcile its reported outputs to the
// locked R4 numbers, revised through December 3, without claiming new geometry.
const results = { L2: '0.16 TWh/yr saved', L5: '+0.56 TWh/yr of state wind (mean)', L6: '1.08 TWh/yr', L8: '250 MW / 750 MWh; no headline energy credit' }
for (const line of plan.lines) {
  if (results[line.id]) line.result = results[line.id]
  if (line.id === 'L11') line.note = 'Base cost excludes the additional US$26 m median interest subsidy included in the final public budget.'
}
plan.barter.find(b => b.id === 'IT-out').label = 'Tunisia → Italy: 0.65 MWh per MWh, in separate spring/autumn evening hours (≈65 GWh/yr)'
plan.meta.source = 'Finals plan and locked R4 model (revised through 3 Dec 2026); geometry from the 5 Nov research atlas.'
const numbers = read(path.join(source, 'research/round2_evidence/model/round4_final/round4_final_numbers.md'))
const cutSection = numbers.split('## 6. Order of cuts')[1].split('## 7.')[0]
const cuts = cutSection.split('\n').filter(l => /^\| (Plan|[123]\.)/.test(l)).map(l => {
  const c = l.split('|').slice(1, -1).map(x => x.trim())
  return { label: c[0], budget: +c[1].replaceAll(',', ''), over: parseFloat(c[2]), headroom: +c[3], energy: +c[4], gas: +c[5], homes: +c[6].replaceAll(',', '') }
})
assert.equal(cuts.length, 4)
fs.writeFileSync(path.join(out, 'study.json'), JSON.stringify({ plan, model, cuts, decisions: qa.items.filter(q => q.g === 'lines') }))

fs.cpSync(path.join(final, 'atlas'), path.join(out, 'atlas'), { recursive: true })
fs.writeFileSync(path.join(out, 'atlas/data/plan-lines.js'), `window.TUNISIA_PLAN=${JSON.stringify(plan)};\n`)
let atlas = read(path.join(out, 'atlas/tunisia-layered-map.html'))
atlas = atlas.replace(/ · Previous versions:.*?<\/p>/, '</p>')
atlas = atlas.replace("setLayer('footprints',true);", "// Building footprints are omitted from this published edition.\n  setLayer('footprints',false);")
atlas = atlas.replace(/<label[^>]*>[^\n]*data-layer="footprints"[^\n]*<\/label>/g, '')
atlas = atlas.replace('Lines, costs (base, constant 2026 US$ million) and dates are those of our Round 2 plan (Table 3).', 'Geometry is from the November 2026 research atlas; plan outputs are reconciled to the final Round 4 model. Costs here are base costs in constant 2026 US$ million, before uncertainty, maintenance and the household interest subsidy.')
atlas = atlas.replace("row('2036 result (median)',ln.result)", "row('2036 result (modeled)',ln.result)")
atlas = atlas.replace('evidence atlas · v4', 'research atlas · finals edition')
atlas = atlas.replace('<div class="btnrow">', '<p style="margin-top:8px">Building-footprint tiles are omitted from this web edition. Census and target-area layers remain available.</p><div class="btnrow">')
// Preserve the original, downloadable data and method references rather than shipping broken links.
fs.mkdirSync(path.join(out, 'atlas/sources'), { recursive: true })
for (const ref of [...new Set([...atlas.matchAll(/href="(\.\.\/\.\.\/[^"?#]+)"/g)].map(m => m[1]))]) {
  const original = path.resolve(source, 'visualizations/output/interactive', ref)
  assert(fs.existsSync(original), `Missing atlas reference ${original}`)
  const name = path.basename(original)
  fs.copyFileSync(original, path.join(out, 'atlas/sources', name))
  atlas = atlas.replaceAll(ref, `sources/${name}`)
}
atlas = atlas.replace('</head>', '<link rel="stylesheet" href="../atlas-embed.css">\n<script>if(new URLSearchParams(location.search).has("embed"))document.documentElement.classList.add("embedded");</script>\n</head>')
fs.writeFileSync(path.join(out, 'atlas/tunisia-layered-map.html'), atlas)

// Retain the actual animated final deck and its Q&A; share the same atlas.
const presentation = path.join(out, 'presentation')
fs.mkdirSync(presentation, { recursive: true })
for (const name of ['deck.html', 'deck.js', 'deck_steps.js', 'deck_qa.js', 'deck_qa_ill.js']) {
  let text = read(path.join(final, name))
  text = text.replaceAll("'atlas/tunisia-layered-map.html'", "'../atlas/tunisia-layered-map.html'")
  fs.writeFileSync(path.join(presentation, name), text)
}
fs.cpSync(path.join(final, 'assets'), path.join(presentation, 'assets'), { recursive: true })
console.log('Imported 15 decisions, 20,000-run distribution, 24 annual results, 4 tested budget cases, research atlas, and final animated deck.')
