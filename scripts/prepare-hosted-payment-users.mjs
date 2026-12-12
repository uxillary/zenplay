import { readFile, writeFile } from 'node:fs/promises'
import { projectKeys, adminClient, setServerSecrets, statePath } from './hosted-payment-tools.mjs'
const keys=projectKeys(), admin=adminClient(keys)
let state
try {state=JSON.parse(await readFile(statePath,'utf8'))}catch{/* First setup */}
if(!state) {
  state={purpose:'zenplay-payment-verification',users:[]}
  for(const name of ['a','b']) {
    const email=`zp11-payment-${name}-${crypto.randomUUID()}@example.test`,password=crypto.randomUUID()+crypto.randomUUID()
    const {data,error}=await admin.auth.admin.createUser({email,password,email_confirm:true,app_metadata:{purpose:state.purpose}})
    if(error||!data.user)throw Error('Disposable test-user creation failed; details withheld')
    state.users.push({id:data.user.id,email,password})
    await writeFile(statePath,JSON.stringify(state),{mode:0o600})
  }
}
if(state.purpose!=='zenplay-payment-verification'||state.users.length!==2)throw Error('Unexpected test-user state')
await setServerSecrets({
  ZENPLAY_CHECKOUT_MODE:'test',ZENPLAY_PAYMENT_TEST_ACCOUNTS:state.users.map(user=>user.id).join(','),
  STRIPE_PRICE_SUPPORT_2_GBP:'price_1UlchG6tBu6ZlnOPEieoIS6t',STRIPE_PRICE_SUPPORT_5_GBP:'price_1Ulchp6tBu6ZlnOPFoB26B3s',STRIPE_PRICE_SUPPORT_10_GBP:'price_1Ulcht6tBu6ZlnOPHgZHycxB',
  STRIPE_CHECKOUT_SUCCESS_URL:'http://127.0.0.1:5173/support/?checkout=success&session_id={CHECKOUT_SESSION_ID}',
  STRIPE_CHECKOUT_CANCEL_URL:'http://127.0.0.1:5173/support/?checkout=cancelled',
})
console.log(JSON.stringify({dedicatedUsers:state.users.map(user=>user.id),testMode:true,allowlistConfigured:true,priceMappingsConfigured:true,credentialsPrinted:false}))
