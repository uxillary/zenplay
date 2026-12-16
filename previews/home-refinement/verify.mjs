import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { preview } from 'vite'
import config from './vite.config.mjs'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'

const expected = JSON.parse(await readFile(new URL('./baseline-hashes.json',import.meta.url),'utf8'))
// Owner approved adoption in PublicShell/main; the comparison now keeps a frozen baseline.
for(const [file,hash] of Object.entries(expected)) {
  if(['src/seo/PublicShell.tsx','src/main.tsx','src/app/App.tsx'].includes(file))continue
  assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'),hash,`${file} must remain untouched`)
}
assert.equal(createHash('sha256').update(await readFile(new URL('./OriginalHomePage.tsx',import.meta.url))).digest('hex'),(await readFile(new URL('./original-homepage.sha256',import.meta.url),'utf8')).trim(),'Frozen original homepage must be preserved')
const server = await preview({...config,configFile:false,preview:{host:'127.0.0.1',port:0,strictPort:false}})
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const output = new URL('../../planning/zenplay-2/evidence/home-refinement-retained-preview-20261215/',import.meta.url)
await mkdir(output,{recursive:true})
const b = await openBrowser()
const measurements = []
const version = async proposed => { await b.click(`.hp-version-controls button:nth-child(${proposed?2:1})`); await b.waitFor(`!!document.querySelector('[data-comparison-view="${proposed?'proposed':'current'}"]')`) }
const ready = () => b.waitFor(`!!document.querySelector('.zen-home')&&[...document.images].every(image=>image.complete&&image.naturalWidth>0)`)
const capture = async name => {
  const requested = process.env.ZENPLAY_TEST_CAPTURES
  if(requested==='0'||(requested&&requested!=='all'&&!requested.split(',').includes(name)))return
  await b.evaluate('document.fonts.ready');await b.screenshot(new URL(name+'.png',output),true)
}
try {
  const response = await fetch(origin+'/previews/home-refinement/')
  assert.match(response.headers.get('x-robots-tag'),/noindex/)
  await b.viewport(1280,900)
  await b.navigate(origin+'/previews/home-refinement/?view=current')
  await ready()
  await capture('current-desktop')
  for(const width of [1280,768,390,320]) {
    await b.viewport(width,900)
    for(const proposed of [false,true]) {
      await version(proposed)
      const layout = await b.evaluate(`(()=>{const cards=[...document.querySelectorAll('.zen-game-library>article')],rows={};for(const card of cards){const y=Math.round(card.getBoundingClientRect().top);rows[y]=(rows[y]||0)+1}return {width:innerWidth,page:document.documentElement.scrollWidth,rows:Object.values(rows),cards:cards.map(e=>({name:e.querySelector('h3').textContent,x:e.getBoundingClientRect().x,right:e.getBoundingClientRect().right})),starters:!!document.querySelector('.hp-starting-choices')}})()`)
      assert.equal(layout.cards.length,9)
      assert.deepEqual(layout.cards.map(c=>c.name),['Solitaire','FreeCell','Sudoku','Mahjong','Pairs','Word Search','Fifteen Puzzle','Noughts & Crosses','Flags'])
      assert.ok(layout.page<=width+1,JSON.stringify({proposed,...layout}))
      assert.ok(layout.cards.every(c=>c.x>=0&&c.right<=width+1))
      assert.equal(layout.starters,proposed)
      if(width===1280) {
        assert.deepEqual(layout.rows,proposed?[3,3,3]:[4,4,1])
        assert.ok(await b.evaluate(`document.querySelector('.zp-mini-freecell').getBoundingClientRect().width>=120`),'FreeCell illustration styles must be included')
        assert.ok(await b.evaluate(`document.querySelector('.zp-reward-preview').getBoundingClientRect().height>=60`),'Collection illustration styles must be included')
      }
      measurements.push({proposed,...layout})
    }
  }
  await b.viewport(1280,900);await version(true);await b.evaluate('scrollTo(0,0)')
  await capture('proposed-desktop')
  await b.viewport(390,844);await b.evaluate('scrollTo(0,0)');await capture('proposed-phone')
  await b.viewport(1280,900)
  await b.click('.zen-game-card--sudoku .zp-favourite')
  assert.equal(await b.evaluate(`document.querySelector('.zen-game-card--sudoku .zp-favourite').getAttribute('aria-pressed')`),'true')
  await version(false)
  assert.equal(await b.evaluate(`document.querySelector('.zen-game-card--sudoku .zp-favourite').getAttribute('aria-pressed')`),'true')
  await b.navigate(origin+'/previews/home-refinement/?visitor=returning')
  await ready()
  assert.match(await b.evaluate(`document.querySelector('.zp-hero-actions .zp-primary-link').textContent`),/Continue Sudoku/)
  assert.equal(await b.evaluate(`document.querySelectorAll('.zp-resume-game').length`),2)
  assert.equal(await b.evaluate(`!!document.querySelector('.hp-starting-choices')`),false)
  await capture('proposed-returning')
  await b.click('.hp-theme-toggle')
  for(const width of [390,1280]) {
    await b.viewport(width,900)
    assert.equal(await b.evaluate('document.documentElement.classList.contains("dark")'),true)
    assert.ok(await b.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))
  }
  await b.click('.zen-game-card--sudoku .zen-game-card__open')
  assert.match(await b.evaluate(`document.querySelector('.hp-preview-notice').textContent`),/Navigation is paused/)
  assert.equal(await b.evaluate('localStorage.length'),0)
  assert.equal(await b.evaluate('sessionStorage.length'),0)
  assert.equal(await b.evaluate('indexedDB.databases().then(items=>items.length)'),0)
  assert.equal(await b.evaluate('navigator.serviceWorker.getRegistrations().then(items=>items.length)'),0)
  await b.navigate(origin+'/previews/home-refinement/')
  await ready()
  assert.equal(await b.evaluate(`document.querySelector('.zen-game-card--sudoku .zp-favourite').getAttribute('aria-pressed')`),'false')
  assert.deepEqual(b.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
  await writeFile(new URL('checks.json',output),JSON.stringify({at:new Date().toISOString(),protectedBaselineFilesUnchanged:true,frozenOriginalPreserved:true,measurements,checks:['Both versions retain all nine games in the same order','Desktop original 4/4/1 versus approved 3/3/3','Responsive 320/390/768/1280 and dark theme','Sample favourites persist between comparison views, reset on refresh','Returning player has two sample saves and correct primary Continue','No local/session storage, IndexedDB, service worker or runtime exceptions']},null,2))
  console.log('PASS homepage comparison, source preservation, eight layouts, sample states and no persistent writes')
} finally { await b.close();await server.close() }
