// Browser regression checks. Requires Playwright and a running local site.
// BASE_URL defaults to http://localhost:1313; BROWSER_EXECUTABLE and
// PLAYWRIGHT_MODULE can select an existing browser/tool installation.
const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = process.env.BASE_URL || 'http://localhost:1313'

async function run () {
  const browser = await chromium.launch({ headless: true, ...(process.env.BROWSER_EXECUTABLE ? { executablePath: process.env.BROWSER_EXECUTABLE } : {}) })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    // Deep links must also work when optional plotting/CDN assets are offline.
    await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort())
    await page.goto(`${base}/portfolio/`)
    const projects = await page.locator('.project-card').evaluateAll(nodes => nodes.map(n => ({ id: n.id, slide: n.closest('.slide').id })))
    async function checkProject (project) {
      // Include native fragment scrolling and scroll anchoring after layout.
      await page.waitForTimeout(250)
      await page.waitForFunction(({ id, slide }) => {
        const heading = document.querySelector(`#${id} h3`)
        const section = document.getElementById(slide)
        const header = document.querySelector('.context-header').getBoundingClientRect()
        const box = heading.getBoundingClientRect()
        return !section.inert && document.activeElement === heading && box.top >= header.bottom && box.top < header.bottom + 60 && box.left >= 0 && box.right <= innerWidth
      }, project, { timeout: 10000 }).catch(async error => {
        console.error('Failed project position:', await page.evaluate(id => {
          const h = document.querySelector(`#${id} h3`)
          return { id, slideTop: h.closest('.slide').getBoundingClientRect().top, bodyScroll: document.body.scrollTop, windowScroll: scrollY, hash: location.hash, top: h.getBoundingClientRect().top, left: h.getBoundingClientRect().left, right: h.getBoundingClientRect().right, focused: document.activeElement === h, inert: h.closest('.slide').inert, header: document.querySelector('.context-header').getBoundingClientRect().bottom }
        }, project.id))
        throw error
      })
      assert.equal(new URL(page.url()).hash, '#' + project.id)
    }
    for (const project of projects) {
      // A unique query forces a fresh document, as when opening a shared URL.
      await page.goto(`${base}/portfolio/?link-test=${project.id}#${project.id}`)
      await checkProject(project)
    }
    for (const hash of ['slide-0', 'slide-1', 'slide-2', 'slide-3', 'slide-4', 'act-2']) {
      await page.goto(`${base}/portfolio/#${hash}`)
      const index = Number(hash.split('-')[1])
      await page.waitForFunction(i => !document.getElementById(`slide-${i}`).inert && document.querySelector('#load-panel').classList.contains('is-complete'), index)
      assert.equal(new URL(page.url()).hash, '#' + hash)
    }
    await page.goto(`${base}/portfolio/#project-sierra`)
    await checkProject(projects.find(p => p.id === 'project-sierra'))
    // Same-slide links, cross-slide links, and history traversal.
    await page.evaluate(() => { location.hash = 'project-dcism' })
    await checkProject(projects.find(p => p.id === 'project-dcism'))
    await page.evaluate(() => { location.hash = 'project-basin' })
    await checkProject(projects.find(p => p.id === 'project-basin'))
    await page.goBack()
    await checkProject(projects.find(p => p.id === 'project-dcism'))
    await page.goForward()
    await checkProject(projects.find(p => p.id === 'project-basin'))
    await page.setViewportSize({ width: 390, height: 844 })
    for (const id of ['project-switch', 'project-sierra', 'project-hackathon']) {
      await page.goto(`${base}/portfolio/#${id}`)
      await checkProject(projects.find(p => p.id === id))
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto(`${base}/portfolio/#project-sierra`)
    await checkProject(projects.find(p => p.id === 'project-sierra'))
    // If a second hash arrives during an animated slide transition, it wins.
    await page.evaluate(() => { location.hash = 'project-basin' })
    await page.waitForTimeout(80)
    await page.evaluate(() => { location.hash = 'project-forge' })
    await checkProject(projects.find(p => p.id === 'project-forge'))
    for (const hash of ['project-missing', '%E0%A4%A']) {
      await page.goto(`${base}/portfolio/#${hash}`)
      await page.waitForFunction(() => document.querySelector('#load-panel').classList.contains('is-complete'))
      assert.equal(await page.locator('#slide-0').evaluate(n => n.inert), false)
    }
    assert.deepEqual(errors, [])
    console.log(`Portfolio links passed: ${projects.length} project URLs, slide/act compatibility, hash changes, history, mobile, animated transitions, and malformed links.`)
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
