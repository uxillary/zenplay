import { startCommercePreview } from './commerce-preview-server.mjs'
const fixture = await startCommercePreview({port:5191})
console.log(`ZP11 LOCAL SIMULATION. No remote accounts, Stripe, receipts or charges.\n${fixture.origin}/support/\nSign in through Profile using an @example.test address and code 123456.\nData disappears when stopped. The checkout page offers success, failure and cancellation.`)
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{await fixture.close();process.exit(0)})
