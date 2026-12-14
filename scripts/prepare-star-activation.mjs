// Preparation only: recover current production source, build future artifacts and
// write guarded SQL for later explicit approval. Never deploys or opens checkout.
import assert from 'node:assert/strict'
import {readFile,writeFile,mkdir,symlink,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {execFileSync,spawnSync} from 'node:child_process'
import {resolve,join,dirname,relative} from 'node:path'
import {productionProject} from './profile-policy-release-tools.mjs'
const output='planning/zenplay-2/evidence/star-activation-preparation-20261214'
const preflight=JSON.parse(await readFile(output+'/preflight.json','utf8'))
const provider=JSON.parse(await readFile(output+'/stripe-read-only.json','utf8'))
const recovery=JSON.parse(await readFile(preflight.recoveryPath,'utf8'))
const root=resolve('.'),stage=resolve('.star-activation-'+crypto.randomUUID()+'.local')
const sha=b=>createHash('sha256').update(b).digest('hex')
const project=await productionProject();assert.equal(project.canonical_deployment.id,preflight.deploymentId);assert.equal(recovery.deploymentId,preflight.deploymentId)
assert.equal(provider.product.id,'prod_zenplay_profile_stars');assert.equal(provider.product.active,false);assert.equal(provider.price.active,false);assert.equal(provider.price.unit_amount,200);assert.equal(provider.price.currency,'gbp');assert.equal(provider.price.type,'one_time');assert.equal(provider.price.recurring,null);assert.equal(provider.webhook.status,'disabled')
await mkdir(stage,{recursive:true})
execFileSync('git',['archive','--format=tar','--output='+join(stage,'base.tar'),recovery.baseGitCommit],{windowsHide:true});execFileSync('tar',['-xf',join(stage,'base.tar'),'-C',stage],{windowsHide:true})
const sourceSha256={}
for(const [file,entry]of Object.entries(recovery.files)){
 assert(!file.includes('..'));const bytes=Buffer.from(entry.base64,'base64');assert.equal(sha(bytes),entry.sha256)
 await mkdir(dirname(join(stage,file)),{recursive:true});await writeFile(join(stage,file),bytes);sourceSha256[file]=entry.sha256
}
await symlink(join(root,'node_modules'),join(stage,'node_modules'),'junction')
const policy='src/stars/ProfileStarPolicyPage.tsx',old=await readFile(join(stage,policy),'utf8')
const notice='<strong>Live checkout is disabled.</strong> This page does not open sales or take a payment.'
assert.equal(old.split(notice).length,2)
await writeFile(join(stage,policy),old.replace(notice,'Check Profile for purchase availability. Previewing a star costs nothing.'))
sourceSha256[policy]=sha(await readFile(join(stage,policy)))
const nav='src/app/navigation.ts',navigation=await readFile(join(stage,nav),'utf8')
if(navigation.includes('Live checkout remains disabled.')){
 await writeFile(join(stage,nav),navigation.replaceAll('Live checkout remains disabled.','Purchase availability is shown in Profile.'));sourceSha256[nav]=sha(await readFile(join(stage,nav)))
}
const flags='VITE_PUBLIC_SHOWCASES_ENABLED=true\nVITE_PROFILE_STARS_MODE=live\nVITE_PROFILE_REVIEW_ONLY=false\n'
await writeFile(join(stage,'.env.production.local'),flags);sourceSha256['.env.production.local']=sha(flags)
// The guard remains in source. A future approved build merely selects its false
// branch; fresh server ownership/availability controls still govern checkout.
assert((await readFile(join(stage,'src/stars/useProfileStars.ts'),'utf8')).includes("VITE_PROFILE_REVIEW_ONLY === 'true'"))
const env={...process.env,CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main'}
for(const name of Object.keys(env))if(name.startsWith('VITE_'))delete env[name]
delete env.ZENPLAY_NOINDEX
for(const [name,entry]of Object.entries(project.deployment_configs.production.env_vars))if(name.startsWith('VITE_'))env[name]=entry.value
env.VITE_PROFILE_REVIEW_ONLY='false'
const run=async(name,args)=>{const r=spawnSync(process.execPath,args,{cwd:stage,env,windowsHide:true,encoding:'utf8',maxBuffer:16*1024*1024});await writeFile(output+'/'+name+'.log',(r.stdout??'')+(r.stderr??''));assert.equal(r.status,0,name+' failed; see local evidence')}
const plan={at:new Date().toISOString(),stage,previousDeployment:preflight.deploymentId,recoveryPath:preflight.recoveryPath,baseCommit:recovery.baseGitCommit,sourceSha256,buildEnvironment:{CF_PAGES:'1',CF_PAGES_BRANCH:'main',ZENPLAY_PRODUCTION_BRANCH:'main',VITE_ACCOUNT_SYNC_ENABLED:'true',VITE_PROFILE_STARS_MODE:'live',VITE_PROFILE_REVIEW_ONLY:'false',VITE_PUBLIC_SHOWCASES_ENABLED:'true'},changes:['Future build removes the client review lock','Policy availability notice becomes conditional; accepted contract unchanged'],deployed:false,liveCheckoutEnabled:false,providerWrites:0,hostedMutations:0}
await writeFile(output+'/candidate.json',JSON.stringify(plan,null,2)+'\n')
await run('typecheck',[join(root,'node_modules/typescript/bin/tsc'),'-b'])
await run('ssr-build',[join(root,'node_modules/vite/bin/vite.js'),'build','--ssr','src/seo/render.tsx','--outDir','dist-ssr'])
await run('build',[join(root,'node_modules/vite/bin/vite.js'),'build'])
await run('seo',['scripts/verify-seo-build.mjs'])
await run('unit',['--test','--experimental-strip-types','src/**/*.test.ts','supabase/functions/**/*.test.ts'])
const artifacts={};const scan=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const file=join(dir,e.name);if(e.isDirectory())await scan(file);else artifacts[relative(join(stage,'dist'),file).replaceAll('\\','/')]=sha(await readFile(file))}};await scan(join(stage,'dist'))
const css=hashes=>Object.fromEntries(Object.entries(hashes).filter(([name])=>name.endsWith('.css')).sort(([a],[b])=>a.localeCompare(b)))
assert.deepEqual(css(artifacts),css(recovery.artifactsSha256),'Activation must preserve the accepted CSS')
const policyHtml=await readFile(join(stage,'dist/profile-stars/terms/index.html'),'utf8')
assert(policyHtml.includes('Check Profile for purchase availability'));assert(!policyHtml.includes('Live checkout is disabled'))
assert.equal(sourceSha256['supabase/functions/_shared/profileStarTerms.ts'],recovery.files['supabase/functions/_shared/profileStarTerms.ts'].sha256)
plan.artifactsSha256=artifacts;plan.buildPassed=true;plan.acceptedCssUnchanged=true;plan.acceptedContractUnchanged=true
plan.candidateSha256=sha(JSON.stringify({source:sourceSha256,artifacts,environment:plan.buildEnvironment}))
const version=preflight.starControls.termsVersion
const expectedTermsMd5=createHash('md5').update((await import('../supabase/functions/_shared/profileStarTerms.ts')).liveStarPurchaseTerms).digest('hex')
const protect=`if exists(select 1 from public.support_payments where provider_livemode) then raise exception 'Initial launch only: inspect existing live payments';end if;
if exists(select 1 from public.commerce_offers where live_qualified and id<>'profile_star_2_gbp') then raise exception 'Only stars may be qualified';end if;
if not exists(select 1 from public.profile_star_control where singleton and not test_checkout_enabled and live_terms_version='${version}' and md5(live_terms_text)='${expectedTermsMd5}') then raise exception 'Accepted star contract changed';end if;
if not exists(select 1 from public.commerce_offers where id='profile_star_2_gbp' and amount_minor=200 and currency='GBP' and product_id='profile-stars' and live_terms_version='${version}') then raise exception 'Accepted offer changed';end if;`
const locks=`lock table public.commerce_live_control,public.profile_star_control,public.commerce_offers in share row exclusive mode;`
const stageSql=`-- PREPARED ONLY: owner activation approval required. Global checkout remains OFF.\nbegin;\n${locks}\ndo $$begin\n${protect}\nif not exists(select 1 from public.commerce_live_control where singleton and not checkout_enabled) then raise exception 'Checkout must remain closed during staging';end if;end$$;\nupdate public.commerce_offers set live_qualified=true where id='profile_star_2_gbp';\nupdate public.profile_star_control set live_checkout_enabled=true where singleton;\nupdate public.commerce_live_control set policies_ready=true,contract_delivery_ready=true where singleton;\ncommit;\n`
const openSql=`-- FINAL opening step, only after provider/webhook/build checks and explicit approval.\nbegin;\n${locks}\ndo $$begin\n${protect}\nif not exists(select 1 from public.commerce_live_control where singleton and not checkout_enabled and policies_ready and contract_delivery_ready) or not exists(select 1 from public.profile_star_control where singleton and live_checkout_enabled) or not exists(select 1 from public.commerce_offers where id='profile_star_2_gbp' and live_qualified) then raise exception 'Launch prerequisites not staged';end if;end$$;\nupdate public.commerce_live_control set checkout_enabled=true where singleton;\ncommit;\n`
await mkdir(output+'/activation-plan',{recursive:true})
await writeFile(output+'/activation-plan/stage-ready.sql',stageSql)
await writeFile(output+'/activation-plan/open-checkout.sql',openSql)
await writeFile(output+'/activation-plan/close-new-checkout.sql',"-- Emergency stop: leave provider financial webhooks enabled.\nupdate public.commerce_live_control set checkout_enabled=false where singleton;\n")
const actions={scope:'Optional profile stars only; GBP 2 each, quantity 1–25, UK adult payers',supabaseProject:preflight.project,stripeAccount:'acct_1UbiSV6tBu6ZlnOP',product:'prod_zenplay_profile_stars',price:'price_1UmRRd6tBu6ZlnOPymrp3acX',webhook:'we_1UljXx6tBu6ZlnOPP9Hv57zV',candidateSha256:plan.candidateSha256,previousDeployment:preflight.deploymentId,termsVersion:version,termsSha256:preflight.starControls.termsSha256,stageSqlSha256:sha(stageSql),openSqlSha256:sha(openSql),allActionsRequireFutureApproval:true,actionsExecuted:0}
actions.providerRequestsAfterApproval=[
 {operation:'PostWebhookEndpointsWebhookEndpoint',parameters:{id:actions.webhook,disabled:false},preserveUrlApiVersionAndEvents:true},
 {operation:'PostProductsId',parameters:{id:actions.product,active:true,description:'Decorative profile stars for the signed-in ZenPlay account. GBP 2 per star, one-time purchase. Cosmetic only; no gameplay benefits.'}},
 {operation:'PostPricesPrice',parameters:{id:actions.price,active:true},preserveUnitAmountCurrencyTypeAndTaxSettings:true},
]
actions.orderedSteps=[
 'Refresh exact baseline/provider/control checks and existing encrypted PC/E backup',
 'Recheck stored restricted key server-side with the existing temporary read-only probe and remove it',
 'Enable and verify only the dedicated live webhook configuration',
 'Activate only the named product and GBP 200 one-time Price',
 'Stage ZENPLAY_STAR_LIVE_ENABLED=true and stage-ready.sql while global checkout stays closed',
 'Publish only the frozen activation artifacts; persist VITE_PROFILE_REVIEW_ONLY=false and preserve sync/showcases/indexing/analytics',
 'Arm ZENPLAY_LIVE_CHECKOUT_ENABLED=true with database checkout still false; recheck readiness',
 'Execute open-checkout.sql last after explicit activation approval',
 'Observe first genuine order delivery; stop new checkout on uncertainty and preserve financial webhooks',
]
actions.backupDestination={primary:'C:/Users/trigg/AppData/Local/ZenPlayBackup/Backups',secondary:'E:/ZenPlayBackups',scope:'Existing encrypted account/progress/financial database and source/configuration recovery; no new destination'}
actions.firstRealPaymentVerification='Pending first separately authorised genuine purchase; no live payment or refund executed by this preparation'
actions.emergencyStop='close-new-checkout.sql; retain financial webhook and all order/contract records'
actions.noNewMigrationsOrPaidServices=true
actions.unchangedCommercialChoices={unitMinor:200,currency:'GBP',quantityMin:1,quantityMax:25,territory:'UK resident adult authorised payers',subscription:false,cancellationWaived:false,fullRefundDays:14}
actions.planSha256=sha(JSON.stringify(actions))
await writeFile(output+'/activation-plan/actions.json',JSON.stringify(actions,null,2)+'\n')
await writeFile(output+'/candidate.json',JSON.stringify(plan,null,2)+'\n')
console.log(JSON.stringify({stage,candidateSha256:plan.candidateSha256,buildPassed:true,acceptedCssUnchanged:true,acceptedContractUnchanged:true,actionsExecuted:0}))
