import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const server=await preview({preview:{host:'127.0.0.1',port:0}})
const origin=`http://127.0.0.1:${server.httpServer.address().port}`
const browser=await openBrowser()
const {navigate,evaluate,waitFor,viewport,send,click}=browser
const results=[]
const output = new URL(process.env.ZENPLAY_DAILY_A11Y_EVIDENCE || '../planning/zenplay-2/evidence/zp07b/', import.meta.url)
await mkdir(output, { recursive: true })
const frame=()=>evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`)
try {
  await navigate(`${origin}/daily/`)
  await waitFor(`document.querySelectorAll('[data-daily-game]').length===3`)
  for(const scale of [1.25,2,4]) {
    await viewport(320,1000)
    await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}');document.documentElement.classList.add('high-contrast','reduced-motion')`)
    await frame()
    const result=await evaluate(`({scale:${scale},font:getComputedStyle(document.documentElement).fontSize,width:innerWidth,scroll:document.documentElement.scrollWidth,clipped:[...document.querySelectorAll('.zp-daily a,.zp-daily-days button,.zp-daily-archive form button')].filter(e=>e.scrollWidth>e.clientWidth+3).map(e=>e.textContent)})`)
    assert.ok(result.scroll<=result.width+1,JSON.stringify(result))
    assert.ok(parseFloat(result.font)>=16*scale-1,JSON.stringify(result))
    assert.deepEqual(result.clipped,[],JSON.stringify(result))
    results.push(result)
  }
  await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','1');document.documentElement.classList.remove('high-contrast')`)
  await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'},{name:'prefers-reduced-motion',value:'reduce'}]})
  await frame()
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-daily-days [aria-current]')).outlineWidth`),'2px')
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.zp-daily')).animationName`),'none')
  const selected=await evaluate(`document.querySelector('.zp-daily-days [aria-current]').getAttribute('aria-label')`)
  assert.match(selected,/\d+ \w+, (Unplayed|In progress|\d of 3 complete|Completed)/)
  const game=await evaluate(`document.querySelector('[data-daily-game]').dataset.dailyGame`)
  await click('[data-daily-game] a',true)
  await waitFor(`!!document.querySelector('.zp-daily-attempt') && !document.body.textContent.includes('Checking your saved attempt')`)
  await click('button[aria-label="Display and accessibility preferences"]',true)
  await waitFor(`!!document.querySelector('dialog:modal')`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await waitFor(`!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`document.activeElement.getAttribute('aria-label')`),'Display and accessibility preferences')
  await navigate(`${origin}/games/solitaire/`)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await click('button.zen-workspace-preferences',true)
  await waitFor(`!!document.querySelector('dialog:modal')`)
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Escape',code:'Escape',windowsVirtualKeyCode:27})
  await waitFor(`!document.querySelector('dialog:modal')`)
  assert.equal(await evaluate(`document.activeElement.matches('button.zen-workspace-preferences')`),true)
  await writeFile(new URL('accessibility.json',output),JSON.stringify({results,game,checks:['320px reflow at 125/200/400% text','high contrast','forced colours','reduced motion','labelled calendar states','touch challenge launch','Display Escape and focus return'],captures:0},null,2))
  console.log('PASS Daily Table enlarged text, contrast/forced colours, reduced motion, labelled calendar, touch and keyboard focus. No additional captures.')
} finally {browser.close();await server.close()}
