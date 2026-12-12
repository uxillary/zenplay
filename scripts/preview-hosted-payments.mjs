// Loopback-only real-service preview for the approved disposable payment account.
// No service key is sent to the browser. No production frontend is deployed.
import { createServer } from 'vite'
import { projectKeys, readState, testClient } from './hosted-payment-tools.mjs'
const keys=projectKeys(),state=await readState()
const {session}=await testClient(keys,state.users[0])
const storageKey=`sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`
const server=await createServer({server:{host:'::1',port:5173,strictPort:true},define:{
  'import.meta.env.VITE_SUPABASE_URL':JSON.stringify(keys.url),
  'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':JSON.stringify(keys.publicKey),
  'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE':JSON.stringify('test'),
},plugins:[{name:'approved-hosted-payment-preview',transformIndexHtml:{order:'pre',handler(){return [{tag:'script',injectTo:'head-prepend',children:`if(!sessionStorage.getItem('zp11-hosted-seeded')){localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(session))});sessionStorage.setItem('zp11-hosted-seeded','1')}`}]} }}]})
await server.listen()
console.log('Hosted TEST cosmetic preview: http://localhost:5173/profile/ (disposable account A; live payments disabled)')
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await server.close();process.exit(0)})
