import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const before = process.argv.includes('--before')
const output = new URL(process.env.ZENPLAY_SETTINGS_EVIDENCE || '../planning/zenplay-2/evidence/settings-concise-adopted-20261216/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await openBrowser()
const { navigate, evaluate, viewport, waitFor, clickText, send } = browser
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const results = []
const topic = async value => {
  if (await evaluate(`!!document.querySelector('.zp-settings-back')`)) { await browser.click('.zp-settings-back');await waitFor(`!!document.querySelector('.zp-settings-overview')`) }
  await browser.click(`[data-settings-topic="${value}"]`)
  await waitFor(`!!document.querySelector('#settings-${value}')`)
}
const capture = async (name,full=false) => { if(process.env.ZENPLAY_TEST_CAPTURES !== '0') await browser.screenshot(new URL(name,output),full) }
const layout = async (width, scale = 1) => {
  await viewport(width, 1000)
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
  const result = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('button,a,summary,label')].filter(e=>e.checkVisibility()&&!e.classList.contains('sr-only')&&!e.closest('dialog:not([open])')&&e.scrollWidth>e.clientWidth+3).map(e=>e.textContent.slice(0,70)),small:[...document.querySelectorAll('.zp-utility-nav a,.zen-settings-panel button,.zen-toggle-row')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.width<44||r.height<44)}).map(e=>e.textContent)})`)
  assert.ok(result.scroll <= width + 1, JSON.stringify({ scale, ...result }))
  assert.deepEqual(result.clipped, [], JSON.stringify({ scale, ...result }))
  assert.deepEqual(result.small, [], JSON.stringify(result))
  results.push({ scale, ...result })
}
try {
  console.log('Opening settings')
  await navigate(`${origin}/settings/`)
  console.log('Waiting for settings controls')
  await waitFor(`!!document.querySelector('.zen-settings-panel')`)
  console.log('Capturing settings')
  await viewport(1440, 1000)
  await capture(before ? 'before-settings-1440.png' : 'settings-1440.png', true)
  if (!before) {
    for (const width of [1440, 768, 390, 320]) await layout(width)
    await viewport(390, 844)
    await capture('settings-390.png', true)
    for (const scale of [2, 4]) await layout(320, scale)
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
    await evaluate(`document.querySelector('[data-settings-topic="sound"]').focus()`)
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', text:'\r', windowsVirtualKeyCode: 13 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', windowsVirtualKeyCode: 13 })
    await waitFor(`document.activeElement.id === 'settings-sound'`)
    await topic('display')
    await clickText('Dark')
    assert.equal(await evaluate(`document.documentElement.classList.contains('dark')`), true)
    await navigate(`${origin}/settings/`)
    await waitFor(`!!document.querySelector('.zp-settings-overview')`)
    await topic('display')
    assert.equal(await evaluate(`document.documentElement.classList.contains('dark')`), true)
    await clickText('Light')
    const toggle = async label => { await evaluate(`(()=>{const row=[...document.querySelectorAll('.zen-toggle-row')].find(e=>e.querySelector('span')?.textContent===${JSON.stringify(label)});row.querySelector('input').click()})()`);await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))') }
    await toggle('High contrast')
    assert.equal(await evaluate(`document.documentElement.classList.contains('high-contrast')`), true)
    await layout(320)
    await toggle('High contrast')
    await topic('simplicity')
    await toggle('Simple Mode')
    assert.equal(await evaluate(`document.documentElement.classList.contains('simple-mode')`), true)
    await layout(320)
    await toggle('Simple Mode')
    await topic('data')
    await clickText('Clear saved games')
    await waitFor(`!!document.querySelector('dialog[open]')`)
    assert.match(await evaluate(`document.querySelector('dialog[open]').textContent`), /Daily Table and weekly journey attempts, statistics, achievements and settings will stay/)
    await clickText('Keep data')
    await waitFor(`!document.querySelector('dialog[open]')`)
    assert.equal(await evaluate(`document.activeElement.textContent`), 'Clear saved games')
    for (const label of ['Clear statistics','Reset preferences','Reset progression','Clear Daily & journey saves']) {
      await clickText(label)
      await waitFor(`!!document.querySelector('dialog[open]')`)
      assert.equal(await evaluate(`document.activeElement.textContent`),'Keep data')
      await clickText('Keep data')
      assert.equal(await evaluate(`document.activeElement.textContent`),label)
    }
    for (const value of ['interaction','solitaire','accessories','about','sound']) { await topic(value);await layout(390) }
    await topic('display')
    for (const scale of [2,4]) await layout(320,scale)
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
    await viewport(390,844)
    await browser.click('.zp-site-menu>summary')
    await capture('menu-390.png')
    await browser.click('.zp-site-menu-title button')
    await navigate(`${origin}/install/`)
    await waitFor(`!!document.querySelector('.zp-install-devices')`)
    for (const width of [1440, 390, 320]) await layout(width)
    await viewport(1440, 1000)
    assert.match(await evaluate(`document.body.textContent`), /separate saves/)
    await navigate(`${origin}/games/solitaire/`)
    await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
    await browser.click('button.zen-workspace-preferences')
    await waitFor(`!!document.querySelector('dialog[open] .zen-settings-panel')`)
    await viewport(390, 844)
    await capture('preferences-390.png')
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', windowsVirtualKeyCode: 27 })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', windowsVirtualKeyCode: 27 })
    await waitFor(`!document.querySelector('dialog[open]')`)
    assert.equal(await evaluate(`document.activeElement.classList.contains('zen-workspace-preferences')`), true)
    assert.deepEqual(browser.events.filter(event => event.method === 'Runtime.exceptionThrown'), [])
    await writeFile(new URL('checks.json', output), JSON.stringify({ results, checks: ['settings/install reflow and 44px controls', '200%/400% text', 'theme persistence', 'high contrast and Simple Mode', 'data confirmation and focus return', 'install save-separation notice', 'in-game preferences Escape/focus return', 'no runtime errors'] }, null, 2))
  }
  console.log(JSON.stringify({ before, layouts: results.length, passed: true }))
} catch (error) {
  console.error(error)
  await browser.screenshot(new URL('diagnostic.png', output)).catch(() => {})
  throw error
} finally { await browser.close(); await server.close() }
