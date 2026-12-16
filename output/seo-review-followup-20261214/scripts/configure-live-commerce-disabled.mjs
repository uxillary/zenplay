// Server settings only. This script can never switch live checkout on.
import {writeFile,mkdir} from 'node:fs/promises'
import {setServerSecrets,supabase,target} from './hosted-payment-tools.mjs'
if(process.argv.length!==2)throw Error('No configuration overrides accepted')
await setServerSecrets({ZENPLAY_LIVE_CHECKOUT_ENABLED:'false',STRIPE_LIVE_CHECKOUT_SUCCESS_URL:'https://playadfree.games/profile/?checkout=success&session_id={CHECKOUT_SESSION_ID}',STRIPE_LIVE_CHECKOUT_CANCEL_URL:'https://playadfree.games/profile/?checkout=cancelled'})
const functions=['create-profile-checkout','read-profile-commerce','stripe-profile-live-webhook']
for(const name of functions)supabase(['functions','deploy',name,'--project-ref',target.supabaseProjectRef,'--use-api',...(name==='stripe-profile-live-webhook'?['--no-verify-jwt']:[])])
const secretNames=JSON.parse(supabase(['secrets','list','--project-ref',target.supabaseProjectRef,'--output','json'])).map(s=>s.name)
const required=['STRIPE_LIVE_SECRET_KEY','STRIPE_LIVE_WEBHOOK_SIGNING_SECRET','STRIPE_LIVE_PRICE_PROFILE_MEADOW_2_GBP']
const report={at:new Date().toISOString(),functions,environmentCheckoutSwitch:false,publicReturnOrigin:'https://playadfree.games',liveSecretsPresent:required.filter(k=>secretNames.includes(k)),liveSecretsStillMissing:required.filter(k=>!secretNames.includes(k)),liveOffersQualified:false,paidServicesAdded:false,publicFrontendDeployed:false}
await mkdir('planning/zenplay-2/evidence/live-mode-disabled-20261212',{recursive:true});await writeFile('planning/zenplay-2/evidence/live-mode-disabled-20261212/configuration.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report))
