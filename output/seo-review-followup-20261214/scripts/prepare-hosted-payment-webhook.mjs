import { spawnSync } from 'node:child_process'
import { writeFile, readFile } from 'node:fs/promises'
import { target, privateDirectory, setServerSecrets } from './hosted-payment-tools.mjs'
const cli='node_modules/.cache/zp11-tools/stripe.exe',config='node_modules/.cache/zp11-tools/stripe-zenplay-test.toml'
const stripe=args=>{
  if(args.includes('--live'))throw Error('Live Stripe operations prohibited')
  const result=spawnSync(cli,['--config',config,...args],{encoding:'utf8',windowsHide:true})
  if(result.status!==0)throw Error('Test Stripe command failed; credential output withheld')
  return JSON.parse(result.stdout)
}
const identity=stripe(['whoami','--format','json'])
if(identity.mode!=='test'||identity.account_id!==target.stripeAccountId||identity.authorized_accounts.some(account=>account.modes.includes('live')))throw Error('Expected test-only CLI authorization')
const url=`https://${target.supabaseProjectRef}.supabase.co/functions/v1/stripe-support-webhook`
const existing=stripe(['webhook_endpoints','list','--limit','100']).data.filter(endpoint=>endpoint.url===url)
const events=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired','payment_intent.amount_capturable_updated','payment_intent.canceled','payment_intent.succeeded','payment_intent.payment_failed','charge.refunded','charge.dispute.created','charge.dispute.closed']
let endpoint
if(existing.length) {
  const saved=JSON.parse(await readFile(`${privateDirectory}/webhook.json`,'utf8'))
  endpoint=existing.find(item=>item.id===saved.id)
  if(!endpoint||endpoint.livemode!==false)throw Error('Unexpected existing endpoint; no changes made')
  if(events.some(event=>!endpoint.enabled_events.includes(event))) {
    const enabled=[...new Set([...endpoint.enabled_events,...events])]
    endpoint=stripe(['webhook_endpoints','update',endpoint.id,...enabled.flatMap(event=>['--enabled-events',event]),'--confirm'])
    if(endpoint.livemode!==false||events.some(event=>!endpoint.enabled_events.includes(event)))throw Error('Test webhook update failed')
  }
} else {

  endpoint=stripe(['webhook_endpoints','create','--url',url,'--api-version','2026-11-18.endive','--description','ZenPlay ZP11 test-only payment verification','--idempotency','zenplay-zp11-test-webhook-lwdgvjyodnzmfcdrpsbl',...events.flatMap(event=>['--enabled-events',event]),'--confirm'])
  if(endpoint.livemode!==false||!endpoint.secret?.startsWith('whsec_'))throw Error('Test endpoint response invalid')
  await setServerSecrets({STRIPE_WEBHOOK_SIGNING_SECRET:endpoint.secret})
  await writeFile(`${privateDirectory}/webhook.json`,JSON.stringify({id:endpoint.id,url:endpoint.url,livemode:false}),{mode:0o600})
}
console.log(JSON.stringify({id:endpoint.id,url:endpoint.url,livemode:endpoint.livemode,signatureSecretStored:true,secretPrinted:false}))
