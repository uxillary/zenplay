// Real hosted auth and showcase service; isolated owner/visitor browsers, no purchases.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { projectKeys, adminClient } from './hosted-payment-tools.mjs'
const origin=process.argv[2]||'http://127.0.0.1:5192'
assert(['http://127.0.0.1:5192','https://playadfree.games'].includes(origin))
const output='planning/zenplay-2/evidence/showcase-hosted-20261214',c=JSON.parse(await readFile(output+'/candidate.json','utf8'))
const live=origin.startsWith('https:'),label=live?'public-origin':'candidate-browser'
const html=await(await fetch(origin+'/profile/',{cache:'no-store'})).text(),local=await readFile(c.stage+'/dist/profile/index.html','utf8')
const entry=s=>s.match(/type="module"[^>]*src="([^"]+)"/)?.[1]
assert.equal(entry(html),entry(local),'Wrong candidate served')
const keys=projectKeys(),admin=adminClient(keys),email='showcase-browser-'+crypto.randomUUID()+'@example.test',password=crypto.randomUUID()+crypto.randomUUID()
const created=await admin.auth.admin.createUser({email,password,email_confirm:true});assert.equal(created.error,null)
let browser,visitor;const checks=[]
const count=async table=>{const r=await admin.from(table).select('*',{head:true,count:'exact'});assert.equal(r.error,null);return r.count}
const before={payments:await count('support_payments'),events:await count('support_payment_events')}
try{
 const client=createClient(keys.url,keys.publicKey,{auth:{persistSession:false,autoRefreshToken:false}})
 const signed=await client.auth.signInWithPassword({email,password});assert.equal(signed.error,null)
 browser=await openBrowser();visitor=await openBrowser()
 await browser.send('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(origin)})localStorage.setItem('sb-lwdgvjyodnzmfcdrpsbl-auth-token',${JSON.stringify(JSON.stringify(signed.data.session))})`})
 const {navigate,waitFor,evaluate,click,clickText}=browser
 await browser.viewport(390,1000);await navigate(origin+'/profile/')
 await waitFor(`!!document.querySelector('#showcase-name') && [...document.querySelectorAll('button')].some(b=>b.textContent==='Sign out')`)
 await waitFor(`document.querySelector('.zp-hub-visibility')?.textContent==='Private'`)
 assert.equal(await evaluate(`document.querySelector('#showcase-consent').checked`),false)
 assert.equal(await evaluate(`document.querySelector('#showcase-stars').checked||document.querySelector('#showcase-collections').checked`),false)
 await click('#showcase-name');await browser.send('Input.insertText',{text:'The Quiet Collector'})
 await clickText('Preview as a visitor');await waitFor(`!!document.querySelector('dialog[open] .zp-showcase-card')`)
 const preview=await evaluate(`document.querySelector('dialog[open]').textContent`);assert.match(preview,/The Quiet Collector/);assert(!preview.includes(email))
 await clickText('Back to my profile')
 assert.equal(await evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Publish my showcase').disabled`),true)
 // Use the keyboard for the explicit consent control.
 await evaluate(`document.querySelector('#showcase-consent').focus()`)
 await browser.send('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32})
 await browser.send('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32})
 await clickText('Publish my showcase');await waitFor(`!!document.querySelector('.zp-hub-public-link')`)
 const link=await evaluate(`document.querySelector('.zp-hub-public-link').getAttribute('href')`)
 checks.push('Confirmed account starts private with categories and consent unchecked; keyboard consent and preview precede publication')
 for(const width of [320,390]){await browser.viewport(width,1000);assert(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))}
 if(live){await browser.viewport(390,1000);await browser.screenshot(resolve(output,'live-profile-390.png'),true)}
 await visitor.viewport(390,1000);await visitor.navigate(origin+link);await visitor.waitFor(`!!document.querySelector('.zp-showcase-card')`)
 const text=await visitor.evaluate('document.body.textContent');assert.match(text,/The Quiet Collector/);assert(!text.includes(email));assert.doesNotMatch(text,/Order reference|Online account|Sign out|£/)
 assert.equal(await visitor.evaluate(`document.querySelector('meta[name=robots]').content`),'noindex,follow')
 assert.equal(await visitor.evaluate(`new URL(location.href).searchParams.getAll('showcase').length`),1)
 assert.equal(await visitor.evaluate(`document.querySelectorAll('.zp-showcase-signature,.zp-showcase-collections article').length`),0)
 assert.equal(await visitor.evaluate(`localStorage.getItem('sb-lwdgvjyodnzmfcdrpsbl-auth-token')`),null)
 assert(await visitor.evaluate(`document.documentElement.scrollWidth<=innerWidth+1`))
 if(live)await visitor.screenshot(resolve(output,'live-public-showcase-390.png'),true)
 checks.push('Independent signed-out visitor sees the chosen name, no unowned extras or account/payment information; mobile layout fits and indexing stays disabled')
 await clickText('Make private');await waitFor(`!document.querySelector('.zp-hub-public-link')`)
 await visitor.navigate(origin+link);await visitor.waitFor(`document.body.textContent.includes('This collection isn’t available.')`)
 checks.push('Make private immediately withdraws the showcase from a fresh anonymous read')
 const checkoutRequests=[browser,visitor].flatMap(b=>b.events).filter(e=>e.method==='Network.requestWillBeSent'&&e.params.request.url.includes('/create-profile-checkout')).length
 assert.equal(checkoutRequests,0)
 for(const b of [browser,visitor])assert.deepEqual(b.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 const after={payments:await count('support_payments'),events:await count('support_payment_events')};assert.deepEqual(after,before)
 await writeFile(output+'/'+label+'.json',JSON.stringify({at:new Date().toISOString(),origin,candidateSha256:c.candidateSha256,checks,before,after,checkoutRequests,temporaryAccountRemoved:true},null,2))
 console.log(JSON.stringify({origin,checks:checks.length,checkoutRequests,before,after}))
}finally{
 await browser?.close();await visitor?.close()
 const removed=await admin.auth.admin.deleteUser(created.data.user.id);assert.equal(removed.error,null)
}
