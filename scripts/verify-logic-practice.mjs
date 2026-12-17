import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL('../planning/zenplay-2/evidence/organic-logic-practice-20261217/', import.meta.url)
await mkdir(output, { recursive: true })
const paths = ['/discover/nonogram-overlap-technique/', '/discover/mahjong-free-tiles/']
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser(), { navigate, waitFor, evaluate, viewport, click, send } = browser
const layouts = []
const captures = process.env.ZENPLAY_LOGIC_CAPTURES !== '0'
const open = async path => { await navigate(origin + path); await waitFor(`!!document.querySelector('.zp-logic-practice') && history.state?.zenplayNavigationVersion===2`) }
const status = () => evaluate(`document.querySelector('.zp-logic-practice [role=status]').textContent`)
const clues = async value => {
  await evaluate(`{const input=document.querySelector('.zp-nonogram-practice input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,${JSON.stringify(value)});input.dispatchEvent(new Event('input',{bubbles:true}))}`)
}
let phase = 'layout and initial HTML'
try {
  await send('Network.setBlockedURLs', { urls: ['*create-profile-checkout*', '*create-support-checkout*'] })
  for (const path of paths) {
    const html = await (await fetch(origin + path)).text()
    assert(html.includes('zp-logic-practice') && html.includes('href="/install/"'))
    await open(path)
    assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + path)
    for (const width of [320, 390, 1440]) for (const scale of [1, 2]) {
      await viewport(width, 1000); await evaluate(`document.documentElement.style.setProperty('--zen-ui-scale','${scale}')`)
      assert(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), `${path}/${width}/${scale}`)
      layouts.push({ path, width, scale })
    }
    await evaluate(`document.documentElement.style.removeProperty('--zen-ui-scale')`)
    for (const theme of ['dark', 'high-contrast']) {
      await viewport(390,1000); await evaluate(`document.documentElement.classList.add('${theme}')`)
      assert(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
      assert(await evaluate(`getComputedStyle(document.querySelector('.zp-logic-practice')).color!==getComputedStyle(document.querySelector('.zp-logic-practice')).backgroundColor`))
      await evaluate(`document.documentElement.classList.remove('${theme}')`)
    }
  }
  phase = 'Mahjong rules and keyboard'
  assert.match(await status(), /blocked.*Both left and right/)
  await evaluate(`document.querySelector('.zp-mahjong-practice input').focus()`)
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 })
  await waitFor(`document.querySelector('.zp-mahjong-practice [role=status]').textContent.includes('Target is free')`)
  await click('.zp-mahjong-practice label:nth-child(3) input')
  await waitFor(`document.querySelector('.zp-mahjong-practice [role=status]').textContent.includes('A higher tile covers')`)
  await click('.zp-mahjong-practice button'); assert.match(await status(), /blocked.*Both left and right/)
  await evaluate(`document.querySelector('.zp-mahjong-practice').scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
  if (captures) await browser.screenshot(new URL('mahjong-phone.png', output))
  phase = 'Nonogram custom clues and contradiction'
  await open(paths[0]); await viewport(390,1000)
  assert.match(await status(), /4 possible arrangements. 4 squares must be filled; 0 must be empty/)
  await click('.zp-practice-line button'); await click('.zp-practice-line button')
  assert.match(await status(), /3 possible arrangements/)
  await evaluate(`document.querySelector('.zp-nonogram-practice select').value='5';document.querySelector('.zp-nonogram-practice select').dispatchEvent(new Event('change',{bubbles:true}))`)
  await clues('2 1'); await waitFor(`document.querySelector('.zp-line-status').textContent.includes('3 possible arrangements. 1 square must be filled')`)
  await clues('0 2'); await waitFor(`document.querySelector('.zp-line-status').textContent.includes('0 alone')`)
  assert.equal(await evaluate(`document.querySelectorAll('.zp-line-example').length`), 1)
  await clues('5'); await click('.zp-practice-line button'); await click('.zp-practice-line button')
  await waitFor(`document.querySelector('.zp-line-status').textContent.includes('No arrangement fits')`)
  await click('.zp-nonogram-practice > button'); await waitFor(`document.querySelector('.zp-line-status').textContent.includes('4 possible arrangements')`)
  await evaluate(`document.querySelector('.zp-nonogram-practice').scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
  if (captures) await browser.screenshot(new URL('nonogram-phone.png', output))
  phase = 'actual game/install navigation'
  for (const [path, game, selector] of [[paths[0],'nonograms','.np-board'],[paths[1],'mahjong','.mahjong-board']]) {
    await navigate(origin + '/guides/' + game + '/'); await waitFor(`history.state?.zenplayNavigationVersion===2`)
    assert(await evaluate(`!!document.querySelector('a[href="${path}"]')`))
    await open(path); await evaluate(`document.querySelector('.zp-play-next .zp-primary-link').scrollIntoView({block:'center'})`); await click('.zp-play-next .zp-primary-link')
    await waitFor(`location.pathname==='/games/${game}/' && !!document.querySelector('${selector}')`)
    await open(path); await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`); await click('.zp-play-next a[href="/install/"]')
    await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
  }
  await navigate(origin + '/discover/'); await waitFor(`history.state?.zenplayNavigationVersion===2`)
  for (const path of paths) assert(await evaluate(`!!document.querySelector('section[aria-labelledby="common-questions"] a[href="${path}"]')`))
  phase = 'offline reopening'
  await waitFor(`!!navigator.serviceWorker.controller`)
  const saveSnapshot = () => evaluate(`new Promise((resolve,reject)=>{const request=indexedDB.open('zenplay-local');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result;Promise.all(['gameSaves','statistics','progression'].map(name=>new Promise((done,fail)=>{const read=db.transaction(name,'readonly').objectStore(name).getAll();read.onsuccess=()=>done([name,read.result]);read.onerror=()=>fail(read.error)}))).then(data=>{db.close();resolve(JSON.stringify(Object.fromEntries(data)))},reject)}})`)
  await waitFor(async () => { const saves = JSON.parse(await saveSnapshot()).gameSaves; return ['mahjong','nonograms'].every(id => saves.some(save => save.gameId === id)) })
  const savesBefore = await saveSnapshot()
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await open(paths[0]); await click('.zp-practice-line button'); await waitFor(`document.querySelector('.zp-line-status').textContent.includes('1 possible arrangement')`)
  await open(paths[1]); await click('.zp-mahjong-practice input'); await waitFor(`document.querySelector('.zp-mahjong-practice [role=status]').textContent.includes('Target is free')`)
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  assert.equal(await saveSnapshot(), savesBefore, 'Lessons preserve the actual saved games and records')
  const errors = browser.events.filter(e => e.method === 'Runtime.exceptionThrown' || e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
  assert.deepEqual(errors, [])
  const checkoutRequests = browser.events.filter(e => e.method === 'Network.requestWillBeSent' && /create-(profile|support)-checkout/.test(e.params.request.url)).length
  assert.equal(checkoutRequests, 0)
  await writeFile(new URL('browser-checks.json', output), JSON.stringify({ paths, layouts, themes: ['dark','high-contrast'], checks: ['initial HTML/canonical', 'keyboard and Mahjong blockers', 'custom Nonogram clues, crosses, invalid clues and contradictions', 'inbound links and game/install navigation', 'offline reopening and interaction', 'exact IndexedDB saves/statistics/progression preservation with both real game saves present'], screenshots: captures ? 2 : 0, errors, checkoutRequests }, null, 2))
  console.log('PASS logic resources: 12 layouts, themes, keyboard, rules, links, games/install, offline and actual saved-game preservation')
} catch (error) { console.error('Logic practice phase: ' + phase); throw error }
finally { await browser.close(); await new Promise(resolve => server.httpServer.close(resolve)) }
