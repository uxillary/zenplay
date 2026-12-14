// Read-only public artifact/configuration verification. No provider writes.
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {productionProject} from './profile-policy-release-tools.mjs'
const output='planning/zenplay-2/evidence/showcase-hosted-20261214'
const c=JSON.parse(await readFile('planning/zenplay-2/evidence/showcase-hosted-20261214/candidate.json','utf8'))
const published=JSON.parse(await readFile(output+'/published.json','utf8'))
const p=await productionProject();assert.equal(p.canonical_deployment.id,published.deploymentId)
assert.equal(p.canonical_deployment.latest_stage.status,'success')
const vars=p.deployment_configs.production.env_vars
assert.equal(vars.VITE_ACCOUNT_SYNC_ENABLED?.value,'true');assert.equal(vars.VITE_PROFILE_STARS_MODE?.value,'live');assert.equal(vars.VITE_PROFILE_REVIEW_ONLY?.value,'true')
assert.equal(vars.VITE_PUBLIC_SHOWCASES_ENABLED?.value,'true');for(const key of ['VITE_SUPPORT_CHECKOUT_MODE','VITE_PROFILE_STARS_PREVIEW','VITE_ZENPLAY_LIVE_CHECKOUT'])assert(!vars[key]?.value)
assert(!p.deployment_configs.production.web_analytics_tag&&!p.deployment_configs.production.web_analytics_token)
const sha=x=>createHash('sha256').update(x).digest('hex')
const checks=[],pages=[]
const results=await Promise.allSettled([['/','index.html'],['/profile/','profile/index.html'],['/profile-stars/terms/','profile-stars/terms/index.html'],['/privacy/','privacy/index.html'],['/support/','support/index.html'],['/sw.js','sw.js']].map(async([path,file])=>{
 const r=await fetch('https://playadfree.games'+path,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});assert.equal(r.status,200)
 const body=await r.text(),exact=['/privacy/','/profile-stars/terms/','/sw.js'].includes(path)
 const comparable=exact?body:body.replace(/<meta name="agent:[^"]+" content="[^"]*">/g,'')
 assert.equal(sha(comparable),c.artifactsSha256[file],'Published artifact mismatch: '+file)
 assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(body))
 if(path==='/')assert.match(body,/name="robots" content="index,follow"/)
 else if(path!=='/sw.js'){assert.match(body,/name="robots" content="noindex,follow"/);assert.match(r.headers.get('x-robots-tag')??'',/noindex/)}
 if(path==='/privacy/'){assert(body.includes('Optional public collection showcases'));assert(!body.includes('Public sharing is not enabled in this build'));assert.match(r.headers.get('cache-control')??'',/no-transform/)}
 if(path==='/profile-stars/terms/'){assert(body.includes('£2–£50'));assert(body.includes('Live checkout is disabled'));assert.match(r.headers.get('cache-control')??'',/no-transform/)}
 pages.push({path,status:200,matchesCandidate:true,comparison:exact?'exact bytes':'excluding existing inert CDN discovery metadata'})
}))
for(const result of results)if(result.status==='rejected')throw result.reason
checks.push('Public pages and service worker match approved artifacts; sync privacy, private noindex and analytics-off preserved')
const [robots,sitemap,alias]=await Promise.all([fetch('https://playadfree.games/robots.txt').then(r=>r.text()),fetch('https://playadfree.games/sitemap.xml').then(r=>r.text()),fetch(published.deploymentUrl+'/')])
assert(robots.includes('Allow: /'));assert.equal((sitemap.match(/<loc>/g)??[]).length,21);assert(!sitemap.includes('/profile-stars/'));assert.match(alias.headers.get('x-robots-tag')??'',/noindex/)
checks.push('Public indexing retains 21 sitemap URLs; private policies and Pages alias stay noindex')
await writeFile(output+'/public-artifacts.json',JSON.stringify({at:new Date().toISOString(),deploymentId:published.deploymentId,candidateSha256:c.candidateSha256,checks,pages,liveCheckoutEnabled:false,reviewCheckoutLocked:true},null,2)+'\n')
console.log(JSON.stringify({checks:checks.length,pages:pages.length,deploymentId:published.deploymentId,liveCheckoutEnabled:false}))
