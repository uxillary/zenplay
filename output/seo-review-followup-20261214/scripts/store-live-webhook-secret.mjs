// Receives a one-time secret through stdin, never shell arguments or output.
import {createInterface} from 'node:readline'
import {writeFile} from 'node:fs/promises'
import {setServerSecrets,privateDirectory,target} from './hosted-payment-tools.mjs'
if(!process.stdin.isTTY)throw Error('A private non-echoing terminal is required')
process.stdin.setRawMode(true)
const reader=createInterface({input:process.stdin,terminal:false}),line=await new Promise(resolve=>reader.once('line',resolve));reader.close();process.stdin.setRawMode(false);process.stdin.pause()
const input=JSON.parse(line)
if(!/^we_[A-Za-z0-9]+$/.test(input.id)||!/^whsec_[A-Za-z0-9]+$/.test(input.secret)||input.status!=='disabled'||input.url!==`https://${target.supabaseProjectRef}.supabase.co/functions/v1/stripe-profile-live-webhook`)throw Error('Invalid staged live webhook configuration')
await setServerSecrets({STRIPE_LIVE_WEBHOOK_SIGNING_SECRET:input.secret})
const report={at:new Date().toISOString(),id:input.id,url:input.url,status:input.status,livemode:true,signingSecretStored:true,checkoutEnabled:false,paidServicesAdded:false}
input.secret=''
await writeFile(privateDirectory+'/live-webhook.json',JSON.stringify(report),{mode:0o600})
await writeFile('planning/zenplay-2/evidence/live-mode-disabled-20261212/webhook.json',JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify(report))
