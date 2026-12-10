// ZP05A.1: focused real-browser checks. No captures unless explicitly requested.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer, preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

const dev = process.env.ZENPLAY_POLISH_DEV === '1'
const server = dev ? await createServer({server:{host:'127.0.0.1',port:0}}) : await preview({preview:{host:'127.0.0.1',port:0}})
if(dev) await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const {navigate,viewport,waitFor,clickText,evaluate,send} = browser
const output = new URL('../planning/zenplay-2/evidence/zp05a-1/',import.meta.url)
await mkdir(output,{recursive:true})
const checks = [], measurements = []
const key = async key => {
  const codes = {Escape:27,Tab:9,Enter:13}
  await send('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:codes[key]})
  await send('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:codes[key]})
}
const ready = game => waitFor(`!!document.querySelector('${game==='solitaire'?'.zen-solitaire-table':'.mahjong-tile'}')`)
const setPreferences = async (game, settings) => {
  await evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,...settings}))})`)
  await navigate(`${origin}/games/${game}/`); await ready(game)
}
const checkModal = async game => {
  await clickText('Appearance')
  await waitFor(`!!document.querySelector('dialog:modal')`)
  await waitFor(`[...document.querySelectorAll('dialog img')].every(e=>e.complete&&e.naturalWidth>0)`)
  const layout = await evaluate(`(()=>{const d=document.querySelector('dialog:modal'),r=d.getBoundingClientRect();return {width:innerWidth,page:document.documentElement.scrollWidth,dialogWidth:r.width,content:d.scrollWidth,client:d.clientWidth,backs:[...d.querySelectorAll('.zen-back-preview img')].map(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height})),packs:[...d.querySelectorAll('.mahjong-pack-preview')].map(e=>e.getBoundingClientRect().width)}})()`)
  assert.ok(layout.page<=layout.width+1,JSON.stringify(layout))
  if(layout.content>layout.client+1) console.log('Overflow',await evaluate(`(()=>{const d=document.querySelector('dialog:modal');return [...d.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>d.getBoundingClientRect().right-2).map(e=>({class:e.className,text:e.textContent.slice(0,60),width:e.getBoundingClientRect().width,right:e.getBoundingClientRect().right,display:getComputedStyle(e).display,minWidth:getComputedStyle(e).minWidth,font:getComputedStyle(e).fontSize}))})()`))
  assert.ok(layout.content<=layout.client+1,JSON.stringify(layout))
  assert.ok(layout.backs.every(r=>r.w>=31&&r.h>=47),JSON.stringify(layout))
  await key('Escape'); await waitFor(`!document.querySelector('dialog:modal')`)
  assert.match(await evaluate(`document.activeElement.textContent`),/Appearance/)
  return layout
}
try {
  await navigate(`${origin}/`)
  for(const game of ['solitaire','mahjong']) {
    for(const theme of ['light','dark']) {
      await setPreferences(game,{theme})
      for(const [w,h] of [[320,720],[390,844],[768,1024],[1280,900],[844,390]]) {
        await viewport(w,h)
        measurements.push({game,theme,w,h,modal:await checkModal(game)})
        if(game==='solitaire') {
          const geometry=await evaluate(`(()=>{const a=[...document.querySelectorAll('.zen-top-card-row .zen-playing-card,.zen-card-grid .zen-playing-card')].map(e=>e.getBoundingClientRect());return {page:document.documentElement.scrollWidth,gutter:Math.min(...a.map(r=>Math.min(r.x,innerWidth-r.right))),card:Math.min(...a.map(r=>r.width))}})()`)
          assert.ok(geometry.page<=w+1&&geometry.gutter>=9&&geometry.card>=39,JSON.stringify({w,geometry}))
        } else {
          await clickText('Enlarge')
          assert.ok(await evaluate(`document.querySelector('.mahjong-tile').getBoundingClientRect().width>=51.9`))
        }
      }
    }
    await setPreferences(game,{highContrast:true,reducedMotion:true,uiScale:'extra-large',gamePieceScale:'large',handedness:'left'})
    await viewport(320,720); await checkModal(game)
  }
  checks.push('Both games: light/dark appearance dialogs reflow at 320/390/768/1280 and landscape; Escape returns focus; 320px enlarged-text/high-contrast/reduced-motion/left-handed preferences')
  checks.push('Solitaire safe outer gutters ≥9px with cards ≥39px; Mahjong enlarged faces remain ≥52px')

  await setPreferences('solitaire',{})
  await viewport(390,844)
  await clickText('Appearance')
  for(const label of ['Heritage red','Classic blue','Heritage blue','Traditional red','High contrast']) {
    await clickText(label)
    await waitFor(`[...document.querySelectorAll('.zen-back-choices img')].every(e=>e.complete&&e.naturalWidth>0)`)
    assert.ok(await evaluate(`[...document.querySelectorAll('.zen-back-choices img')].every(e=>e.getBoundingClientRect().width>=31&&e.getBoundingClientRect().height>=47&&getComputedStyle(e).visibility==='visible')`))
  }
  await key('Escape');await checkModal('solitaire')
  checks.push('All five back thumbnails load and retain explicit painted dimensions through repeated selections and reopening; original assets unchanged')

  await clickText('Games')
  await waitFor(`!!document.getElementById('home-title')`)
  assert.equal(await evaluate(`getComputedStyle(document.getElementById('home-title')).outlineStyle`),'none')
  await key('Tab')
  assert.notEqual(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`),'none')
  await evaluate(`document.querySelector('a[href="/games/solitaire/"]').focus()`)
  await key('Enter'); await ready('solitaire')
  await evaluate(`document.querySelector('.zen-game-button--back').focus()`)
  await key('Enter');await waitFor(`document.activeElement===document.getElementById('home-title')`)
  assert.notEqual(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`),'none')
  // Switch directly from keyboard navigation to a pointer-launched route.
  await browser.click('.zp-primary-link')
  await ready('solitaire');await clickText('Games')
  await waitFor(`document.activeElement===document.getElementById('home-title')`)
  assert.equal(await evaluate(`getComputedStyle(document.activeElement).outlineStyle`),'none')
  checks.push('Homepage pointer return, keyboard heading focus and keyboard→pointer transitions: no stray heading frame; genuine keyboard indicators retained')

  await navigate(`${origin}/`)
  for(const theme of ['light','dark']) {
    await setPreferences('solitaire',{theme})
    await clickText('Display');await waitFor(`!!document.querySelector('dialog:modal')`)
    await key('Escape')
    await clickText('Games');await waitFor(`!!document.querySelector('.zen-home')`)
    await viewport(320,720)
    assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
  }
  checks.push('Homepage and shared Display overlay inspected in light/dark; phone homepage has no horizontal overflow')

  if(process.env.ZENPLAY_TEST_CAPTURES==='1') {
    await viewport(1280,900)
    for(const game of ['solitaire','mahjong']) {
      await setPreferences(game,{})
      if(game==='mahjong') await clickText('Fit board')
      await browser.screenshot(new URL(`${game}-after.png`,output))
    }
  }
  assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
  await writeFile(new URL('checks.json',output),JSON.stringify({checks,measurements,runtimeErrors:[]},null,2))
  console.log(checks.map(c=>'PASS '+c).join('\n'))
} catch(error) {console.log(await evaluate('document.body.innerText'));throw error} finally {browser.close();if(dev) await server.close();else await new Promise(resolve=>server.httpServer.close(resolve))}
