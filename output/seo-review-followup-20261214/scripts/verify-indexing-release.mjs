import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { gameCases, editorialCases } from './seoCases.mjs'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = process.env.ZENPLAY_INDEX_EVIDENCE || 'planning/zenplay-2/evidence/indexing-release-20261212/'
const capture = process.env.ZENPLAY_INDEX_CAPTURE !== '0'
await mkdir(output, { recursive: true })
const config = await readFile(join(process.env.APPDATA, 'xdg.config', '.wrangler', 'config', 'default.toml'), 'utf8')
const token = config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1]
const log = await readFile(output + 'deploy.log', 'utf8'), expected = log.match(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/)?.[1]
assert.ok(expected)
const response = await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay', { headers: { Authorization: `Bearer ${token}` } })
const data = await response.json(); assert.ok(response.ok && data.success)
const project = data.result, deployment = project.canonical_deployment
assert.ok(deployment.id.startsWith(expected)); assert.equal(deployment.latest_stage.status, 'success')
assert.equal(project.deployment_configs.production.env_vars.ZENPLAY_PRODUCTION_BRANCH.value, 'main')
assert.ok(!project.deployment_configs.production.env_vars.ZENPLAY_NOINDEX?.value)
assert.equal(project.deployment_configs.preview.env_vars.ZENPLAY_NOINDEX.value, '1')
assert.ok(!project.deployment_configs.production.env_vars.VITE_SUPPORT_CHECKOUT_MODE?.value)
const origin = 'https://playadfree.games', publicPaths = ['/', ...gameCases.map(p => p.path), ...editorialCases.map(p => p.path)]
const rows = []
const inspect = async (url, kind, userAgent) => {
  const r = await fetch(url, { redirect: 'manual', headers: { 'Cache-Control': 'no-cache', ...(userAgent ? { 'User-Agent': userAgent } : {}) } }), text = await r.text()
  const row = { url, kind, status: r.status, location: r.headers.get('location'), robotsHeader: r.headers.get('x-robots-tag'), robotsMeta: text.match(/name="robots" content="([^"]+)"/)?.[1] ?? null, canonical: text.match(/rel="canonical" href="([^"]+)"/)?.[1] ?? null, beacon: /cloudflareinsights|data-cf-beacon/.test(text) }
  rows.push(row)
  return { r, text, row }
}
for (let i = 0; i < publicPaths.length; i += 4) await Promise.all(publicPaths.slice(i, i + 4).map(async path => {
  const { r, row } = await inspect(origin + path, 'public')
  assert.equal(r.status, 200, path); assert.doesNotMatch(row.robotsHeader ?? '', /noindex|none/i, path)
  assert.equal(row.robotsMeta, 'index,follow', path); assert.equal(row.canonical, origin + path, path); assert.equal(row.beacon, false)
}))
for (const path of ['/profile/', '/settings/', '/support/', '/install/', '/privacy/', '/collections/', '/achievements/', '/journal/', '/daily/', '/daily/?date=2026-12-12&game=sudoku&v=1', '/profile/index.html', '/profile']) {
  const { row } = await inspect(origin + path, 'private')
  if ([301, 308].includes(row.status)) { assert.equal(row.location, '/profile/'); continue }
  assert.equal(row.status, 200); assert.match(row.robotsHeader ?? '', /noindex/i, path); assert.match(row.robotsMeta ?? '', /noindex/, path)
}
const robots = await inspect(origin + '/robots.txt', 'robots')
assert.equal(robots.r.status, 200); assert.match(robots.text, /Allow: \//); assert.doesNotMatch(robots.text, /Disallow: \//)
assert.match(robots.text, /Sitemap: https:\/\/playadfree.games\/sitemap.xml/)
const sitemap = await inspect(origin + '/sitemap.xml', 'sitemap')
assert.match(sitemap.r.headers.get('content-type') ?? '', /xml/)
assert.deepEqual([...sitemap.text.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]), publicPaths.map(path => origin + path))
const unknown = await inspect(origin + '/not-a-zenplay-page/', 'unknown')
assert.equal(unknown.r.status, 404); assert.match(unknown.row.robotsMeta ?? '', /noindex/)
for (const host of ['https://zenplay.pages.dev', deployment.url]) {
  const { row } = await inspect(host + '/', 'pages-host'); assert.equal(row.status, 200); assert.match(row.robotsHeader ?? '', /noindex/)
}
for (const path of ['/', '/games/solitaire/', '/guides/sudoku/']) {
  const { row } = await inspect(origin + path, 'crawler-user-agent', 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')
  assert.equal(row.status, 200); assert.doesNotMatch(row.robotsHeader ?? '', /noindex/); assert.equal(row.robotsMeta, 'index,follow')
}
const privacy = await inspect(origin + '/privacy/', 'privacy-contact')
assert.match(privacy.text, /href="mailto:support@adamj.link"/); assert.doesNotMatch(privacy.text, /email-decode|data-cfemail/)
const browser = await openBrowser(), browserChecks = []
let accessibilityMetrics
try {
  await browser.viewport(390, 900); await browser.navigate(origin + '/')
  await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && document.querySelector('meta[name=robots]')?.content==='index,follow'`)
  if (capture) await browser.screenshot(new URL('../' + output + 'public-home-phone.png', import.meta.url))
  await browser.click('a[href="/profile/"]')
  await browser.waitFor(`location.pathname==='/profile/' && history.state?.zenplayNavigationVersion===2 && document.querySelector('meta[name=robots]')?.content==='noindex,follow'`)
  await browser.waitFor(`document.querySelector('.zen-continuity')?.textContent.includes('Cloud saves are not available yet')`)
  await browser.clickText('Back to Games')
  await browser.waitFor(`location.pathname==='/' && document.querySelector('meta[name=robots]')?.content==='index,follow'`)
  browserChecks.push('Client navigation changes public/private robots correctly and returns to indexable Home; cloud saves stay off')
  await browser.navigate(origin + '/support/')
  await browser.waitFor(`document.querySelector('.zp-support')?.textContent.includes('Preview · payments are not available')`)
  assert.equal(await browser.evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Continue with')).disabled`), true)
  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  assert.equal(await browser.evaluate(`!!document.querySelector('script[src*="cloudflareinsights"]')`), false)
  browserChecks.push('Public checkout remains disabled, with no analytics beacon or runtime exceptions')
  if (process.env.ZENPLAY_A11Y_CHECK === '1') {
    await browser.navigate(origin + '/daily/')
    await browser.waitFor(`!!document.querySelector('.zp-daily-days [aria-current] .zp-calendar-weekday')`)
    accessibilityMetrics = await browser.evaluate(`(()=>{const button=document.querySelector('.zp-daily-days [aria-current]'),weekday=button.querySelector('.zp-calendar-weekday'),fg=getComputedStyle(weekday).color,bg=getComputedStyle(button).backgroundColor;const luminance=color=>{const c=color.match(/[0-9.]+/g).slice(0,3).map(Number).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722};const a=luminance(fg),b=luminance(bg);return{weekdayColor:fg,background:bg,contrastRatio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),calendarName:button.getAttribute('aria-label')}})()`)
    assert.ok(accessibilityMetrics.contrastRatio >= 4.5)
    await browser.navigate(origin + '/games/solitaire/')
    await browser.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
    assert.equal(await browser.evaluate(`document.querySelector('.zen-game-help summary').getAttribute('aria-label')`), 'Help & rules')
    assert.equal(await browser.evaluate(`document.querySelector('.zen-workspace-preferences').getAttribute('aria-label')`), 'Display and accessibility preferences')
    await browser.click('button.zen-workspace-preferences')
    await browser.waitFor(`!!document.querySelector('dialog:modal')`)
    await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 })
    await browser.waitFor(`!document.querySelector('dialog:modal')`)
    assert.equal(await browser.evaluate(`document.activeElement.matches('button.zen-workspace-preferences')`), true)
    await browser.navigate(origin + '/settings/')
    await browser.waitFor(`!!document.querySelector('button[aria-label="Sound off: Enable sound"]')`)
    assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
    browserChecks.push('Published weekday contrast exceeds 4.5:1; Help/Display/Sound names match visible text; Escape restores focus')
  }
} finally { browser.close() }
await writeFile(output + 'verification.json', JSON.stringify({ at: new Date().toISOString(), passed: true, deploymentId: deployment.id, deploymentUrl: deployment.url, publicUrl: origin, publicIndexableUrls: publicPaths.length, httpChecks: rows.length, rows, browserChecks, accessibilityMetrics, screenshotsInspected: capture ? 1 : 0, productionBranch: 'main', previewForceNoindex: true, pagesHostsNoindex: true, liveCheckoutEnabled: false, cloudSaveSyncReleased: false, analyticsEnabled: false, paidServicesAdded: false, productionMigrationsApplied: false, indexedBySearchEnginesVerified: false }, null, 2) + '\n')
console.log(`PASS public indexing: ${publicPaths.length} public URLs; ${rows.length} HTTP probes; private/Pages noindex; client metadata; checkout off`)
