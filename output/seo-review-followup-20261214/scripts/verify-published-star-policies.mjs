import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import {openBrowser,pause} from '../planning/zenplay-2/tools/browser.mjs'
import {liveStarPurchaseTerms} from '../supabase/functions/_shared/profileStarTerms.ts'
const output='planning/zenplay-2/evidence/star-confirmation-20261214/',published=JSON.parse(await readFile(output+'policy-published.json','utf8')),candidate=JSON.parse(await readFile(output+'policy-candidate.json','utf8'))
const config=await readFile(join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8'),token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)[1]
const response=await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay',{headers:{Authorization:`Bearer ${token}`}}),data=await response.json();assert(response.ok&&data.success)
const project=data.result;assert(project.canonical_deployment.id.startsWith(published.deploymentPrefix));assert.equal(project.canonical_deployment.latest_stage.status,'success')
for(const name of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_PROFILE_STARS_MODE','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!project.deployment_configs.production.env_vars[name]?.value)
assert(!project.deployment_configs.production.web_analytics_tag&&!project.deployment_configs.production.web_analytics_token)
const artifactSha=JSON.parse(await readFile(output+'policy-artifacts.json','utf8')),checks=[],pages=[]
await Promise.all([['/','index.html'],['/privacy/','privacy/index.html'],['/profile-stars/terms/','profile-stars/terms/index.html'],['/support/','support/index.html']].map(async([path,file])=>{
 const r=await fetch('https://playadfree.games'+path,{headers:{'Cache-Control':'no-cache'}}),html=await r.text();assert.equal(r.status,200);assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(html))
 // The existing CDN adds inert agent-discovery metadata to transformable
 // pages. Policy/privacy have no-transform and must match byte for byte.
 const exact=['/privacy/','/profile-stars/terms/'].includes(path)
 const comparable=exact?html:html.replace(/<meta name="agent:[^"]+" content="[^"]*">/g,'')
 assert.equal(createHash('sha256').update(comparable).digest('hex'),artifactSha[file],file+' must match reviewed candidate')
 if(path!=='/'){assert.match(r.headers.get('x-robots-tag')??'',/noindex/);assert.match(html,/name="robots" content="noindex,follow"/)}else assert.match(html,/name="robots" content="index,follow"/)
 if(['/privacy/','/profile-stars/terms/'].includes(path)){assert.match(r.headers.get('cache-control')??'',/no-transform/);assert(!html.includes('/cdn-cgi/scripts/'));assert(html.includes('support@adamj.link'));assert(html.includes('Live checkout is disabled'))}
 if(path==='/privacy/')assert(html.includes('href="/profile-stars/terms/"'))
 if(path==='/support/')assert(html.includes('Live payments remain unavailable'))
 pages.push({path,status:r.status,matchesCandidate:true,comparison:exact?'exact bytes':'excluding existing inert CDN discovery metadata',analyticsBeacon:false})
}))
const robots=await(await fetch('https://playadfree.games/robots.txt')).text(),sitemap=await(await fetch('https://playadfree.games/sitemap.xml')).text();assert(robots.includes('Allow: /'));assert.equal((sitemap.match(/<loc>/g)??[]).length,21);assert(!sitemap.includes('/profile-stars/'))
const alias=await fetch(published.deploymentUrl+'/');assert.match(alias.headers.get('x-robots-tag')??'',/noindex/)
checks.push('Policy/privacy match approved artifact hashes exactly; home/support match excluding existing inert CDN discovery metadata; indexing, 21-URL sitemap, private-route noindex, readable contact and analytics-off preserved')
const downloads=resolve('node_modules/.cache/star-policy-public-download-'+crypto.randomUUID());await mkdir(downloads,{recursive:true})
const browser=await openBrowser()
try{
 await browser.viewport(390,1050,true);await browser.navigate('https://playadfree.games/profile-stars/terms/');await browser.waitFor(`history.state?.zenplayNavigationVersion===2 && !!document.querySelector('#star-policy-title')`)
 assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),true)
 await browser.screenshot(resolve(output,'published-policy-phone.png'))
 await browser.send('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:downloads});await browser.clickText('Save complete purchase terms')
 let files=[];for(let i=0;i<50;i++){files=(await readdir(downloads)).filter(f=>f.endsWith('.txt'));if(files.length)break;await pause(100)}
 assert.equal(files.length,1);assert.equal(await readFile(join(downloads,files[0]),'utf8'),liveStarPurchaseTerms)
 await browser.clickText('Privacy notice');await browser.waitFor(`location.pathname==='/privacy/'&&!!document.querySelector('#privacy-title')`)
 await browser.click('a[href="/profile-stars/terms/"]');await browser.waitFor(`location.pathname==='/profile-stars/terms/'&&!!document.querySelector('#star-policy-title')`)
 assert.deepEqual(browser.events.filter(e=>e.method==='Runtime.exceptionThrown'),[])
 checks.push('Actual public 390px browser: policy deep link hydrates, no overflow, exact complete terms download, privacy-to-policy navigation; no uncaught errors')
}finally{await browser.close()}
const report={at:new Date().toISOString(),deploymentId:project.canonical_deployment.id,previousDeployment:candidate.previousDeployment,checks,pages,publicIndexingPreserved:true,analyticsDisabled:true,liveCheckoutEnabled:false,paidServicesAdded:false,screenshots:1}
await writeFile(output+'public-verification.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
