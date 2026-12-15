// Focused real-browser checks for the per-game Solitaire polish.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL('../planning/zenplay-2/evidence/solitaire-polish-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await createServer({ cacheDir: 'node_modules/.tmp/solitaire-polish-review', server: { host: '127.0.0.1', port: 0, hmr: false, watch: null } })
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const b = await openBrowser()
const checks = []
const open = async () => {
  await b.navigate(`${origin}/games/solitaire/`)
  await b.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await b.evaluate(`(async()=>{await document.fonts.ready;await Promise.allSettled(document.querySelector('.zen-solitaire-table').getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().endTime!==Infinity).map(a=>a.finished))})()`)
}
const save = () => b.evaluate(`import('/src/persistence/database.ts').then(x=>x.localDatabase.getSave('solitaire'))`)
const fixture = async (kind, settings = {}) => {
  await b.evaluate(`(async()=>{
    const {localDatabase}=await import('/src/persistence/database.ts')
    const {defaultSettings,serializeSettings}=await import('/src/lib/settings.ts')
    const {createInitialState}=await import('/src/games/solitaire/model/deal.ts')
    let game=createInitialState()
    if(${JSON.stringify(kind)}==='recycle') {game.waste=game.stock.map(c=>({...c,faceUp:true}));game.stock=[]}
    if(${JSON.stringify(kind)}==='finish') {
      const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K']
      const suits=['clubs','diamonds','hearts','spades']
      const card=(rank,suit)=>({id:suit+'-'+rank,rank,suit,faceUp:true})
      game={stock:[],waste:[],tableau:[...suits.map(s=>[card('K',s)]),[],[],[]],foundations:suits.map(s=>ranks.slice(0,12).map(r=>card(r,s))),history:[]}
    }
    const now=new Date().toISOString()
    await localDatabase.putSave({schemaVersion:1,gameId:'solitaire',sessionId:'polish-'+${JSON.stringify(kind)}+'-'+crypto.randomUUID(),createdAt:now,updatedAt:now,state:{gameState:game,drawMode:'three'}})
    localStorage.setItem('zenplay-settings',serializeSettings({...defaultSettings,...${JSON.stringify(settings)}}))
  })()`)
  await open()
}
const shot = name => b.screenshot(new URL(name+'.png', output))
try {
  await b.viewport(390,844)
  await open()
  await fixture('new')
  await shot('after-390')
  const initial = await save()
  await b.clickText('Menu',true)
  assert.equal(await b.evaluate(`document.querySelector('.zen-solitaire-menu-summary p').textContent`),'Klondike · Draw three')
  await shot('menu-390')
  await b.click('button[aria-label="Game Options"]',true)
  assert.ok(await b.evaluate(`document.querySelector('dialog').textContent.includes('This game uses draw three')`))
  await b.clickText('Close Game Options',true)
  assert.deepEqual((await save()).state,initial.state)
  checks.push('Menu shows the saved draw mode; opening options preserves the exact hand')
  await b.viewport(1440,1000)
  await shot('after-1440')
  await b.viewport(320,700)
  assert.ok(await b.evaluate(`document.documentElement.scrollWidth<=innerWidth`))
  assert.equal(await b.evaluate(`(()=>{const range=document.createRange();range.selectNodeContents(document.querySelector('.zen-solitaire-action[title="Choose cards and playing surface"] > span'));return range.getClientRects().length})()`),1,'Appearance label fits on one line at 320px')
  await shot('after-320')
  assert.ok(await b.evaluate(`document.querySelector('.zen-solitaire-context').getBoundingClientRect().height>=document.querySelector('.zen-solitaire-stats').getBoundingClientRect().height`))
  await fixture('recycle')
  const recycled = await save()
  assert.ok(await b.evaluate(`!!document.querySelector('.zen-solitaire-recycle')`))
  await b.click('button[aria-label="Turn waste back into stock"]',true)
  await b.waitFor(`!document.querySelector('.zen-solitaire-recycle')`)
  await b.clickText('Undo',true)
  await b.waitFor(`!!document.querySelector('.zen-solitaire-recycle')`)
  assert.deepEqual((await save()).state,recycled.state)
  checks.push('Native touch recycle and Undo restore every card in the saved hand at 320px')
  await b.viewport(390,844)
  await fixture('finish')
  assert.equal(await b.evaluate(`document.querySelector('.zen-solitaire-home-count')?.textContent??''`),'')
  assert.ok(await b.evaluate(`!!document.querySelector('.zen-solitaire-finish')`))
  await b.clickText('Hint')
  assert.ok(await b.evaluate(`document.querySelector('.zen-solitaire-context').textContent.includes('Move King')`))
  await b.clickText('Dismiss')
  await b.click('.zen-solitaire-finish',true)
  await b.waitFor(`!!document.querySelector('.zen-dialog--completion')`)
  checks.push('Requested hints take priority; dismiss restores safe finish, which completes the real hand')
  await b.click('.zen-dialog--completion button')
  await fixture('new',{simpleMode:true})
  assert.equal(await b.evaluate(`!!document.querySelector('.zen-solitaire-home-count')`),false)
  await b.clickText('Menu')
  assert.equal(await b.evaluate(`!!document.querySelector('.zen-solitaire-progress')`),false)
  checks.push('Simple Mode continues to hide counts in the table and menu')
  await b.clickText('Close menu')
  await fixture('recycle',{theme:'dark'})
  await shot('recycle-dark-390')
  assert.ok(await b.evaluate(`document.documentElement.scrollWidth<=innerWidth`))
  await writeFile(new URL('checks.json',output),JSON.stringify({checks},null,2))
  console.log(`PASS Solitaire polish: ${checks.length} checks`)
} catch(error) { await shot('failure'); throw error }
finally { await b.close();await server.close() }
