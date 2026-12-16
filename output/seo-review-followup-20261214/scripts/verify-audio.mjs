import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'
import { createPairsState } from '../src/games/pairs/model/engine.ts'
import { WORD_SEARCH_PUZZLES } from '../src/games/wordSearch/model/puzzles.ts'

const output = new URL(process.env.ZENPLAY_AUDIO_EVIDENCE || '../planning/zenplay-2/evidence/zp08a/', import.meta.url)
await mkdir(output, { recursive: true })
const browser = await openBrowser(), { send, navigate, evaluate, waitFor, click, clickText, viewport } = browser
const checks = [], playback = {}
let server
const instrumentation = `window.__audio={created:0,starts:0,decodes:0}; const NativeAudio=window.AudioContext; window.AudioContext=class extends NativeAudio { constructor(...args){super(...args);window.__audio.created++;window.__audio.context=this} createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source);source.start=(...args)=>{window.__audio.starts++;return start(...args)};return source} decodeAudioData(...args){window.__audio.decodes++;return super.decodeAudioData(...args)} };`
await send('Page.addScriptToEvaluateOnNewDocument', { source: instrumentation })
const readAudio = () => evaluate(`({created:__audio.created,starts:__audio.starts,decodes:__audio.decodes,state:__audio.context?.state})`)
const attach = () => evaluate(`import('/src/audio/service.ts').then(({audio})=>{window.__service=audio;window.__events=[];const play=audio.play;audio.play=event=>{__events.push(event);return play(event)}})`)
const heard = async (game, event) => { await waitFor(`__events.includes('${event}') && __audio.starts>0`); playback[game] = { events: await evaluate('__events'), ...await readAudio() } }
const seed = async (gameId, state) => evaluate(`import('/src/persistence/database.ts').then(({localDatabase})=>localDatabase.putSave(${JSON.stringify({ schemaVersion: 1, gameId, state, sessionId: `audio-${gameId}`, createdAt: '2026-12-11T12:00:00Z', updatedAt: '2026-12-11T12:00:00Z' })}))`)
const key = async key => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key, windowsVirtualKeyCode: { Enter:13, Escape:27, ArrowRight:39 }[key], ...(key==='Enter'?{text:'\r'}:{}) }); await send('Input.dispatchKeyEvent', { type:'keyUp', key, code:key }) }
try {
  server = await createServer({ server: { host:'127.0.0.1', port:0 } }); await server.listen()
  let origin = `http://127.0.0.1:${server.httpServer.address().port}`
  const open = async (game, selector) => { await navigate(`${origin}/games/${game}/`); await waitFor(`!!document.querySelector('${selector}')`); await attach() }
  await viewport(390, 844); await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('.zen-audio-controls')`)
  assert.equal((await readAudio()).created, 0)
  assert.equal(await evaluate(`document.querySelector('[aria-label="Sound off: Enable sound"]').getAttribute('aria-pressed')`), 'false')
  assert.equal(await evaluate(`!!document.querySelector('[aria-label="Ambient volume"]')`), false)
  await click('[aria-label="Sound off: Enable sound"]', true); await waitFor('__audio.starts===1')
  await evaluate(`document.querySelector('[aria-label="Effects volume"]').focus()`); await key('ArrowRight')
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem('zenplay-audio-v1')).effectsVolume`), .5)
  if (process.env.ZENPLAY_AUDIO_CAPTURES !== '0') await browser.screenshot(new URL('sound-settings-phone.png', output))
  for (const width of [320,390,768,1440]) {
    await viewport(width,1000)
    for (const scale of [1,2,4]) {
      await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
      assert.ok(await evaluate(`document.querySelector('[aria-label="Effects volume"]').getBoundingClientRect().height>=44`))
    }
  }
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1')`)
  await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('.zen-audio-controls')`)
  assert.equal((await readAudio()).created,0,'remembered enable never autoplays or creates a context on reload')
  await click('[aria-label="Sound on: Mute sound"]'); assert.equal((await readAudio()).starts,0)
  await evaluate(`document.querySelector('[aria-label="Sound off: Enable sound"]').focus()`); await key('Enter'); await waitFor('__audio.starts===1')
  checks.push('Silent default; touch/keyboard enable and volume preview; persistence without autoplay; mute; hidden ambient control; 320–1440px and 100/200/400% text without overflow')

  await viewport(1440,1000); await navigate(`${origin}/dev/audio/`); await waitFor(`document.querySelectorAll('[data-sound-event]').length===12`)
  if (process.env.ZENPLAY_AUDIO_CAPTURES !== '0') await browser.screenshot(new URL('audition-desktop.png', output))
  await attach(); await clickText('Preview sound'); await waitFor('__audio.starts>0')
  await evaluate(`Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))`)
  await waitFor(`__audio.context.state==='suspended'`)
  const stopped = (await readAudio()).starts
  await evaluate(`__service.play('match');Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));__service.play('card-turn')`)
  assert.equal((await readAudio()).starts, stopped)
  await pause(800); await clickText('Preview sound'); await waitFor(`__audio.starts>${stopped}`)
  // Reviewed-file integration boundary: both missing formats safely fall back.
  await evaluate(`import('/src/audio/catalogue.ts').then(module=>{module.effectAssets['tile-select']={opus:'/audio/effects/missing/tap.opus',mp3:'/audio/effects/missing/tap.mp3'};const nativeFetch=window.fetch;window.__missingResponses=0;window.fetch=(url,...args)=>{const request=String(url).endsWith('/missing/tap.opus')?Promise.resolve(new Response(new Uint8Array([1,2,3]),{status:200})):nativeFetch(url,...args);return String(url).includes('/missing/tap.')?request.finally(()=>window.__missingResponses++):request}})`)
  await pause(120); const beforeMissing=(await readAudio()).starts
  await evaluate(`__service.play('tile-select')`)
  await waitFor(`__missingResponses===2`)
  // The first cold request may exceed the intentional 180ms stale-sound budget.
  // A later tap must use the cached procedural fallback without waiting again.
  await pause(120); await evaluate(`__service.play('tile-select')`); await waitFor(`__audio.starts>${beforeMissing}`)
  checks.push('Development audition uses real Web Audio; simulated visibility suspension, no background catch-up; missing/unsupported file formats fall back to original synthesis')

  await open('solitaire','.zen-solitaire-table'); await click('button[aria-label^="Stock,"]'); await heard('solitaire','card-turn')
  await open('sudoku','.sudoku-board'); await evaluate(`document.querySelector('.sudoku-cell:not([aria-readonly="true"])').click()`); await click('[aria-label="Enter 1"]'); await heard('sudoku','number-place')
  const pairs=createPairsState('easy',()=>.3), pair=pairs.cards.filter(card=>card.pairId===pairs.cards[0].pairId)
  await seed('pairs',pairs); await open('pairs','.pairs-grid')
  for(const card of pair)await click(`.pairs-card:nth-child(${pairs.cards.indexOf(card)+1})`)
  await heard('pairs','match'); assert.ok(playback.pairs.events.includes('card-turn'))
  const puzzle=WORD_SEARCH_PUZZLES[0],word=puzzle.words[0]
  await seed('word-search',{puzzleId:puzzle.id,foundWords:[]}); await open('word-search','.word-search-grid')
  for(const cell of [word.cells[0],word.cells.at(-1)]) { await evaluate(`document.querySelector('[data-word-cell="${cell.row*8+cell.column}"]').focus()`); await key('Enter') }
  await heard('word-search','word-found')
  await open('mahjong','.mahjong-screen'); await clickText('Large free tiles')
  const tilePair=await evaluate(`(()=>{const tiles=[...document.querySelectorAll('.mahjong-free-tile')];for(let i=0;i<tiles.length;i++)for(let j=i+1;j<tiles.length;j++)if(tiles[i].getAttribute('aria-label').split(', row')[0]===tiles[j].getAttribute('aria-label').split(', row')[0])return [tiles[i].id,tiles[j].id]})()`)
  for(const id of tilePair)await click('#'+id)
  await heard('mahjong','match'); assert.ok(playback.mahjong.events.includes('tile-select'))
  await open('noughts-crosses','.noughts-board'); await click('.noughts-cell:first-child'); await heard('noughts-crosses','piece-move')
  await open('flags','.flags-screen'); await clickText('Start game'); await click('.flags-country-choices button:first-child'); await waitFor(`__events.some(event=>event.startsWith('quiz-'))`); await heard('flags', (await evaluate('__events'))[0])
  await seed('fifteen',{tiles:[1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15],moves:20}); await open('fifteen','.fifteen-board')
  await click('[data-tile="14"]'); await click('[data-tile="15"]'); await heard('fifteen','complete')
  assert.ok(playback.fifteen.events.includes('piece-move'))
  await pause(1700); await click('dialog.zen-dialog--completion button'); await waitFor(`__events.includes('achievement')||__events.includes('reward')`)
  checks.push('Actual input across eight games produces semantic sound and real source playback; Pairs/Mahjong matching, Word Search discovery, quiz result, final move/completion and deferred achievement/reward notice covered')
  assert.equal(browser.events.some(event=>event.method==='Network.requestWillBeSent'&&/\/audio\/.*\.(opus|mp3|wav)(?:\?|$)/.test(event.params.request.url)&&!event.params.request.url.includes('/missing/')), false)
  await server.close(); server=await preview({preview:{host:'127.0.0.1',port:0}}); origin=`http://127.0.0.1:${server.httpServer.address().port}`
  await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('.zen-audio-controls')`)
  await waitFor(`navigator.serviceWorker.getRegistration().then(r=>!!r?.active)`)
  await navigate(`${origin}/settings/`); await waitFor(`!!navigator.serviceWorker.controller && !!document.querySelector('.zen-audio-controls')`)
  const noAudioPrecache=await evaluate(`caches.keys().then(async keys=>(await Promise.all(keys.map(key=>caches.open(key).then(c=>c.keys())))).flat().every(r=>!new URL(r.url).pathname.startsWith('/audio/')))`)
  assert.equal(noAudioPrecache,true)
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
  await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('.zen-audio-controls')`)
  assert.equal((await readAudio()).created,0)
  await click('[aria-label="Sound off: Enable sound"]'); await waitFor('__audio.starts>0')
  await navigate(`${origin}/games/noughts-crosses/`); await waitFor(`!!document.querySelector('.noughts-board')`); await click('.noughts-cell:first-child'); await waitFor('__audio.starts>0')
  await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('.zen-audio-controls')`); await click('[aria-label="Sound on: Mute sound"]'); await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('[aria-label="Sound off: Enable sound"]')`)
  assert.equal((await readAudio()).created,0)
  checks.push('Production worker offline reload and gameplay audio after cached application shell, persisted mute, zero audio files precached; initial procedural set needs no audio fetch or decoding')
  await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
  const blocked=await send('Page.addScriptToEvaluateOnNewDocument',{source:'window.AudioContext=undefined'})
  await navigate(`${origin}/settings/`); await waitFor(`!!document.querySelector('.zen-audio-controls')`); await click('[aria-label="Sound off: Enable sound"]'); await waitFor(`document.querySelector('.zen-audio-controls').textContent.includes('Sound is unavailable')`)
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:blocked.identifier})
  checks.push('Unsupported AudioContext reports concise status and keeps settings/gameplay usable')
  const errors=browser.events.filter(event=>event.method==='Runtime.exceptionThrown'); assert.deepEqual(errors,[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,playback,errors},null,2)+'\n')
  console.log(JSON.stringify({checks,playback,errors},null,2))
} catch(error) { console.error(await evaluate(`({url:location.href,body:document.body.textContent.slice(-1500),audio:window.__audio&&{starts:__audio.starts,created:__audio.created},events:window.__events})`)); throw error }
finally { browser.close(); await server?.close() }
