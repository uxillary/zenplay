// Local axe-core analysis in an isolated browser, no telemetry/service or account.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { gameCases } from './seoCases.mjs'
import { preview } from 'vite'

const output = new URL(process.env.ZENPLAY_AUDIT_OUTPUT || '../planning/zenplay-2/evidence/free-release-final-20261212/accessibility/', import.meta.url)
await mkdir(output, { recursive: true })
const axe = await readFile(new URL('../node_modules/.tmp/zenplay-axe-4.14.1/package/axe.min.js', import.meta.url), 'utf8')
const server = process.env.ZENPLAY_AUDIT_BUILT === '1' ? await preview({ preview: { host: '127.0.0.1', port: 0 } }) : null
const browser = await openBrowser(), results = []
const origin = server ? `http://127.0.0.1:${server.httpServer.address().port}` : process.env.ZENPLAY_AUDIT_ORIGIN || 'https://playadfree.games'
const paths = ['/', ...gameCases.map(game => game.path), '/profile/', '/settings/', '/privacy/', '/discover/', '/daily/', '/collections/']
try {
  await browser.viewport(1280, 900)
  for (const path of paths) {
    await browser.navigate(origin + path)
    await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !document.body.textContent.includes('Loading game…')`)
    const game = gameCases.find(game => game.path === path)
    if (game) await browser.waitFor(`!!document.querySelector(${JSON.stringify(game.selector)})`)
    await browser.evaluate(axe)
    const result = await browser.evaluate(`axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},resultTypes:['violations','incomplete'],preload:false}).then(r=>({url:location.href,axeVersion:r.testEngine.version,violations:r.violations,incomplete:r.incomplete}))`)
    results.push({ path, ...result })
    if (path === '/daily/' && process.env.ZENPLAY_AUDIT_CAPTURE === '1') {
      await browser.viewport(390, 900)
      await browser.evaluate(`document.querySelector('.zp-daily-days')?.scrollIntoView({block:'center'})`)
      await browser.screenshot(new URL('daily-phone.png', output))
      await browser.viewport(1280, 900)
    }
    console.log(JSON.stringify({ path, violations: result.violations.map(v => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), incompleteRules: result.incomplete.length }))
  }
  await writeFile(new URL('results.json', output), JSON.stringify({ at: new Date().toISOString(), infrastructure: 'axe-core 4.14.1, isolated desktop Edge; automated WCAG 2/2.1 A/AA rule scan, not a full accessibility audit or screen-reader acceptance', paidServicesAdded: false, signedIn: false, results }, null, 2) + '\n')
  const violations = results.flatMap(r => r.violations.map(v => ({ path: r.path, id: v.id, impact: v.impact, nodes: v.nodes.map(n => ({ target: n.target, html: n.html, failureSummary: n.failureSummary })) })))
  await writeFile(new URL('summary.json', output), JSON.stringify({ at: new Date().toISOString(), pages: results.length, ruleFindings: violations.length, violations }, null, 2) + '\n')
  console.log(`Accessibility scan complete: ${results.length} pages; ${violations.length} rule/page findings`)
} finally { browser.close(); if (server) await new Promise(done => server.httpServer.close(done)) }
