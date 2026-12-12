// First-release scope: built free/offline app, no cloud sync or live checkout.
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'
import {preview} from 'vite'
import {openBrowser} from '../planning/zenplay-2/tools/browser.mjs'
const output=new URL('../planning/zenplay-2/evidence/release-readiness-20261212/free-build/',import.meta.url)
await mkdir(output,{recursive:true})
const server=await preview({preview:{host:'127.0.0.1',port:0}}),browser=await openBrowser()
const origin=`http://127.0.0.1:${server.httpServer.address().port}`,checks=[]
try{
  await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(origin)}&&!localStorage.getItem('zenplay-local-profile'))localStorage.setItem('zenplay-local-profile',JSON.stringify({version:1,profile:{schemaVersion:1,profileId:'release-local-fixture',displayName:'Release check',createdAt:'2026-12-12T00:00:00Z',favouriteGameId:'solitaire',visibility:'private'}}));`})
  await browser.send('Browser.setDownloadBehavior',{behavior:'deny'})
  await browser.viewport(1440,1000);await browser.navigate(origin+'/')
  await browser.waitFor(`!!document.querySelector('.zp-home-options')`)
  await browser.screenshot(new URL('home-desktop.png',output),true)
  await browser.viewport(390,1000);await browser.navigate(origin+'/profile/')
  await browser.waitFor(`document.querySelector('.zen-continuity')?.textContent.includes('Cloud saves are not available yet')`)
  await browser.waitFor(`document.body.textContent.includes('Release check')`)
  assert.equal(await browser.evaluate(`[...document.querySelectorAll('button')].some(b=>['Sync now','Connect this progress','Use separate progress'].includes(b.textContent.trim()))`),false)
  assert.equal(await browser.evaluate(`document.querySelector('.zen-continuity').textContent.includes('On this device')`),true)
  checks.push('Public build exposes local progress/export and no deferred cloud-save controls')
  await browser.screenshot(new URL('profile-local-only-phone.png',output),true)
  await browser.evaluate(`(()=>{const create=URL.createObjectURL.bind(URL);URL.createObjectURL=blob=>{window.__releaseExport=blob;return create(blob)}})()`)
  await browser.clickText('Export progress')
  await browser.waitFor(`window.__releaseExport instanceof Blob`)
  const exported=await browser.evaluate(`window.__releaseExport.text().then(JSON.parse)`)
  assert.equal(exported.format,'zenplay-player-export')
  assert.equal(JSON.parse(exported.localProfile).profile.displayName,'Release check')
  assert.doesNotMatch(JSON.stringify(exported),/access_token|refresh_token|service_role|(?:sk|rk)_live_/)
  checks.push('Guest/local profile can export progress without account tokens or commercial credentials')
  await browser.navigate(origin+'/support/')
  await browser.waitFor(`document.querySelector('.zp-support')?.textContent.includes('Preview · payments are not available')`)
  assert.equal(await browser.evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent.startsWith('Continue with')).disabled`),true)
  checks.push('Public checkout remains disabled')
  await browser.navigate(origin+'/games/solitaire/')
  await browser.waitFor(`!!document.querySelector('.zen-solitaire-table')`)
  await browser.screenshot(new URL('solitaire-phone.png',output),true)
  assert.equal(await browser.evaluate(`document.documentElement.scrollWidth<=innerWidth+1`),true)
  assert.equal(browser.events.some(e=>e.method==='Network.requestWillBeSent'&&/player_continuity|sync_player_continuity/.test(e.params.request.url)),false)
  assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
  checks.push('No continuity API requests or runtime exceptions during free-profile/support/game navigation')
  await writeFile(new URL('checks.json',output),JSON.stringify({at:new Date().toISOString(),checks,screenshots:3,cloudSaveSyncReleased:false,liveCheckoutEnabled:false,paidServicesAdded:false},null,2)+'\n')
  console.log(`PASS free release: ${checks.length} checks; three screenshots; cloud sync and live checkout disabled`)
}finally{browser.close();await new Promise(r=>server.httpServer.close(r))}
