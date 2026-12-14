// Loopback-only real hosted test UI, seeded with an existing disposable account.
import {createServer} from 'vite'
import {projectKeys,readState,testClient,assertStripeTestIdentity} from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
const keys=projectKeys(),state=await readState(),{session}=await testClient(keys,state.users[0])
const storageKey=`sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`
const server=await createServer({server:{host:'::1',port:5173,strictPort:true,hmr:false,watch:{ignored:['**/output/**','**/planning/zenplay-2/evidence/**']},},cacheDir:'node_modules/.cache/vite-hosted-stars',define:{
  'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(keys.url),
  'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify(keys.publicKey),
  'import.meta.env.VITE_PROFILE_STARS_MODE':JSON.stringify('test'),
  'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE':JSON.stringify('test'),
  'import.meta.env.VITE_PROFILE_STARS_PREVIEW':JSON.stringify(''),
  'import.meta.env.VITE_COMMERCE_SIMULATION':JSON.stringify(''),
},plugins:[{name:'disposable-hosted-star-session',transformIndexHtml:{order:'pre',handler(){return[{tag:'script',injectTo:'head-prepend',children:`if(!sessionStorage.getItem('star-hosted-seeded')){localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(session))});sessionStorage.setItem('star-hosted-seeded','1')}`}]}}}]})
await server.listen()
console.log('Hosted TEST star preview: http://localhost:5173/profile/ — no real money. Never deploy this seeded server.')
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await server.close();process.exit(0)})
