// ZP05C: real Edge input, geometry, completions and unchanged schema-1 saves.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'
import { createPairsState } from '../src/games/pairs/model/engine.ts'
import { COUNTRIES, FLAG_REGIONS } from '../src/games/flags/model/countries.ts'

const dev = process.env.ZENPLAY_REMAINING_DEV === '1'
const pairsOnly = process.argv.includes('--pairs-only')
const fifteenOnly = process.argv.includes('--fifteen-only')
const noughtsOnly = process.argv.includes('--noughts-only')
const flagsOnly = process.argv.includes('--flags-only')
const server = dev ? await createServer({server:{host:'127.0.0.1',port:0}}) : await preview({build:{outDir:process.env.ZENPLAY_TEST_BUILD_DIR || 'dist'},preview:{host:'127.0.0.1',port:0}})
if (dev) await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { navigate, viewport, evaluate, waitFor, send } = browser
// This pre-progression suite must dismiss newly earned notices before clicking
// controls underneath them. Reward/notice behaviour is tested in its own runner.
const dismissAwards = async () => { for(let i=0;i<8&&await evaluate(`!!document.querySelector('button[aria-label="Dismiss achievement"]')`);i++)await browser.click('button[aria-label="Dismiss achievement"]') }
const click = async (...args) => { await dismissAwards();await browser.click(...args) }
const clickText = async (...args) => { await dismissAwards();await browser.clickText(...args) }
const output = new URL(process.env.ZENPLAY_REMAINING_EVIDENCE || '../planning/zenplay-2/evidence/zp05c/',import.meta.url)
await mkdir(output,{recursive:true})
const checks = [], measurements = []
const selectors = {pairs:'.pairs-grid',fifteen:'.fifteen-board','noughts-crosses':'.noughts-board',flags:'.flags-screen'}
const games = pairsOnly ? ['pairs'] : fifteenOnly ? ['fifteen'] : noughtsOnly ? ['noughts-crosses'] : flagsOnly ? ['flags'] : Object.keys(selectors)
const capture = async name => {
  const requested=process.env.ZENPLAY_TEST_CAPTURES
  if(requested==='0'||(requested&&requested!=='1'&&!requested.split(',').includes(name)))return
  await evaluate(`(async()=>{await document.fonts.ready;await Promise.allSettled(document.getAnimations().filter(a=>a.effect?.getComputedTiming().endTime!==Infinity).map(a=>a.finished))})()`)
  await browser.screenshot(new URL(`${name}.png`,output))
}
const ready = game => waitFor(`!!document.querySelector('${selectors[game]}')`)
const preferences = async (game, options = {}) => {
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,...options}))})`)
  await navigate(`${origin}/games/${game}/`); await ready(game)
}
const stored = (game, store='gameSaves') => evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('${store}').objectStore('${store}').get('${game}');q.onsuccess=()=>{d.close();done(q.result)}}})`)
const saveReady = game => waitFor(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,q=d.transaction('gameSaves').objectStore('gameSaves').get('${game}');q.onsuccess=()=>{d.close();done(!!q.result)}}})`)
const seed = async (game,state) => {
  await navigate(origin)
  const now=new Date().toISOString(), envelope={schemaVersion:1,gameId:game,sessionId:`zp05c-${game}-${Date.now()}`,createdAt:now,updatedAt:now,state}
  await evaluate(`new Promise(done=>{const r=indexedDB.open('zenplay-local');r.onsuccess=()=>{const d=r.result,t=d.transaction('gameSaves','readwrite');t.objectStore('gameSaves').put(${JSON.stringify(envelope)});t.oncomplete=()=>{d.close();done(true)}}})`)
  await navigate(`${origin}/games/${game}/`); await ready(game); await saveReady(game)
  return envelope
}
const key = async key => {
  const windowsVirtualKeyCode={Enter:13,Escape:27,Tab:9,ArrowLeft:37,ArrowUp:38,ArrowRight:39,ArrowDown:40}[key]
  await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode,...(key==='Enter'?{text:'\r'}:{})})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode})
}
const geometry = async (game,w,h,scale=1) => {
  await viewport(w,h)
  await evaluate(`scrollTo(0,0);document.documentElement.style.setProperty('--zen-ui-scale',${scale})`)
  const result=await evaluate(`(()=>{const board=document.querySelector('${selectors[game]}'),r=board.getBoundingClientRect(),targets=[...board.querySelectorAll('button')].map(e=>{const b=e.getBoundingClientRect();return {w:b.width,h:b.height,label:e.getAttribute('aria-label')||e.textContent.trim(),name:!!(e.getAttribute('aria-label')||e.textContent.trim()),clipped:e.scrollWidth>e.clientWidth+2}});return {page:document.documentElement.scrollWidth,width:innerWidth,board:{x:r.x,right:r.right,w:r.width,h:r.height,bottom:r.bottom},attachedBottom:document.querySelector('.pairs-playing-area > [role=status],.noughts-bottom-row')?.getBoundingClientRect().bottom,targets}})()`)
  if(result.page>w+1) console.error(await evaluate(`JSON.stringify([...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.right>${w}+1&&!e.closest('.sr-only,dialog,svg')}).map(e=>({tag:e.tagName,class:e.className,right:e.getBoundingClientRect().right,text:e.textContent.slice(0,80)})).slice(-12))`))
  assert.ok(result.page<=w+1,JSON.stringify({game,w,h,scale,...result}))
  assert.ok(result.board.x>=0&&result.board.right<=w+1,JSON.stringify(result))
  if(game==='noughts-crosses'||game==='fifteen') assert.ok(Math.abs(result.board.w-result.board.h)<1,JSON.stringify({game,w,h,scale,...result}))
  assert.ok(result.targets.every(t=>t.name&&t.w>=44&&t.h>=44),JSON.stringify({game,w,h,scale,...result}))
  if(scale===1) assert.ok(result.targets.every(t=>!t.clipped),JSON.stringify({game,w,h,scale,...result}))
  if(scale===1&&h>=700) assert.ok(result.board.bottom<h,JSON.stringify({game,w,h,scale,...result}))
  if(scale===1&&w===844&&h===390&&result.attachedBottom) assert.ok(result.attachedBottom<=h,JSON.stringify({game,w,h,scale,...result}))
  measurements.push({game,w,h,scale,...result})
}
const modalReturn = async () => {
  await click('button[aria-label="Display and accessibility preferences"]')
  await waitFor(`!!document.querySelector('dialog:modal')`)
  await key('Escape')
  assert.equal(await evaluate(`document.activeElement.getAttribute('aria-label')`),'Display and accessibility preferences')
}
const observeSlides = () => evaluate(`(()=>{window.__slides=[];const animate=Element.prototype.animate;Element.prototype.animate=function(...args){if(this.matches('.fifteen-tile'))window.__slides.push(args);return animate.apply(this,args)}})()`)
const flagsStart = async (mode='Classic',region='All countries') => {
  await navigate(`${origin}/games/flags/`); await ready('flags')
  await evaluate(`(()=>{const b=[...document.querySelectorAll('.flags-setup__mode-option')].find(b=>b.querySelector('span').textContent===${JSON.stringify(mode)});b.dataset.testMode='true'})()`)
  await click('[data-test-mode]',true); await clickText(region,true); await clickText('Start game',true)
  await waitFor(`!!document.querySelector('.flags-question')`)
}
const answerFlag = async (wrong=false) => {
  const info=await evaluate(`({src:document.querySelector('.flags-flag-card img')?.getAttribute('src'),prompt:document.querySelector('#flags-question-title').textContent})`)
  if(info.src) {
    const country=COUNTRIES.find(c=>c.flag===info.src)
    assert.ok(country,info.src)
    const index=await evaluate(`[...document.querySelectorAll('.flags-screen__choice-label')].findIndex(e=>e.textContent===${JSON.stringify(country.name)})`)
    await click(`.flags-country-choices button:nth-child(${(wrong?(index+1)%4:index)+1})`,true)
  } else {
    const country=COUNTRIES.find(c=>info.prompt===`Which is the flag of ${c.name}?`)
    assert.ok(country,info.prompt)
    const index=await evaluate(`[...document.querySelectorAll('.flags-reverse-choice img')].findIndex(e=>e.getAttribute('src')===${JSON.stringify(country.flag)})`)
    await click(`.flags-reverse-choice:nth-child(${index+1})`,true)
  }
  await waitFor(`!!document.querySelector('.flags-answer-feedback button')`)
  assert.equal(await evaluate(`document.activeElement===document.querySelector('.flags-answer-feedback button')`),true)
  assert.equal(await evaluate(`!!document.querySelector('.flags-answer-feedback button:disabled')`),false)
}
try {
  await navigate(origin)
  if(process.env.ZENPLAY_REMAINING_INTERACTIONS !== '1') {
  for(const game of games) {
    for(const theme of ['light','dark']) {
      await preferences(game,{theme})
      for(const [w,h] of [[320,700],[360,800],[390,844],[768,1024],[1280,900],[844,390]]) await geometry(game,w,h)
      if(game==='pairs') for(const size of ['standard','more']) {
        const midgame=createPairsState(size,()=>.3)
        midgame.matchedPairIds=[...new Set(midgame.cards.map(card=>card.pairId))].slice(0,3)
        midgame.turns=3
        await seed('pairs',midgame)
        for(const [w,h] of [[320,700],[390,844],[1280,900],[844,390]]) {
          await geometry(game,w,h)
          if(size==='more'&&theme==='dark'&&w===390)await capture('pairs-more-dark')
        }
      }
      if(game==='flags') for(const mode of ['Classic','Practice','Reverse']) {
        await flagsStart(mode)
        for(const [w,h] of [[320,700],[390,844],[1280,900],[844,390]]) await geometry(game,w,h)
      }
    }
    for(const theme of ['light','dark']) {
    await preferences(game,{theme,uiScale:'extra-large',gamePieceScale:'large',reducedMotion:true,highContrast:true,handedness:'left'})
    await geometry(game,320,1000,4)
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    await viewport(390,844); await modalReturn()
    await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]})
    assert.notEqual(await evaluate(`getComputedStyle(document.querySelector('${selectors[game]} button')).color`),'rgba(0, 0, 0, 0)')
    await send('Emulation.setEmulatedMedia',{features:[]})
    if(game==='fifteen') {
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.fifteen-tile:not(.fifteen-tile--empty)')).color`),'rgb(0, 0, 0)')
      assert.equal(await evaluate(`getComputedStyle(document.querySelector('.fifteen-tile:not(.fifteen-tile--empty)')).backgroundColor`),'rgb(255, 255, 255)')
    }
    if(game==='flags') {
      await flagsStart(); await answerFlag()
      const style=await evaluate(`(()=>{const s=getComputedStyle(document.querySelector('.flags-screen__choice.is-correct'));return {fg:s.color,bg:s.backgroundColor}})()`)
      assert.deepEqual(style,{fg:'rgb(0, 0, 0)',bg:'rgb(255, 255, 255)'})
    }
    }
    console.log(`PASS ${game}: geometry, both themes, text reflow, targets, contrast, focus`)
  }
  checks.push(flagsOnly ? 'Flags: both themes, all three modes, 320–1280px and landscape; ≥44px targets, enlarged text to 400%, high contrast, forced colours and modal focus return' : pairsOnly ? 'Pairs: all three sizes, both themes, 320–1280px and landscape; ≥44px targets, enlarged text, large pieces, contrast and modal focus return' : fifteenOnly ? 'Fifteen: both themes at 320–1280px and landscape; square tray, ≥44px tiles, enlarged text/large pieces, contrast and modal focus return' : noughtsOnly ? 'Noughts: both themes at 320–1280px and landscape; square board, ≥44px targets, enlarged text/marks, contrast and modal focus return' : 'Both themes at 320/360/390/768/1280 and 844×390; all Pairs sizes; all Flags modes; square boards; ≥44px targets; enlarged text to 400%, large pieces, high contrast, forced colours, handedness and modal focus return')
  }

  if(!fifteenOnly&&!noughtsOnly&&!flagsOnly) {
  await preferences('pairs'); await viewport(390,844)
  const pairs=createPairsState('easy',()=>.3), pairEnvelope=await seed('pairs',pairs)
  const wrong=pairs.cards.findIndex(c=>c.pairId!==pairs.cards[0].pairId)
  await click('.pairs-card:nth-child(1)',true); await click(`.pairs-card:nth-child(${wrong+1})`,true)
  assert.equal(await evaluate(`document.querySelectorAll('.pairs-card--mismatch').length`),2)
  assert.match(await evaluate(`document.querySelector('.pairs-playing-area [role=status]').textContent`),/Not a match/)
  await click('.pairs-card:nth-child(3)',true)
  assert.equal(await evaluate(`document.querySelectorAll('.pairs-card--face-up').length`),2)
  await waitFor(`document.querySelectorAll('.pairs-card--face-up').length===0`)
  await clickText('Hint',true)
  assert.equal(await evaluate(`!!document.querySelector('.pairs-card--hinted')`),true)
  await waitFor(`!document.querySelector('.pairs-card--hinted')`)
  assert.match(await evaluate(`document.querySelector('.pairs-playing-area [role=status]').textContent`),/Hint finished/)
  assert.equal(await evaluate(`document.querySelectorAll('.pairs-card--hidden[data-face]').length`),0,'Hidden cards and collection never reveal future pictures')
  await click('.pairs-card:nth-child(1)',true)
  await navigate(`${origin}/games/pairs/`); await ready('pairs')
  assert.equal((await stored('pairs')).sessionId,pairEnvelope.sessionId)
  assert.equal(await evaluate(`document.querySelectorAll('.pairs-card--face-up').length`),1)
  let foundPairs=0
  for(const face of new Set(pairs.cards.map(c=>c.pairId))) {
    for(const index of pairs.cards.flatMap((c,i)=>c.pairId===face?[i]:[])) {
      if(await evaluate(`document.querySelectorAll('.pairs-card')[${index}].getAttribute('aria-pressed')==='false'`)) await click(`.pairs-card:nth-child(${index+1})`,true)
    }
    const found=await evaluate(`document.querySelectorAll('.pairs-collection__slot.is-filled').length`)
    assert.equal(found,++foundPairs)
    if(found===2) {
      await capture('pairs-play-390')
      const beforePicker=await stored('pairs')
      await clickText('New Game',true)
      await capture('pairs-size-picker')
      await clickText('More · 12 pairs',true)
      await clickText('Keep current game',true)
      assert.deepEqual((await stored('pairs')).state,beforePicker.state)
    }
  }
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
  await waitFor(`!document.querySelector('.pairs-card:not(.pairs-card--matched)')`)
  await capture('pairs-completion')
  assert.equal((await stored('pairs','statistics')).gamesCompleted,1)
  await click('dialog.zen-dialog--completion button'); await clickText('Keep current game')
  assert.equal(await evaluate(`!!document.querySelector('dialog.zen-dialog--completion')`),true)
  checks.push('Pairs: touch mismatch lock/return, Hint, exact single-reveal reload, full six-pair completion, one statistics update, completion/new-game cancel')
  }

  if(!pairsOnly&&!noughtsOnly&&!flagsOnly) {
  await preferences('fifteen'); await viewport(390,844)
  const endgame={tiles:[1,2,3,4,5,6,7,8,9,10,11,12,13,null,14,15],moves:20}
  const fifteenEnvelope=await seed('fifteen',endgame)
  assert.equal(await evaluate(`document.querySelectorAll('.fifteen-move-cue').length`),3)
  assert.equal(await evaluate(`document.querySelector('[data-tile="14"]').dataset.slideDirection`),'left')
  assert.equal(await evaluate(`document.querySelector('[data-tile="10"]').dataset.slideDirection`),'down')
  assert.equal(await evaluate(`document.querySelector('[data-tile="13"]').dataset.slideDirection`),'right')
  await capture('fifteen-phone')
  await click('.fifteen-goal>summary',true)
  assert.equal(await evaluate(`document.querySelector('.fifteen-goal').open`),true)
  assert.equal(await evaluate(`document.querySelectorAll('.fifteen-goal-grid>span').length`),16)
  assert.deepEqual((await stored('fifteen')).state,endgame)
  await capture('fifteen-goal')
  await click('.fifteen-goal>summary',true)
  await observeSlides()
  await click('[data-tile="1"]',true)
  assert.match(await evaluate(`document.querySelector('.fifteen-status').textContent`),/beside/)
  assert.equal((await stored('fifteen')).state.moves,20)
  await evaluate(`document.querySelector('[data-tile="14"]').focus()`)
  await key('ArrowRight'); assert.equal(await evaluate(`document.activeElement.dataset.tile`),'15')
  await key('ArrowLeft'); await key('Enter')
  await waitFor(`document.querySelector('[data-tile="14"]').dataset.position==='13'`)
  assert.equal(await evaluate(`document.activeElement.dataset.tile`),'14')
  assert.equal(await evaluate(`window.__slides.length`),1,'A legal slide animates exactly the moving numbered tile')
  await waitFor(async()=>(await stored('fifteen')).state.moves===21)
  assert.match(await evaluate(`document.querySelector('.fifteen-status').textContent`),/Tile 14 moved to row 4, column 2/)
  await navigate(`${origin}/games/fifteen/`); await ready('fifteen')
  assert.equal((await stored('fifteen')).sessionId,fifteenEnvelope.sessionId)
  assert.equal((await stored('fifteen')).state.moves,21)
  await clickText('New Puzzle'); await key('Escape')
  assert.equal((await stored('fifteen')).state.moves,21)
  await click('[data-tile="15"]',true)
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
  await capture('fifteen-completion')
  assert.equal((await stored('fifteen','statistics')).gamesCompleted,1)
  await preferences('fifteen',{reducedMotion:true})
  await seed('fifteen',endgame); await observeSlides(); await click('[data-tile="14"]',true)
  assert.equal(await evaluate(`window.__slides.length`),0)
  await preferences('fifteen'); await seed('fifteen',endgame); await observeSlides()
  await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
  await click('[data-tile="14"]',true); assert.equal(await evaluate(`window.__slides.length`),0)
  await send('Emulation.setEmulatedMedia',{features:[]})
  await preferences('fifteen',{theme:'dark'})
  await seed('fifteen',endgame)
  await viewport(1280,900)
  await capture('fifteen-dark-desktop')
  checks.push('Fifteen: illegal-move explanation, arrow/Enter slide and focus follows tile, schema-1 exact reload, new-puzzle cancel, touch victory/statistics, no animation under reduced motion')
  checks.push('Directional legal-slide cues, exact goal-layout reference without save changes, named tile/destination feedback')
  }

  if(!pairsOnly&&!fifteenOnly&&!flagsOnly) {
  await preferences('noughts-crosses'); await viewport(390,844)
  await evaluate(`document.querySelector('.noughts-cell').focus()`); await key('ArrowRight')
  assert.match(await evaluate(`document.activeElement.getAttribute('aria-label')`),/column 2/)
  assert.equal(await evaluate(`getComputedStyle(document.querySelectorAll('.noughts-cell')[1].querySelector('.noughts-ghost')).opacity`),'0.25')
  assert.equal(await evaluate(`[...document.querySelectorAll('.noughts-cell')].filter(e=>e.getAttribute('aria-label').includes('empty')).length`),9,'Focus preview does not play a move')
  for(const [turn,index] of [0,3,1,4,2].entries()) {
    await click(`.noughts-cell:nth-child(${index+1})`,true)
    assert.equal(await evaluate(`document.querySelectorAll('.noughts-cell--last').length`),1)
    if(turn===3)await capture('noughts-phone')
  }
  await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')`)
  assert.equal(await evaluate(`document.querySelectorAll('.noughts-cell--winning').length`),3)
  assert.equal(await evaluate(`document.querySelectorAll('.noughts-round-recap>span').length`),9)
  assert.equal(await evaluate(`document.querySelectorAll('.noughts-round-recap .is-winning').length`),3)
  assert.equal(await evaluate(`document.querySelectorAll('.noughts-player[data-active="true"]').length`),0)
  await capture('noughts-completion')
  await clickText('Play Again')
  assert.equal(await evaluate(`document.querySelectorAll('.noughts-cell--last').length`),0)
  assert.equal(await evaluate(`document.querySelectorAll('.noughts-player[data-active="true"]').length`),1)
  for(const index of [0,1,2,4,3,5,7,6,8]) await click(`.noughts-cell:nth-child(${index+1})`,true)
  await waitFor(`document.querySelector('dialog h2')?.textContent==='It’s a draw.'`)
  await clickText('Play Again')
  await preferences('noughts-crosses',{theme:'dark'})
  await viewport(1280,900)
  for(const difficulty of ['easy','standard']) {
    await clickText('Play Computer')
    await waitFor(`!!document.querySelector('.noughts-difficulty select')`)
    await evaluate(`(()=>{const s=document.querySelector('.noughts-difficulty select');s.value='${difficulty}';s.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    for(let turn=0;turn<5;turn++) {
      const index=await evaluate(`[...document.querySelectorAll('.noughts-cell')].findIndex(e=>e.getAttribute('aria-label').includes('empty'))`)
      if(index<0) break
      await click(`.noughts-cell:nth-child(${index+1})`,true)
      await waitFor(`!!document.querySelector('dialog.zen-dialog--completion')||document.querySelector('.noughts-turn').textContent.includes('Crosses')`)
      if(turn===0&&difficulty==='standard')await capture('noughts-computer-dark')
      if(await evaluate(`!!document.querySelector('dialog.zen-dialog--completion')`)) break
    }
    assert.equal(await evaluate(`!!document.querySelector('dialog.zen-dialog--completion')`),true)
    await clickText('Play Again')
  }
  checks.push('Noughts: arrow-key navigation, touch win and winning line, immediate rematch, draw, complete rounds against both computer difficulties')
  checks.push('Player identity/active-turn cards, noncommitting focus preview, one last-move marker, final-board recap and clean rematch')
  }

  if(!pairsOnly&&!fifteenOnly&&!noughtsOnly) {
  await preferences('flags'); await viewport(390,844)
  await capture('flags-setup-phone')
  for(const region of FLAG_REGIONS) {
    await flagsStart('Classic',region)
    await answerFlag(); await clickText('Next flag',true)
  }
  for(const mode of ['Classic','Practice','Reverse']) {
    if(mode==='Reverse') await preferences('flags',{theme:'dark'})
    await flagsStart(mode)
    if(mode==='Reverse') {
      assert.match(await evaluate(`document.querySelector('.flags-answer-feedback').textContent`),/Choose the flag that matches the country/)
      assert.equal(await evaluate(`document.querySelectorAll('.flags-reverse-choice:not([aria-label^="Flag option "])').length`),0)
      await capture('flags-reverse-phone')
    }
    for(let turn=0;turn<15;turn++) {
      await answerFlag(mode==='Practice'&&turn===0)
      if(mode==='Practice'&&turn===0) {
        assert.equal(await evaluate(`document.querySelectorAll('.flags-round-stops>.is-complete').length`),0,'Missed flag must not advance learned progress')
      }
      assert.equal(await evaluate(`document.querySelectorAll('.flags-country-choices button:not(:disabled),.flags-reverse-choices button:not(:disabled)').length`),0)
      await click('.flags-answer-feedback button',true)
      if(await evaluate(`!!document.querySelector('.flags-results')`)) break
      assert.equal(await evaluate(`document.activeElement.id`),'flags-question-title')
    }
    assert.equal(await evaluate(`!!document.querySelector('.flags-results')`),true,mode)
    if(mode==='Practice') assert.match(await evaluate(`document.querySelector('.flags-results').textContent`),/10 flags learned/)
    assert.equal(await evaluate(`document.querySelectorAll('.flags-recap-grid li').length`),10)
    const recap=await evaluate(`[...document.querySelectorAll('.flags-recap-grid li')].map(e=>({name:e.textContent,src:e.querySelector('img').getAttribute('src')}))`)
    for(const item of recap) assert.equal(COUNTRIES.find(c=>c.name===item.name)?.flag,item.src)
    if(mode==='Classic') { await dismissAwards();await capture('flags-completion') }
    await clickText(mode==='Practice'?'Practice again':'Play again',true)
    assert.equal(await evaluate(`!!document.querySelector('.flags-question')`),true)
  }
  checks.push('Flags: all six regions, full Classic/Reverse rounds and Practice with a real missed-answer retry, answer locking, prompt/Next focus, results and replay')
  checks.push('Flags: ten authentic named recap flags, missed Practice answer does not advance learned progress, anonymous Reverse choices and direction-specific instructions')
  }

  if(!dev) {
    await navigate(origin); await waitFor(`navigator.serviceWorker.controller!==null`)
    await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    for(const game of games) {
      await navigate(`${origin}/games/${game}/`); await ready(game)
      if(game==='pairs') {await click('.pairs-card',true);await saveReady(game)}
      if(game==='fifteen') {await click('[data-movable="true"]',true);await saveReady(game)}
      if(game==='noughts-crosses') {await click('.noughts-cell',true);assert.match(await evaluate(`document.querySelector('.noughts-cell').getAttribute('aria-label')`),/cross/)}
      if(game==='flags') {await clickText('Start game',true);await answerFlag()}
    }
    await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1})
    checks.push(flagsOnly ? 'Flags: production service worker offline reopening and real answer/feedback' : pairsOnly ? 'Pairs: production service worker offline reopening and real card reveal/save' : fifteenOnly ? 'Fifteen: production service worker offline reopening and real tile slide/save' : noughtsOnly ? 'Noughts: production service worker offline reopening and real move' : 'Actual production service worker: offline reload and real play in all four games, with saves for Pairs/Fifteen')
  }
  const errors=browser.events.filter(e=>e.method==='Runtime.exceptionThrown')
  assert.deepEqual(errors,[])
  await writeFile(new URL(dev?'checks-dev.json':'checks.json',output),JSON.stringify({capturedAt:new Date().toISOString(),browser:browser.version,checks,measurements,errors},null,2))
  console.log(`PASS ${checks.length} focused check groups, ${measurements.length} layouts, no runtime exceptions`)
} finally {browser.close();await server.close()}
