import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const before = process.argv.includes('--before')
const output = new URL(process.env.ZENPLAY_HOME_EVIDENCE || '../planning/zenplay-2/evidence/home-refresh-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await createServer({ cacheDir: 'node_modules/.tmp/home-refresh-vite', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
await server.listen()
const browser = await openBrowser()
const { evaluate, viewport, navigate, waitFor } = browser
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const layouts = []
try {
  await navigate(origin)
  await waitFor(`document.querySelectorAll('.zp-favourite').length === 8`)
  for (const width of before ? [1440, 390] : [1440, 768, 390, 320]) {
    await viewport(width, width < 768 ? 844 : 1000)
    await evaluate(`document.fonts.ready`)
    if (width === 1440 || width === 390) await browser.screenshot(new URL(`${before ? 'before' : 'after'}-${width}.png`, output), true)
    const layout = await evaluate(`({width:innerWidth,scroll:document.documentElement.scrollWidth,cards:document.querySelectorAll('.zen-game-card').length,small:[...document.querySelectorAll('.zp-favourite,.zp-site-header a,.zp-site-header summary,.zp-hero-actions a,.zp-shelf-start,.zp-daily-entry__link')].filter(e=>{const r=e.getBoundingClientRect();return e.checkVisibility()&&r.width>0&&(r.width<44||r.height<44)}).map(e=>e.textContent)})`)
    assert.ok(layout.scroll <= width + 1, JSON.stringify(layout))
    assert.equal(layout.cards, 8)
    assert.deepEqual(layout.small, [])
    layouts.push(layout)
  }
  if (!before) {
    for (const mode of ['dark', 'high-contrast']) {
      await evaluate(`document.documentElement.classList.add(${JSON.stringify(mode)})`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth + 1`))
      await evaluate(`document.documentElement.classList.remove(${JSON.stringify(mode)})`)
    }
    for (const scale of [2, 4]) {
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale', '${scale}')`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth + 1`), `text scale ${scale}`)
    }
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
    await browser.click('.zen-game-card--sudoku .zp-favourite')
    assert.equal(await evaluate(`document.querySelector('.zen-game-card--sudoku .zp-favourite').getAttribute('aria-pressed')`), 'true')
    await navigate(origin)
    await waitFor(`document.querySelector('.zen-game-card--sudoku .zp-favourite')?.getAttribute('aria-pressed') === 'true'`)
    await browser.click('.zen-game-card--sudoku .zen-game-card__open')
    await waitFor(`!!document.querySelector('.sudoku-board')`)
    await navigate(origin)
    await waitFor(`!!document.querySelector('.zp-resume-game')`)
    assert.match(await evaluate(`document.querySelector('.zp-resume-game').textContent`), /Continue Sudoku/)
    assert.equal(await evaluate(`document.querySelector('.zp-hero-actions .zp-primary-link').getAttribute('href')`), '/games/sudoku/')
    await browser.click('.zp-hero-actions .zp-primary-link')
    await waitFor(`!!document.querySelector('.sudoku-board')`)
    assert.equal(await evaluate(`location.pathname`), '/games/sudoku/', 'hero resumes the saved game')
    await navigate(origin)
    await waitFor(`!!document.querySelector('.zp-resume-game')`)
    await viewport(1440, 1000)
    await browser.screenshot(new URL('returning-1440.png', output), true)
    await viewport(390, 844)
    await browser.click('.zp-site-menu>summary')
    await browser.screenshot(new URL('menu-390.png', output))
    assert.deepEqual(browser.events.filter(event => event.method === 'Runtime.exceptionThrown'), [])
    await writeFile(new URL('checks.json', output), JSON.stringify({ layouts, checks: ['8 game links and 44px controls', 'responsive 320–1440', 'dark and high contrast', '200% and 400% text', 'persistent favourite', 'launch and resume Sudoku from the hero', 'fresh and returning composition with shared menu', 'no runtime exceptions'] }, null, 2))
  }
  console.log(JSON.stringify({ phase: before ? 'before' : 'after', layouts }))
} catch (error) {
  console.error(await evaluate(`({body:document.body.textContent.slice(0,700),url:location.href})`))
  console.error(JSON.stringify(browser.events.filter(event => ['Runtime.exceptionThrown', 'Log.entryAdded'].includes(event.method)).slice(-3)))
  throw error
} finally {
  await browser.close()
  await server.close()
}
