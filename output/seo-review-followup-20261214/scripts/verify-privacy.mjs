import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL('../planning/zenplay-2/evidence/privacy-free-release-20261212/', import.meta.url)
await mkdir(output, { recursive: true })
const html = await readFile(new URL('../dist/privacy/index.html', import.meta.url), 'utf8')
assert.match(html, /id="privacy-title"[^>]*>Privacy notice<\/h1>/)
assert.match(html, /Adam Johnston trading as Uxillary/)
assert.match(html, /support@adamj.link/)
assert.doesNotMatch(html, /\[D[1-6]|owner-review draft|Loading Privacy|TODO|TBC/i)
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } }), browser = await openBrowser()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`, checks = []
try {
  await browser.send('Emulation.setScriptExecutionDisabled', { value: true })
  await browser.navigate(origin + '/privacy/')
  assert.equal(await browser.evaluate(`document.querySelector('h1').textContent`), 'Privacy notice')
  checks.push('Full notice is prerendered and readable without JavaScript')
  await browser.send('Emulation.setScriptExecutionDisabled', { value: false })
  for (const path of ['/', '/profile/', '/settings/', '/discover/']) {
    await browser.navigate(origin + path)
    await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !!document.querySelector('a[href="/privacy/"]')`)
    await browser.click('a[href="/privacy/"]')
    await browser.waitFor(`location.pathname==='/privacy/' && history.state?.zenplayNavigationVersion===2 && !!document.querySelector('#privacy-title')`)
  }
  checks.push('Findable links from Home, Profile, Settings and Discover open the hydrated notice')
  for (const [width, name] of [[1280, 'desktop'], [390, 'phone'], [320, null]]) {
    await browser.viewport(width, 900)
    await browser.navigate(origin + '/privacy/')
    await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !!document.querySelector('#privacy-title')`)
    assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), true)
    assert.equal(await browser.evaluate(`document.querySelectorAll('h1').length`), 1)
    assert.equal(await browser.evaluate(`[...document.querySelectorAll('.zp-privacy-contents a')].every(a=>document.getElementById(a.hash.slice(1)))`), true)
    if (name) await browser.screenshot(new URL(`privacy-${name}.png`, output))
  }
  await browser.click('a[href="#retention"]')
  assert.equal(await browser.evaluate(`location.hash==='#retention'`), true)
  await browser.evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','2')`)
  assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), true)
  checks.push('Desktop/phone/320px and enlarged-text layouts fit; section links work; two screenshots')
  await browser.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await browser.navigate(origin + '/privacy/')
  await browser.waitFor(`!!document.querySelector('#privacy-title') && history.state?.zenplayNavigationVersion===2`)
  assert.equal(await browser.evaluate(`document.body.textContent.includes('Live checkout is disabled')`), true)
  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  checks.push('Notice reopens offline with disabled-payment wording and no runtime errors')
  await writeFile(new URL('checks.json', output), JSON.stringify({ at: new Date().toISOString(), checks, screenshots: 2, paidServicesAdded: false, liveCheckoutEnabled: false, deployment: false }, null, 2) + '\n')
  console.log(`PASS privacy: ${checks.length} checks; SSR/no-JS, links, reflow, offline; two screenshots`)
} finally { browser.close(); await new Promise(done => server.httpServer.close(done)) }
