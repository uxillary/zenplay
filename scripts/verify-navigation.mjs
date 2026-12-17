import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { pageRoutes } from '../src/app/navigation.ts'

const before = process.argv.includes('--before')
const output = new URL(process.env.ZENPLAY_NAVIGATION_EVIDENCE || '../planning/zenplay-2/evidence/navigation-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = before ? await createServer({ server: { host: '127.0.0.1', port: 0 } }) : await preview({ preview: { host: '127.0.0.1', port: 0 } })
if (before) await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const capture = name => process.env.ZENPLAY_TEST_CAPTURES === '0' ? undefined : browser.screenshot(new URL(name, output))
try {
  const { navigate, waitFor, evaluate, viewport, click, send } = browser
  await viewport(390, 844)
  if (before) {
    for (const [name, path] of [['home', '/'], ['journal', '/journal/']]) {
      await navigate(origin + path)
      await waitFor(`!!document.querySelector('[data-screen-heading]')`)
      await evaluate('document.fonts.ready')
      await browser.screenshot(new URL(`before-${name}-390.png`, output))
    }
  } else {
    const results = []
    const primary = ['Games', 'Daily Table', 'Discover']
    const menu = ['Weekly journeys', 'Profile', 'Collections', 'Achievements', 'Journal', 'Settings', 'Install & offline', 'Privacy notice', 'Payment policy', 'Support ZenPlay']
    for (const { path, navigation } of pageRoutes.filter(route => route.navigation.screen !== 'game')) {
      console.log('Checking navigation', path)
      await navigate(origin + path)
      await waitFor(`!!document.querySelector('.zp-site-header')`)
      assert.deepEqual(await evaluate(`[...document.querySelectorAll('.zp-site-primary a')].map(e=>e.textContent)`), primary, path)
      assert.deepEqual(await evaluate(`[...document.querySelectorAll('.zp-site-menu-links a')].map(e=>e.querySelector('span').textContent)`), [...primary,...menu], path)
      const current = await evaluate(`document.querySelector('.zp-site-header a[aria-current="page"]')?.getAttribute('href')`)
      if (['guide', 'article'].includes(navigation.screen)) {
        assert.equal(current, undefined, path)
        assert.equal(await evaluate(`document.querySelector('.zp-site-primary [aria-current="location"]')?.getAttribute('href')`), '/discover/', path)
      } else assert.equal(current, path, path)
      assert.equal(await evaluate(`document.querySelectorAll('.zp-site-header').length`), 1)
      assert.equal(await evaluate(`document.querySelectorAll('.zp-home-header,.zp-personal-nav,.zp-daily-nav,.zp-library-header,.zp-privacy-header,.zp-utility-header').length`), 0, path)
      results.push({ path, screen: navigation.screen })
    }
    const layout = async (width, scale = 1) => {
      await viewport(width, 900)
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      const measured = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('.zp-site-header a,.zp-site-header summary,.zp-site-menu-title button,.zp-section-nav a')].filter(e=>{const r=e.getBoundingClientRect();return e.checkVisibility()&&r.width>0&&(r.width<44||r.height<44||e.scrollWidth>e.clientWidth+2||r.left<0||r.right>innerWidth+1)}).map(e=>({text:e.textContent,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height,scroll:e.scrollWidth,client:e.clientWidth,left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right}))})`)
      assert.ok(measured.scroll <= width + 1, JSON.stringify({ width, scale, ...measured }))
      assert.deepEqual(measured.clipped, [], JSON.stringify({ width, scale, ...measured }))
    }
    for (const path of ['/', '/settings/', '/journal/', '/daily/', '/discover/', '/privacy/']) {
      await navigate(origin + path)
      for (const width of [320, 390, 768, 1440]) {
        await layout(width)
        await evaluate(`document.querySelector('.zp-site-menu').open=true`)
        await layout(width)
        await evaluate(`document.querySelector('.zp-site-menu').open=false`)
      }
    }
    await navigate(origin + '/settings/')
    await waitFor(`!!document.querySelector('.zen-settings-panel')`)
    for (const scale of [2, 4]) {
      await layout(320, scale)
      await evaluate(`document.querySelector('.zp-site-menu').open=true`)
      await layout(320, scale)
      await evaluate(`document.querySelector('.zp-site-menu').open=false`)
    }
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    await viewport(390, 844)
    await evaluate(`document.querySelector('.zp-site-menu>summary').focus()`)
    const key = async (key, code) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: code, ...(key === 'Enter' ? { text: '\r' } : {}) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code }) }
    await key('Enter', 13)
    await waitFor(`document.querySelector('.zp-site-menu').open`)
    await key('Escape', 27)
    assert.equal(await evaluate(`document.querySelector('.zp-site-menu').open`), false)
    assert.equal(await evaluate(`document.activeElement===document.querySelector('.zp-site-menu>summary')`), true)
    await click('.zp-site-menu>summary', true)
    await click('.zp-site-menu-title button', true)
    assert.equal(await evaluate(`document.activeElement===document.querySelector('.zp-site-menu>summary')`), true)
    await click('.zp-site-menu>summary', true)
    const modifier = await evaluate(`(()=>{let prevented;const anchor=document.querySelector('.zp-site-menu a[href="/journal/"]');document.addEventListener('click',e=>{prevented=e.defaultPrevented;e.preventDefault()},{once:true});anchor.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,ctrlKey:true,button:0}));return prevented})()`)
    assert.equal(modifier, false)
    await evaluate(`window.__navigationDocument=true`)
    await click('.zp-site-menu a[href="/journal/"]', true)
    await waitFor(`location.pathname==='/journal/' && !!document.querySelector('.zp-personal')`)
    assert.equal(await evaluate(`window.__navigationDocument`), true, 'site navigation stays in the application')
    assert.equal(await evaluate(`document.querySelector('.zp-site-menu').open`), false)
    await evaluate(`history.back()`)
    await waitFor(`location.pathname==='/settings/' && !!document.querySelector('.zen-settings-panel')`)
    await evaluate(`history.forward()`)
    await waitFor(`location.pathname==='/journal/' && !!document.querySelector('.zp-personal')`)
    await click('.zp-section-nav a[href="/collections/"]', true)
    await waitFor(`location.pathname==='/collections/' && !!document.querySelector('.zp-rewards')`)
    assert.equal(await evaluate(`window.__navigationDocument`), true)
    await click('.zp-site-primary a[href="/"]', true)
    await waitFor(`!!document.querySelector('.zen-home')`)
    await evaluate('document.fonts.ready')
    await capture('home-390.png')
    await click('.zp-site-menu>summary', true)
    await capture('menu-390.png')
    await click('.zp-site-brand', true)
    assert.equal(await evaluate(`document.querySelector('.zp-site-menu').open`), false, 'outside tap closes menu')
    await click('.zp-site-primary a[href="/daily/"]', true)
    await waitFor(`!!document.querySelector('.zp-daily-heading')`)
    await capture('daily-390.png')
    await navigate(origin + '/settings/')
    await viewport(1440, 1000)
    await click('.zp-site-menu>summary')
    await capture('settings-menu-1440.png')
    await navigate(origin + '/games/solitaire/')
    await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
    assert.equal(await evaluate(`document.querySelectorAll('.zp-site-header').length`), 0, 'game retains compact header')
    await click('.zen-game-help>summary')
    await waitFor(`!!document.querySelector('dialog[open] .zp-site-menu-links')`)
    assert.deepEqual(await evaluate(`[...document.querySelectorAll('dialog[open] .zp-site-menu-links a')].map(e=>e.querySelector('span').textContent)`), [...primary, ...menu])
    await click('dialog[open] .zp-site-menu-links a[href="/settings/"]')
    await waitFor(`location.pathname==='/settings/' && !!document.querySelector('.zen-settings-panel')`)
    assert.deepEqual(browser.events.filter(event => event.method === 'Runtime.exceptionThrown'), [])
    await writeFile(new URL('checks.json', output), JSON.stringify({ passed: true, routes: results, checks: ['shared labels, order and current-page state across every non-game route', '320/390/768/1440 closed and open menu reflow', '200%/400% text', '44px touch controls', 'Enter/Escape/close focus return', 'modifier click', 'touch SPA navigation and browser history', 'record-section navigation', 'outside dismissal', 'compact game header with shared links in Help', 'no runtime exceptions'] }, null, 2))
    console.log(JSON.stringify({ passed: true, routes: results.length }))
  }
} catch (error) {
  console.error(await browser.evaluate(`({url:location.href,body:document.body.innerText.slice(0,1400)})`).catch(() => null))
  console.error(browser.events.filter(event => event.method === 'Runtime.exceptionThrown'))
  await browser.screenshot(new URL('diagnostic.png', output)).catch(() => {})
  throw error
} finally { await browser.close(); await server.close() }
