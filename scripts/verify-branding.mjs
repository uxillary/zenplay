import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { gameCatalogue } from '../src/app/gameCatalogue.ts'
import { identityLinks, rootIdentity } from '../src/app/applicationIdentity.ts'

const before = process.argv.includes('--before')
const output = new URL(process.env.ZENPLAY_BRAND_EVIDENCE || '../planning/zenplay-2/evidence/branding-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = before ? await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } }) : await preview({ preview: { host: '127.0.0.1', port: 0 } })
if (before) await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, evaluate, waitFor, viewport } = browser
try {
  console.log('Checking branding /')
  await navigate(origin + '/')
  await waitFor(`document.querySelectorAll('.zp-favourite').length === 9`)
  for (const width of [1440, 390]) {
    await viewport(width, width === 390 ? 844 : 960)
    await evaluate('document.fonts.ready')
    await browser.screenshot(new URL(`${before ? 'before' : 'after'}-${width}.png`, output))
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))
  }
  if (before) process.exitCode = 0
  else {
    const assertIdentity = async identity => {
      for (const { rel, href } of identityLinks(identity)) assert.ok(await evaluate(`!!document.querySelector('link[rel="${rel}"][href="${href}"]')`), `${identity.name}: ${href}`)
      assert.equal(await evaluate(`document.querySelectorAll('link[rel="manifest"]').length`), 1)
      for (const { href } of identityLinks(identity)) assert.equal((await fetch(origin + href)).status, 200, href)
    }
    assert.equal(await evaluate(`document.querySelector('.zp-site-brand img').naturalWidth > 0`), true)
    await assertIdentity(rootIdentity)
    // Exercise actual in-app navigation so root metadata cannot leak into a game.
    await evaluate('window.__brandDocument = true')
    await browser.click('.zen-game-card--sudoku .zen-game-card__open')
    await waitFor(`location.pathname==='/games/sudoku/' && !!document.querySelector('.sudoku-board')`)
    await assertIdentity(gameCatalogue.find(game => game.id === 'sudoku').identity)
    await evaluate('history.back()')
    await waitFor(`location.pathname==='/' && !!document.querySelector('.zen-home')`)
    await assertIdentity(rootIdentity)
    assert.equal(await evaluate('window.__brandDocument'), true)
    for (const game of gameCatalogue) {
      console.log(`Checking branding ${game.target}`)
      await navigate(origin + game.target)
      await assertIdentity(game.identity)
      assert.equal(await evaluate(`!!document.querySelector('link[rel="icon"][href="${rootIdentity.icons.favicon}"]')`), false)
    }
    await navigate(origin + '/install/')
    await assertIdentity(rootIdentity)
    for (const width of [320, 390, 768, 1440]) {
      await viewport(width, 960)
      for (const mode of ['', 'dark', 'high-contrast']) {
        await evaluate(`document.documentElement.classList.remove('dark','high-contrast'); ${mode ? `document.documentElement.classList.add('${mode}')` : ''}`)
        assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), `${width}/${mode}`)
        assert.equal(await evaluate(`document.querySelector('.zp-site-brand img').naturalWidth > 0`), true)
      }
    }
    const baseline = JSON.parse(await readFile(new URL('game-icons-before.json', output), 'utf8'))
    for (const file of baseline) assert.equal(createHash('sha256').update(await readFile(file.Path)).digest('hex').toUpperCase(), file.Hash, file.Path)
    assert.deepEqual(browser.events.filter(event => event.method === 'Runtime.exceptionThrown'), [])
    await writeFile(new URL('checks.json', output), JSON.stringify({ passed: true, games: gameCatalogue.map(game => game.id), unchangedGameAssets: baseline.length, checks: ['built site logo loads', 'root favicon and install assets available', 'nine direct game identities', 'SPA game navigation and back restores branding', '320/390/768/1440 light/dark/high-contrast reflow', 'game artwork byte-for-byte preserved', 'no runtime exceptions'] }, null, 2))
    console.log('PASS branding, nine individual game identities, SPA restoration, responsive themes and unchanged game artwork')
  }
} catch (error) {
  console.error(await evaluate(`({ url: location.href, text: document.body.innerText.slice(0,600) })`).catch(() => null))
  throw error
} finally { await browser.close(); await server.close() }
