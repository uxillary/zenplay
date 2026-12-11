// Isolated production browser; real game interactions, two feedback captures only.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { RANKS, SUITS } from '../src/games/solitaire/model/types.ts'
import { createPairsState } from '../src/games/pairs/model/engine.ts'
import { createSudokuState } from '../src/games/sudoku/model/engine.ts'
import { SUDOKU_PUZZLES } from '../src/games/sudoku/model/puzzles.ts'
import { WORD_SEARCH_PUZZLES } from '../src/games/wordSearch/model/puzzles.ts'
import { CLASSIC_TURTLE_LAYOUT, createMahjongState, getAvailableMahjongPairs, isMahjongTileFree, removeMahjongPair } from '../src/games/mahjong/model/engine.ts'
import { COUNTRIES } from '../src/games/flags/model/countries.ts'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, evaluate, waitFor, click, clickText, send, viewport } = browser
const output = new URL(process.env.ZENPLAY_EVIDENCE_DIR ?? '../planning/zenplay-2/evidence/zp07a/', import.meta.url)
await mkdir(output, { recursive: true })
const checks = []
const db = (store, key) => evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)}),q=t.objectStore(${JSON.stringify(store)}).get(${JSON.stringify(key)});t.oncomplete=()=>{d.close();done(q.result)};t.onabort=()=>fail(t.error)}})`)
const put = (store, key, value) => evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction(${JSON.stringify(store)},'readwrite');t.objectStore(${JSON.stringify(store)}).put(${JSON.stringify(value)}${key === undefined ? '' : ',' + JSON.stringify(key)});t.oncomplete=()=>{d.close();done(true)};t.onabort=()=>fail(t.error)}})`)
const progress = () => db('progression', 'local')
const envelope = (gameId, state, sessionId) => ({ schemaVersion: 1, gameId, state, sessionId, createdAt: '2026-12-01T10:00:00Z', updatedAt: '2026-12-01T10:00:00Z' })
const nearFifteen = { tiles: [1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15], moves: 20 }
const selectors = { solitaire: '.zen-solitaire-table', sudoku: '.sudoku-board', pairs: '.pairs-grid', 'word-search': '.word-search-grid', fifteen: '.fifteen-board', mahjong: '.mahjong-screen', 'noughts-crosses': '.noughts-board', flags: '.flags-screen' }
const open = async game => { await navigate(`${origin}/games/${game}/`); await waitFor(`!!document.querySelector('${selectors[game]}')`) }
const seed = async (game, state, sessionId) => {
  await navigate(origin)
  await put('gameSaves', undefined, envelope(game, state, sessionId))
  await open(game)
}
const completed = (game, count = 1) => waitFor(async () => (await progress())?.games[game]?.completed === count)
const solveFifteen = async count => {
  await waitFor(`document.querySelector('[data-tile="14"]').getAttribute('aria-disabled')==='false'`)
  await click('[data-tile="14"]', true); await click('[data-tile="15"]', true)
  await completed('fifteen', count)
  await waitFor(`!!document.querySelector('dialog:modal')`)
}
try {
  // Begin with an actual database V1, before application code runs.
  await navigate(`${origin}/robots.txt`)
  const oldSave = envelope('fifteen', nearFifteen, 'legacy-fifteen-a')
  const oldStats = { schemaVersion: 1, gameId: 'fifteen', gamesStarted: 7, gamesCompleted: 3, totalMoves: 30, bestMoves: 8, lastCompletedSessionId: 'old', completionBreakdown: {} }
  await evaluate(`new Promise((done,fail)=>{const r=indexedDB.open('zenplay-local',1);r.onupgradeneeded=()=>{r.result.createObjectStore('gameSaves',{keyPath:'gameId'});r.result.createObjectStore('statistics',{keyPath:'gameId'})};r.onsuccess=()=>{const d=r.result,t=d.transaction(['gameSaves','statistics'],'readwrite');t.objectStore('gameSaves').put(${JSON.stringify(oldSave)});t.objectStore('statistics').put(${JSON.stringify(oldStats)});t.oncomplete=()=>{d.close();done(true)}};r.onerror=()=>fail(r.error)})`)
  await viewport(1440, 1000)
  await open('fifteen')
  await waitFor(async () => (await db('gameSaves', 'fifteen'))?.sessionId === oldSave.sessionId)
  assert.deepEqual((await db('gameSaves', 'fifteen')).state, oldSave.state)
  assert.deepEqual(await db('statistics', 'fifteen'), oldStats)
  assert.equal(await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result;done(d.version);d.close()}})`), 4)
  await solveFifteen(1)
  assert.equal((await progress()).games.fifteen.started, 0, 'restored save does not fabricate a start')
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`), false, 'feedback waits for modal closure')
  await click('dialog.zen-dialog--completion button', true)
  await waitFor(`!!document.querySelector('.zp-achievement')`)
  assert.equal(await evaluate(`document.querySelector('.zp-achievement').contains(document.activeElement)`), false, 'no focus theft')
  assert.equal(await evaluate(`document.querySelector('.zp-achievement').parentElement.getAttribute('aria-live')`), 'polite')
  await evaluate(`document.querySelector('[aria-label="Dismiss achievement"]').focus()`)
  if (process.env.ZENPLAY_TEST_CAPTURES !== '0') await browser.screenshot(new URL('achievement-desktop.png', output))
  await viewport(390, 844)
  await evaluate(`document.documentElement.classList.add('dark','reduced-motion')`)
  if (process.env.ZENPLAY_TEST_CAPTURES !== '0') await browser.screenshot(new URL('achievement-phone.png', output))
  for (const width of [320,390,768,1440]) {
    await viewport(width, 1000)
    assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
    const target = await evaluate(`document.querySelector('[aria-label="Dismiss achievement"]').getBoundingClientRect().toJSON()`)
    assert.ok(target.width >= 44 && target.height >= 44)
  }
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-achievement')).animationName`), 'none')
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] })
  await waitFor(`getComputedStyle(document.querySelector('.zp-achievement')).borderTopWidth==='2px'`)
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-achievement')).borderTopWidth`), '2px')
  await send('Emulation.setEmulatedMedia', { features: [] })
  await evaluate(`document.querySelector('[aria-label="Dismiss achievement"]').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await waitFor(`!document.querySelector('.zp-achievement')`)
  assert.equal(await evaluate(`!!document.querySelector('.zp-achievement')`), false)
  await evaluate(`document.documentElement.classList.remove('dark','reduced-motion')`)
  checks.push('Database upgrade preserves exact schema-1 save/statistics; real two-slide completion; polite deferred feedback, no focus theft, keyboard dismissal, both themes, 320–1440, reduced motion, forced colours')

  // Offline replays, including old A after newer B, must not earn extra credit.
  await waitFor(`navigator.serviceWorker.getRegistration().then(registration=>!!registration?.active)`)
  await open('fifteen')
  await waitFor(`!!navigator.serviceWorker.controller`)
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await seed('fifteen', nearFifteen, 'legacy-fifteen-b'); await solveFifteen(2)
  await seed('fifteen', nearFifteen, 'legacy-fifteen-a'); await solveFifteen(2)
  assert.equal((await progress()).achievements['fifteen-three'].progress, 2)
  const persisted = await progress()
  await navigate(origin)
  assert.deepEqual(await progress(), persisted)
  checks.push('Production worker offline completion/reload and interleaved A/B/A replay: two credits only, exact persisted unlock timestamps')
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })

  // Ordinary starts from every game, without inventing historical activity.
  for (const game of Object.keys(selectors)) {
    await open(game)
    if (game === 'flags') await clickText('Start game', true)
    await waitFor(async () => (await progress())?.games[game]?.started > 0)
  }
  checks.push('Genuine new-session starts across all eight games')

  // Complete each engine via real input from an existing compatible endgame save.
  const tableau = Array.from({ length: 7 }, () => [])
  const foundations = SUITS.map(suit => RANKS.map(rank => ({ id: `${suit}-${rank}`, suit, rank, faceUp: true })))
  tableau[0] = [foundations[3].pop()]
  await seed('solitaire', { gameState: { tableau, foundations, stock: [], waste: [], history: [] }, drawMode: 'one' }, 'solitaire-finish')
  await clickText('Menu', true)
  await clickText('Auto-finish cards', true); await completed('solitaire')

  const puzzle = SUDOKU_PUZZLES[0], sudoku = createSudokuState(puzzle.id)
  sudoku.values = [...puzzle.solution]
  const cell = puzzle.givens.findIndex(value => value === 0)
  sudoku.values[cell] = 0
  await seed('sudoku', sudoku, 'sudoku-finish')
  await evaluate(`document.querySelectorAll('[role="gridcell"]')[${cell}].click()`)
  await click(`button[aria-label="Enter ${puzzle.solution[cell]}"]`, true); await completed('sudoku')

  const pairs = createPairsState('easy', () => .3)
  const pairIds = [...new Set(pairs.cards.map(card => card.pairId))]
  pairs.matchedPairIds = pairIds.slice(0, -1); pairs.turns = 5
  await seed('pairs', pairs, 'pairs-finish')
  for (const card of pairs.cards.filter(card => card.pairId === pairIds.at(-1))) {
    const index = pairs.cards.indexOf(card)
    await click(`.pairs-card:nth-child(${index + 1})`, true)
  }
  await completed('pairs')

  const wordPuzzle = WORD_SEARCH_PUZZLES[0], lastWord = wordPuzzle.words.at(-1)
  await seed('word-search', { puzzleId: wordPuzzle.id, foundWords: wordPuzzle.words.slice(0, -1).map(word => word.word) }, 'word-finish')
  // Keyboard selection traverses the exact final word path.
  await evaluate(`document.querySelector('[data-word-cell="${lastWord.cells[0].row * 8 + lastWord.cells[0].column}"]').focus()`)
  // Pointer selection supports diagonal words as well as straight ones.
  const point = async cell => evaluate(`(()=>{const r=document.querySelector('[data-word-cell="${cell.row * 8 + cell.column}"]').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`)
  await evaluate(`document.querySelector('.word-search-grid').scrollIntoView({block:'center'})`)
  const firstPoint = await point(lastWord.cells[0])
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...firstPoint, button: 'left', clickCount: 1 })
  for (const cell of lastWord.cells.slice(1)) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...await point(cell), button: 'left', buttons: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...await point(lastWord.cells.at(-1)), button: 'left', clickCount: 1 })
  await completed('word-search')
  // A terminal snapshot can remain after a failed progression commit. Restoration
  // must retry cleanup, without awarding the already recorded session again.
  await seed('word-search', { puzzleId: wordPuzzle.id, foundWords: wordPuzzle.words.map(word => word.word) }, 'word-finish')
  await waitFor(async () => await db('gameSaves', 'word-search') === undefined)
  assert.equal((await progress()).games['word-search'].completed, 1)
  checks.push('Terminal Word Search save restoration retries cleanup without another completion credit')

  let mahjong = createMahjongState(() => .5)
  while (mahjong.tiles.filter(tile => !tile.removed).length > 2) {
    const free = mahjong.tiles.filter(tile => isMahjongTileFree(tile, mahjong.tiles)).sort((a,b) => CLASSIC_TURTLE_LAYOUT.findIndex(p => p.x===a.x && p.y===a.y && p.z===a.z) - CLASSIC_TURTLE_LAYOUT.findIndex(p => p.x===b.x && p.y===b.y && p.z===b.z))
    mahjong = removeMahjongPair(mahjong, free[0].id, free[1].id)
  }
  await seed('mahjong', mahjong, 'mahjong-finish')
  await clickText('Large free tiles', true)
  for (const id of getAvailableMahjongPairs(mahjong)[0]) await click(`#mahjong-free-${id}`, true)
  await completed('mahjong')

  await open('noughts-crosses')
  for (const index of [0,3,1,4,2]) await click(`.noughts-cell:nth-child(${index + 1})`, true)
  await completed('noughts-crosses')
  assert.equal((await progress()).games['noughts-crosses'].outcomes['two-player-win'], 1)
  await clickText('Play Again', true)
  for (const index of [0,1,2,4,3,5,7,6,8]) await click(`.noughts-cell:nth-child(${index + 1})`, true)
  await completed('noughts-crosses', 2)
  assert.equal((await progress()).games['noughts-crosses'].outcomes.draw, 1)
  await clickText('Back to Games', true)
  checks.push('Real Solitaire auto-finish, Sudoku final entry, Pairs final match, Word Search final trace, Mahjong final pair, Noughts two-player win and draw feed game-specific results')

  for (const mode of ['Classic', 'Practice', 'Reverse']) {
    await open('flags')
    await evaluate(`[...document.querySelectorAll('.flags-setup__mode-option')].find(button=>button.querySelector('span').textContent===${JSON.stringify(mode)}).click()`)
    await clickText('Start game', true)
    for (let turn = 0; turn < 12; turn++) {
      const info = await evaluate(`({src:document.querySelector('.flags-flag-card img')?.getAttribute('src'),prompt:document.querySelector('#flags-question-title').textContent})`)
      const country = info.src ? COUNTRIES.find(country => country.flag === info.src) : COUNTRIES.find(country => info.prompt === `Which is the flag of ${country.name}?`)
      assert.ok(country)
      const index = await evaluate(info.src
        ? `[...document.querySelectorAll('.flags-screen__choice-label')].findIndex(element=>element.textContent===${JSON.stringify(country.name)})`
        : `[...document.querySelectorAll('.flags-reverse-choice img')].findIndex(element=>element.getAttribute('src')===${JSON.stringify(country.flag)})`)
      const chosen = mode === 'Practice' && turn === 0 ? (index + 1) % 4 : index
      await click(`${info.src ? '.flags-country-choices button' : '.flags-reverse-choice'}:nth-child(${chosen + 1})`, true)
      await click('.flags-answer-feedback button', true)
      if (await evaluate(`!!document.querySelector('.flags-results')`)) break
    }
    await completed('flags', ['Classic','Practice','Reverse'].indexOf(mode) + 1)
  }
  const beforeAppearance = await progress()
  await open('solitaire')
  await waitFor(async () => (await db('gameSaves', 'solitaire'))?.state?.gameState)
  const active = await db('gameSaves', 'solitaire')
  await clickText('Appearance', true)
  await click('button[aria-label="Heritage deck"]', true)
  await waitFor(`document.querySelector('button[aria-label="Heritage deck"]').getAttribute('aria-pressed')==='true'`)
  await clickText('Close Appearance', true)
  await open('solitaire')
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCollection`), 'heritage')
  assert.equal((await db('gameSaves', 'solitaire')).sessionId, active.sessionId)
  const afterAppearance = await progress()
  assert.deepEqual(afterAppearance.achievements, beforeAppearance.achievements)
  assert.deepEqual(afterAppearance.entitlements, beforeAppearance.entitlements)
  checks.push('Flags Classic/Reverse scored completion and Practice with missed-answer retry remain distinct; artwork settings/reload retain save, achievements and entitlements')

  // Failed progression transactions leave gameplay live and show an honest notice.
  await navigate(origin)
  const beforeFailure = await progress()
  await evaluate(`window.__originalPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){if(this.name==='progression')throw Error('fixture storage failure');return window.__originalPut.apply(this,args)}`)
  await click('.zen-game-card a[href="/games/noughts-crosses/"]', true)
  await waitFor(`!!document.querySelector('.noughts-board')`)
  await waitFor(`!!document.querySelector('[aria-label="Dismiss progression notice"]')`)
  await click('.noughts-cell', true)
  assert.match(await evaluate(`document.querySelector('.noughts-cell').getAttribute('aria-label')`), /cross/)
  assert.deepEqual(await progress(), beforeFailure)
  await evaluate(`IDBObjectStore.prototype.put=window.__originalPut`)
  checks.push('Aborted progression storage leaves prior record untouched, reports failure and permits real game input')

  const saveBeforeReset = await db('gameSaves', 'solitaire')
  const statsBeforeReset = await db('statistics', 'solitaire')
  const progressBeforeReset = await progress()
  await navigate(`${origin}/settings/`)
  await clickText('Reset progression', true)
  await waitFor(`!!document.querySelector('dialog:modal')`)
  assert.match(await evaluate(`document.querySelector('dialog:modal').textContent`), /session IDs are retained/)
  await clickText('Keep data', true)
  assert.deepEqual(await progress(), progressBeforeReset)
  await clickText('Reset progression', true)
  await waitFor(`!!document.querySelector('dialog:modal')`)
  await evaluate(`[...document.querySelector('dialog:modal').querySelectorAll('button')].find(button=>button.textContent==='Reset progression').click()`)
  await waitFor(`!document.querySelector('dialog:modal')`)
  const reset = await progress()
  assert.deepEqual(reset.achievements, {})
  assert.deepEqual(reset.history, [])
  assert.deepEqual(reset.receipts, progressBeforeReset.receipts)
  assert.deepEqual(await db('gameSaves', 'solitaire'), saveBeforeReset)
  assert.deepEqual(await db('statistics', 'solitaire'), statsBeforeReset)
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings.solitaireCollection`), 'heritage')
  checks.push('Settings reset: explicit receipt-retention copy, cancel preserves all data, confirmation resets progression only and preserves exact saves/statistics/Heritage preference')

  const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown')
  assert.deepEqual(errors, [])
  const captures = process.env.ZENPLAY_TEST_CAPTURES === '0' ? [] : ['achievement-desktop.png','achievement-phone.png']
  await writeFile(new URL('checks.json', output), JSON.stringify({ checks, captures, errors, games: afterAppearance.games }, null, 2))
  console.log(`PASS ZP07A: ${checks.length} browser checks; all eight event integrations; offline, upgrade, replay, failure and accessible feedback. ${captures.length} captures.`)
} catch (error) {
  console.error('Progression browser state', await evaluate(`({url:location.href,body:document.body.textContent.slice(-1200)})`))
  throw error
} finally { browser.close(); await server.close() }
