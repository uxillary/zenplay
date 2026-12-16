// Local-only frontend for the existing disposable hosted test account.
// Does not initiate Checkout, migrate, deploy or create provider objects.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { readFile } from 'node:fs/promises'
import { projectKeys, readState, testClient, assertStripeTestIdentity } from './hosted-payment-tools.mjs'
assertStripeTestIdentity()
assert(process.argv.slice(2).every(value=>value==='--offline'))
const receiptPublicKeys = process.argv.includes('--offline') ? await readFile('planning/zenplay-2/evidence/garden-offline-20261214/public-keys.json','utf8') : '{}'
const keys = projectKeys(), state = await readState()
assert(state.users[0]?.id)
const { session } = await testClient(keys, state.users[0])
const storageKey = `sb-${new URL(keys.url).hostname.split('.')[0]}-auth-token`
const server = await createServer({ server: { host: '::1', port: 5173, strictPort: true, hmr: false, watch: { ignored: ['**/output/**', '**/planning/zenplay-2/evidence/**'] } }, define: {
  'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(keys.url),
  'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(keys.publicKey),
  'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE': JSON.stringify('test'),
  'import.meta.env.VITE_GARDEN_HOSTED_TEST': JSON.stringify('enabled'),
  'import.meta.env.VITE_COMMERCE_SIMULATION': JSON.stringify(''),
  'import.meta.env.VITE_GARDEN_RECEIPT_PUBLIC_KEYS': JSON.stringify(receiptPublicKeys),
}, plugins: [{ name: 'garden-disposable-hosted-preview', transformIndexHtml: { order: 'pre', handler() { return [{ tag: 'script', injectTo: 'head-prepend', children: `if(!sessionStorage.getItem('garden-hosted-seeded')){localStorage.setItem(${JSON.stringify(storageKey)},${JSON.stringify(JSON.stringify(session))});sessionStorage.setItem('garden-hosted-seeded','1')}` }] } } }] })
await server.listen()
console.log('Hosted TEST Garden preview: http://localhost:5173/dev/english-garden-purchase/ (existing disposable account; no real money). Never deploy this server. Stop it when finished.')
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await server.close(); process.exit(0) })
