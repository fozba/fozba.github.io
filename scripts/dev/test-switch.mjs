// Protect the exported research evidence and the guide's asset links.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const dir = path.join(root, 'static/portfolio/switch')
const study = JSON.parse(fs.readFileSync(path.join(dir, 'study.json'), 'utf8'))
const { plan, model, cuts, decisions } = study
assert.equal(plan.lines.length, 15)
assert.equal(new Set(plan.lines.map(l => l.id)).size, 15)
assert.deepEqual(decisions.map(d => d.id), plan.lines.map(l => l.id))
assert.equal(plan.lines.reduce((s, l) => s + l.cost, 0), 1694, 'Base 2026 investment cost must stay distinct from P80 public cost')
assert.equal(model.hist.counts.reduce((a, b) => a + b, 0), model.hist.n)
assert.equal(model.hist.n, 20000)
assert.equal(model.hist.edges.length, model.hist.counts.length + 1)
assert.equal(model.hist.p80, 2.191)
assert.equal(model.hist.ceiling, 2.303)
assert.equal(model.hist.under, .951)
assert.equal(model.cum.length, 24)
for (let i = 0; i < model.cum.length; i++) {
  const row = model.cum[i]
  assert.equal(row.y, 2027 + i)
  assert(row.s10 <= row.s50 && row.s50 <= row.s90)
}
assert.equal(model.cum.find(r => r.s50 >= r.sp).y, 2041)
assert.deepEqual(cuts.map(c => c.budget), [2191, 2169, 2093, 1969])
assert.deepEqual(cuts.map(c => c.homes), [92001, 92001, 74631, 74631])
assert.equal(cuts[0].over, +(100 * (1 - model.hist.under)).toFixed(1))
const context = { window: {} }
vm.runInNewContext(fs.readFileSync(path.join(dir, 'atlas/data/plan-lines.js'), 'utf8'), context)
assert.deepEqual(JSON.parse(JSON.stringify(context.window.TUNISIA_PLAN)), plan, 'Guide and full atlas must use the same finals figures')
for (const file of ['index.html', 'atlas/tunisia-layered-map.html', 'presentation/deck.html']) {
  const html = fs.readFileSync(path.join(dir, file), 'utf8')
  for (const match of html.matchAll(/(?:src|href)="([^"<>]+)"/g)) {
    const url = match[1].split(/[?#]/)[0]
    if (!url || /^(https?:|data:|mailto:)/.test(url) || url.includes("'") || url.includes('${')) continue
    const target = url.startsWith('/') ? path.join(root, 'static', url) : path.resolve(dir, path.dirname(file), url)
    assert(fs.existsSync(target), `Broken ${file} link: ${url}`)
  }
}
console.log('Switch evidence checks passed: 15 reconciled decisions, 20,000 draws, 24 annual quantiles, 4 tested cut packages, and artifact links.')
