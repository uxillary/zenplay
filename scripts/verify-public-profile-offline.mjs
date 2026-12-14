// Public-origin PWA readiness/reload, no accounts or remote writes.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {openBrowser,pause} from '../planning/zenplay-2/tools/browser.mjs'
const output='planning/zenplay-2/evidence/profile-policy-published-20261214'
const browser=await openBrowser()
try{
 await browser.send('Network.enable');await browser.send('Log.enable')
 await browser.navigate('https://playadfree.games/profile/')
 await browser.waitFor("!!document.querySelector('.zp-stars')")
 const state=()=>browser.evaluate(`(async()=>({secure:isSecureContext,controller:!!navigator.serviceWorker.controller,registrations:(await navigator.serviceWorker.getRegistrations()).map(r=>({scope:r.scope,active:r.active?.state,installing:r.installing?.state,waiting:r.waiting?.state}))}))()`)
 console.log(JSON.stringify({initial:await state()}))
 let ready=false
 for(let i=0;i<45;i++){if((await state()).registrations.some(r=>r.active==='activated')){ready=true;break}await pause(1000)}
 assert(ready,'Public worker failed to activate')
 // A worker installed on a first visit need not control that original document.
 await browser.navigate('https://playadfree.games/games/solitaire/')
 await browser.waitFor('!!navigator.serviceWorker.controller')
 await browser.waitFor("!!document.querySelector('.zen-solitaire-table')")
 await browser.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
 await browser.send('Page.reload');await browser.waitFor("!!document.querySelector('.zen-solitaire-table')")
 const report={at:new Date().toISOString(),activatedBeforeNavigation:true,controlledDocument:true,actualPublicOfflineSolitaireReopen:true,accountsUsed:0,physicalPhoneTest:false}
 await writeFile(output+'/offline.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
}catch(error){
 const logs=browser.events.filter(e=>['Log.entryAdded','Runtime.consoleAPICalled'].includes(e.method))
 await writeFile(output+'/offline-failure.json',JSON.stringify({at:new Date().toISOString(),error:String(error),logs},null,2)+'\n')
 console.log(JSON.stringify({error:String(error),logs}));throw error
}finally{await browser.close()}
