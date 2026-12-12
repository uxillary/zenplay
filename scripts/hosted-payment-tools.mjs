import { spawnSync } from 'node:child_process'
import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { assertPaymentTestTarget } from './payment-test-environment.mjs'
export const target = assertPaymentTestTarget(JSON.parse(await readFile('planning/zenplay-2/payment-verification-target.json','utf8')))
export const privateDirectory = 'node_modules/.cache/zp11-hosted-private'
await mkdir(privateDirectory,{recursive:true})
export const statePath = `${privateDirectory}/test-users.json`
export function supabase(args) {
  const result=spawnSync(process.execPath,['node_modules/supabase/dist/supabase.js',...args],{encoding:'utf8',windowsHide:true})
  if(result.status!==0)throw Error(`Supabase ${args[0]} ${args[1]} failed (exit ${result.status}); credential output withheld`)
  return result.stdout
}
export function projectKeys() {
  const value=JSON.parse(supabase(['projects','api-keys','--project-ref',target.supabaseProjectRef,'--reveal','--output','json']))
  const keys=Array.isArray(value)?value:value.data
  const serviceKey=keys.find(key=>key.name==='service_role')?.api_key
  const publicKey=keys.find(key=>key.type==='publishable')?.api_key ?? keys.find(key=>key.name==='anon')?.api_key
  if(!serviceKey?.startsWith('eyJ')||!publicKey)throw Error('Required project key types unavailable; values withheld')
  return {serviceKey,publicKey,url:`https://${target.supabaseProjectRef}.supabase.co`}
}
export const adminClient = keys => createClient(keys.url,keys.serviceKey,{auth:{persistSession:false,autoRefreshToken:false}})
export async function setServerSecrets(values) {
  const path=`${privateDirectory}/server-secrets-${crypto.randomUUID()}.env`
  for(const [name,value] of Object.entries(values))if(!/^[A-Z][A-Z0-9_]+$/.test(name)||/[\r\n]/.test(value))throw Error('Invalid server configuration')
  await writeFile(path,Object.entries(values).map(([name,value])=>`${name}=${value}`).join('\n')+'\n',{mode:0o600})
  try {supabase(['secrets','set','--project-ref',target.supabaseProjectRef,'--env-file',path])}finally{await unlink(path)}
}
export const readState = async () => JSON.parse(await readFile(statePath,'utf8'))
export async function testClient(keys,user) {
  const client=createClient(keys.url,keys.publicKey,{auth:{persistSession:false,autoRefreshToken:false}})
  const {data,error}=await client.auth.signInWithPassword({email:user.email,password:user.password})
  if(error||!data.session)throw Error('Dedicated payment-test sign-in failed; credentials withheld')
  return {client,session:data.session}
}
export function stripeTest(args) {
  if(args.some(arg=>['--live','--api-key','--stripe-account','--stripe-context'].includes(arg)))throw Error('Stripe mode/account overrides prohibited')
  const env={...process.env};delete env.STRIPE_API_KEY
  const result=spawnSync('node_modules/.cache/zp11-tools/stripe.exe',['--config','node_modules/.cache/zp11-tools/stripe-zenplay-test.toml',...args],{encoding:'utf8',windowsHide:true,env})
  if(result.status!==0)throw Error(`Stripe test ${args[0]} ${args[1]??''} failed; credential output withheld`)
  return JSON.parse(result.stdout)
}
export function assertStripeTestIdentity() {
  const identity=stripeTest(['whoami','--format','json'])
  if(identity.mode!=='test'||identity.account_id!==target.stripeAccountId||identity.authorized_accounts.some(account=>account.modes.includes('live')))throw Error('Expected test-only Stripe account authorization')
}
