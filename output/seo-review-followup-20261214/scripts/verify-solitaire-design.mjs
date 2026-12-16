// M19I's complete 52-card save fixtures and native CDP gestures, using ZP2's isolated browser.
// --before captures the unmodified branch without enforcing the recovered design contract.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'vite'
import { openBrowser, pause } from '../planning/zenplay-2/tools/browser.mjs'

const before = process.argv.includes('--before')
const phase = before ? 'before' : 'after'
const output = new URL(process.env.ZENPLAY_DESIGN_EVIDENCE || `../planning/zenplay-2/evidence/solitaire-recovery/${phase}/`, import.meta.url)
await mkdir(output, { recursive: true })
// A development reload can replace the document between pointer coordinates or
// while a modal is being resized. Acceptance fixtures must stay on one build.
const server = await createServer({ cacheDir: process.env.ZENPLAY_DESIGN_CACHE_DIR,
  optimizeDeps: { entries: ['index.html'] },
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
})
await server.listen()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { evaluate, navigate, viewport, send, waitFor, clickText } = browser
const results = []
const captures = []
const shot = async (name, full = false) => {
  const requested = process.env.ZENPLAY_DESIGN_CAPTURES
  if (requested === '0' || (requested && requested !== 'all' && !requested.split(',').includes(name))) return
  await browser.screenshot(new URL(`${name}.png`, output), full)
  captures.push(name)
}
let lastInteraction
const open = async () => {
  await navigate(`${origin}/games/solitaire/`)
  await waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  // The card entrance animation scales the real hitboxes. Wait for its actual
  // completion rather than measuring/dragging at an arbitrary timer boundary.
  await evaluate(`(async()=>{
    await document.fonts.ready
    await new Promise(done=>requestAnimationFrame(done))
    const animations=document.querySelector('.zen-solitaire-table').getAnimations({subtree:true})
      .filter(animation=>animation.effect?.getComputedTiming().endTime!==Infinity)
    await Promise.allSettled(animations.map(animation=>animation.finished))
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  })()`)
  await evaluate('window.scrollTo(0,0)')
}
const saved = () => evaluate(`import('/src/persistence/database.ts').then(x=>x.localDatabase.getSave('solitaire'))`)
// Retains every unique card, unlike DOM-clone layout tests. Courts is a visual fixture,
// matching M19I: its foundations deliberately showcase pictures rather than legal ordering.
const fixture = async (kind = 'long', settings = {}) => {
  await evaluate(`(async () => {
    const { localDatabase } = await import('/src/persistence/database.ts')
    const { defaultSettings, serializeSettings } = await import('/src/lib/settings.ts')
    const { createInitialState } = await import('/src/games/solitaire/model/deal.ts')
    const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'], suits=['clubs','diamonds','hearts','spades']
    const deck=suits.flatMap(suit=>ranks.map(rank=>({id:suit+'-'+rank,rank,suit,faceUp:true})))
    const take=(rank,suit)=>deck.splice(deck.findIndex(x=>x.rank===rank&&x.suit===suit),1)[0]
    let game={tableau:[[],[],[],[],[],[],[]],foundations:[[],[],[],[]],waste:[],stock:[],history:[]}
    if (${JSON.stringify(kind)}==='courts') {
      for(let i=0;i<12;i++) {
        const card=take(['J','Q','K'][Math.floor(i/4)],suits[i%4])
        if(i<7)game.tableau[i].push(card)
        else if(i===7)game.waste.push(card)
        else game.foundations[i-8].push(card)
      }
    } else if (${JSON.stringify(kind)}==='new') game=createInitialState()
    else {
      game.tableau[0]=[...ranks].reverse().map((rank,i)=>take(rank,i%2?'hearts':'spades'))
      game.tableau[2]=[take('A','clubs')];game.tableau[3]=[take('10','clubs')]
      game.waste=[take('9','diamonds')]
    }
    if (${JSON.stringify(kind)}!=='new') game.stock=deck.map(x=>({...x,faceUp:false}))
    const now=new Date().toISOString()
    await localDatabase.putSave({schemaVersion:1,gameId:'solitaire',sessionId:'design-'+${JSON.stringify(kind)},createdAt:now,updatedAt:now,state:{gameState:game,drawMode:'one'}})
    localStorage.setItem('zenplay-settings',serializeSettings({...defaultSettings,...${JSON.stringify(settings)}}))
  })()`)
  await open()
}
const geometry = () => evaluate(`(() => {
  const cards=[...document.querySelectorAll('.zen-card-grid .zen-playing-card')], c=cards[0].getBoundingClientRect()
  const columns=[...document.querySelector('.zen-card-grid').children].map(x=>{const r=x.getBoundingClientRect();return {x:r.x,right:r.right}})
  const read=x=>{const s=getComputedStyle(x);return {font:s.fontSize,direction:s.flexDirection,background:s.backgroundColor}}
  return {viewport:innerWidth,page:document.documentElement.scrollWidth,cardWidth:c.width,cardHeight:c.height,columns,corner:read(document.querySelector('.zen-card-corner')),scrollY}
})()`)
const composition = () => evaluate(`(() => {
  const cards=[...document.querySelectorAll('.zen-solitaire-table .zen-card-face')]
  return cards.map(c=>{
    const index=c.querySelector('.zen-card-corner--top'), suit=index.querySelector('svg'), rank=index.querySelector('span')
    const a=rank.getBoundingClientRect(),b=suit.getBoundingClientRect(),s=getComputedStyle(index), cs=getComputedStyle(suit)
    const next=c.parentElement.nextElementSibling?.querySelector('.zen-playing-card')?.getBoundingClientRect()
    return {top:c.querySelectorAll('.zen-card-corner--top').length,bottom:c.querySelectorAll('.zen-card-corner--bottom').length,hero:c.querySelectorAll('.zen-card-hero-suit').length,portrait:c.querySelector('.zen-card-portrait')?.getAttribute('viewBox'),heritage:!!c.querySelector('.zen-card-art--heritage'),extraSuit:[...c.querySelectorAll('.zen-card-accessible-suit')].filter(x=>getComputedStyle(x).display!=='none').length,direction:s.flexDirection,background:s.backgroundColor,suitRatio:parseFloat(cs.width)/parseFloat(s.fontSize),suitBelow:b.y>=a.bottom,exposed:!next||b.bottom<=next.y+.1}
  })
})()`)
const assertComposition = async (courts = false, contrast = false) => {
  const cards = await composition()
  assert.ok(cards.length)
  for (const c of cards) {
    assert.equal(c.top, 1); assert.equal(c.bottom, 0)
    assert.equal(c.direction, 'column'); assert.ok(c.suitBelow)
    assert.ok(Math.abs(c.suitRatio - .86) < .015, JSON.stringify(c))
    assert.ok(c.exposed, `Covered suit must remain fully exposed: ${JSON.stringify(c)}`)
    assert.equal(c.extraSuit, contrast && (c.portrait || c.heritage) ? 1 : 0)
    if (c.portrait) assert.equal(c.portrait, '70 0 280 345')
    if (!c.portrait && !c.heritage) { assert.equal(c.hero, 1); assert.equal(c.background, 'rgba(0, 0, 0, 0)') }
  }
  if (courts) assert.equal(cards.filter(c=>c.portrait || c.heritage).length,12)
}
const point = selector => evaluate(`(() => {const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+10}})()`)
const drag = async (name, touch = true, cancel = false, style = {}) => {
  console.log(`Checking ${name}`)
  await fixture('long', style)
  const source='[data-solitaire-drop="tableau:0"] .zen-card-draggable'
  const a=await point(source),b=await point('[data-solitaire-drop="tableau:1"]')
  lastInteraction=await evaluate(`(() => { const hit=document.elementFromPoint(${a.x},${a.y});return {source:${JSON.stringify(a)},destination:${JSON.stringify(b)},sourceHit:hit?.closest('.zen-card-draggable')?.getAttribute('aria-label'),hitTag:hit?.tagName,hitClass:hit?.className,scrollY,timeOrigin:performance.timeOrigin} })()`)
  assert.ok(await evaluate(`document.querySelector(${JSON.stringify(source)}).contains(document.elementFromPoint(${a.x},${a.y}))`),'Drag start must hit the exposed card, not an overlay or moving layout')
  const event=(type,p)=>touch?send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:1}]:[]}):send('Input.dispatchMouseEvent',{type,...p,button:'left',buttons:type==='mouseReleased'?0:1,clickCount:1})
  await event(touch?'touchStart':'mousePressed',a)
  for(let i=1;i<=8;i++){await event(touch?'touchMove':'mouseMoved',{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8});await pause(20)}
  await waitFor(`!!document.querySelector('.zen-drag-layer')`)
  if (!before) {
    const appearance=await evaluate(`(() => {
      const a=[...document.querySelectorAll('[data-solitaire-drop="tableau:0"] .zen-playing-card')],b=[...document.querySelectorAll('.zen-drag-layer .zen-playing-card')]
      const read=x=>{const s=getComputedStyle(x),i=x.querySelector('.zen-card-corner'),c=getComputedStyle(i);return {width:s.width,height:s.height,font:c.fontSize,direction:c.flexDirection,backing:c.backgroundColor,border:s.border,portrait:x.querySelector('.zen-card-portrait')?.outerHTML,hero:x.querySelector('.zen-card-hero-suit')?.outerHTML,suit:getComputedStyle(i.querySelector('svg')).width}}
      return {source:a.map(read),preview:b.map(read),hidden:document.querySelector('.zen-drag-layer').getAttribute('aria-hidden')}
    })()`)
    assert.equal(appearance.hidden,'true')
    assert.equal(appearance.preview.length,appearance.source.length)
    for(const [i,preview] of appearance.preview.entries()) {
      const source=appearance.source[i]
      for(const key of ['width','height','font','suit']) {
        assert.ok(Math.abs(parseFloat(preview[key])-parseFloat(source[key]))<.02,`${key}: ${preview[key]} vs ${source[key]}`)
        delete preview[key];delete source[key]
      }
      assert.deepEqual(preview,source)
    }
  }
  await shot(name)
  await event(touch?(cancel?'touchCancel':'touchEnd'):'mouseReleased',touch?undefined:b)
  await waitFor(`!document.querySelector('.zen-drag-layer')`)
  await waitFor(async()=> (await saved()).state.gameState.history.length===(cancel?0:1))
  if(!cancel){assert.equal((await saved()).state.gameState.tableau[1].length,13);await clickText('Undo',touch);await waitFor(async()=> (await saved()).state.gameState.tableau[0].length===13)}
}

try {
  await viewport(390,850)
  await open()
  if(!process.argv.includes('--drag-only')) {
  // Actual missing local preference, rather than merely serializing defaultSettings.
  await evaluate(`localStorage.removeItem('zenplay-settings')`)
  await open()
  const fresh = await evaluate(`document.querySelector('.zen-solitaire-table').dataset.cardFaces`)
  await shot('fresh-default-390')
  results.push({freshDefault:fresh})
  if(!before) assert.equal(fresh,'simplified')
  for(const width of [320,360,390,430,768,1280]) {
    await viewport(width,850)
    await fixture('new',{solitaireCardFaces:'simplified'})
    await shot(`new-${width}`)
    const g=await geometry()
    if(!before){assert.ok(g.page<=width);assert.ok(Math.abs(g.cardHeight/g.cardWidth-1.4)<.02);assert.equal(g.columns.length,7);assert.ok(g.columns.every(c=>c.x>=0&&c.right<=width));if(width===320)assert.ok(g.cardWidth>=41.3);if(width===390)assert.ok(g.cardWidth>=51.3);await assertComposition()}
    if(!before) {
      await clickText('Menu')
      const modal=await geometry()
      assert.equal(modal.cardWidth,g.cardWidth);assert.deepEqual(modal.columns,g.columns)
      await clickText('Close menu')
    }
    await fixture('long',{solitaireCardFaces:'simplified'})
    await shot(`long-${width}`)
    if(!before)await assertComposition()
    if(!before && width===390) {
      await shot('long-full-390',true)
      await evaluate(`document.querySelector('[data-solitaire-drop="tableau:0"] .absolute:last-of-type')?.scrollIntoView({block:'end'})`)
      await evaluate(`window.scrollTo(0,document.documentElement.scrollHeight)`)
      await shot('long-bottom-390')
      const bottom=await evaluate(`(()=>{const cards=document.querySelectorAll('[data-solitaire-drop="tableau:0"] .zen-playing-card');return {bottom:cards[cards.length-1].getBoundingClientRect().bottom,rail:document.querySelector('.zen-solitaire-toolbar').getBoundingClientRect().top}})()`)
      assert.ok(bottom.bottom<=bottom.rail+1,JSON.stringify(bottom))
    }
    results.push({width,geometry:g,long:await geometry()})
  }
  await viewport(390,850)
  for(const collection of ['classic','heritage'])for(const style of ['classic','large-print']) {
    await fixture('courts',{solitaireCollection:collection,solitaireCardFaces:'simplified',solitaireCardStyle:style})
    await shot(`courts-${collection}-${style}-390`)
    if(!before)await assertComposition(true)
  }
  await fixture('courts',{solitaireCardFaces:'traditional'})
  await shot('courts-traditional-390')
  await fixture('long',{solitaireCardFaces:'traditional'})
  await shot('traditional-390')
  if(!before)assert.ok(await evaluate(`!!document.querySelector('[data-face-layout="traditional"]')`))
  await fixture('long',{solitaireCardFaces:'simplified',solitaireCardStyle:'large-print',highContrast:true})
  await shot('accessible-390')
  if(!before)await assertComposition(false,true)
  }
  await drag('drag-390',true,false,{solitaireCardFaces:'simplified'})
  await drag('accessible-drag-390',true,false,{solitaireCardFaces:'simplified',solitaireCardStyle:'large-print',highContrast:true})
  if(!before){
    await drag('heritage-drag-390',true,true,{solitaireCardFaces:'simplified',solitaireCollection:'heritage'})
    // Restore only the face preference: leave cosmetics and game state exact.
    await fixture('long',{solitaireCardFaces:'traditional',solitaireCollection:'heritage',solitaireTableTheme:'burgundy',solitaireCardStyle:'large-print'})
    const game=await saved()
    await clickText('Appearance')
    await waitFor(`!!document.querySelector('dialog:modal')`)
    await evaluate(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='Use recommended Simplified faces').scrollIntoView({block:'center',behavior:'instant'})`)
    await shot('recommended-appearance-390')
    await viewport(320,850)
    await waitFor(`!!document.querySelector('dialog:modal')`)
    await shot('recommended-appearance-320')
    assert.ok(await evaluate(`document.querySelector('dialog:modal').scrollWidth<=document.querySelector('dialog:modal').clientWidth+2`))
    await viewport(390,850)
    await clickText('Use recommended Simplified faces')
    await evaluate(`document.querySelector('dialog:modal').close()`)
    await open()
    const settings=await evaluate(`JSON.parse(localStorage.getItem('zenplay-settings')).settings`)
    assert.equal(settings.solitaireCardFaces,'simplified');assert.equal(settings.solitaireCollection,'heritage');assert.equal(settings.solitaireTableTheme,'burgundy');assert.equal(settings.solitaireCardStyle,'large-print')
    assert.deepEqual((await saved()).state,game.state)
    await viewport(1280,850,false)
    await drag('mouse-drag-1280',false,false,{solitaireCardFaces:'simplified'})
    results.push({nativeDragUndoCancel:'PASS',previewAppearance:'PASS',recommendedPreferenceOnly:'PASS'})
  }
  await writeFile(new URL('results.json',output),JSON.stringify({browser:browser.version,phase,results,captures},null,2)+'\n')
  console.log(`PASS Solitaire design ${phase}: ${results.length} checks. Evidence: ${output.pathname}`)
} catch(error) {
  const diagnostics={lastInteraction,documents:browser.events.filter(e=>e.method==='Network.requestWillBeSent'&&e.params.type==='Document').map(e=>({url:e.params.request.url,initiator:e.params.initiator.type,stack:e.params.initiator.stack?.callFrames?.slice(0,3)})),reloads:browser.events.filter(e=>e.method==='Network.webSocketFrameReceived'&&/full-reload|reload/i.test(e.params.response.payloadData)).map(e=>e.params.response.payloadData)}
  await writeFile(new URL('failure.json',output),JSON.stringify(diagnostics,null,2)+'\n')
  console.error('Design failure context',await evaluate(`({url:location.href,buttons:[...document.querySelectorAll('button')].map(x=>x.textContent.trim()),body:document.body.textContent.slice(-1000)})`))
  await shot('failure')
  throw error
} finally { await browser.close();await server.close() }
