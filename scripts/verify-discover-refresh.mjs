import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL('../planning/zenplay-2/evidence/discover-refresh-20261217/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, viewport, waitFor, evaluate, send, click } = browser
const layouts = []
try {
  await navigate(origin + '/discover/')
  await waitFor(`!!document.querySelector('.zp-discover-shelf') && history.state?.zenplayNavigationVersion===2`)
  const links = await evaluate(`Array.from(document.querySelectorAll('.zp-discover-story'), a=>a.getAttribute('href'))`)
  assert.equal(links.length, 24)
  assert.equal(new Set(links).size, links.length)
  const html = await (await fetch(origin + '/discover/')).text()
  for (const link of links) assert.ok(html.includes(`href="${link}"`), `Article in initial HTML: ${link}`)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-discover-stories details[open]').length`), 0)
  for (const width of [320, 390, 768, 1440]) {
    await viewport(width, 1000)
    assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth+1`), `Reflow ${width}`)
    layouts.push({ width, overflow: false })
    if (width === 390 || width === 1440) await browser.screenshot(new URL(`${width === 390 ? 'phone' : 'desktop'}.png`, output), true)
  }
  // Native disclosure remains operable with a keyboard and exposes real links.
  await evaluate(`document.querySelector('.zp-discover-stories summary').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`document.querySelector('.zp-discover-stories details').open`)
  await click('.zp-discover-stories details a')
  await waitFor(`location.pathname !== '/discover/' && !!document.querySelector('.zp-article-body')`)
  await evaluate('history.back()')
  await waitFor(`location.pathname === '/discover/' && !!document.querySelector('.zp-discover-shelf')`)
  for (const theme of ['dark', 'high-contrast']) {
    await evaluate(`document.documentElement.classList.add(${JSON.stringify(theme)})`)
    assert.ok(await evaluate(`getComputedStyle(document.querySelector('.zp-discover-shelf')).color !== getComputedStyle(document.querySelector('.zp-discover-shelf')).backgroundColor`))
    await evaluate(`document.documentElement.classList.remove(${JSON.stringify(theme)})`)
  }
  await viewport(390, 1000)
  await evaluate(`document.documentElement.style.fontSize='32px';document.querySelectorAll('.zp-discover-stories details').forEach(e=>e.open=true)`)
  assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth+1`), 'Enlarged text and expanded shelves reflow')
  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
  assert.deepEqual(errors, [])
  await writeFile(new URL('checks.json', output), JSON.stringify({ layouts, articles: links.length, checks: ['all article links present once in initial HTML', 'collapsed shelves', 'keyboard expansion and article/Back', 'dark and high contrast tokens', '200% text with all shelves expanded'], errors }, null, 2))
  console.log('PASS Discover: 24 articles, four widths, keyboard disclosure, article/Back, themes and enlarged text')
} finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
