import { startCommercePreview } from './commerce-preview-server.mjs'
const fixture = await startCommercePreview({ port: 5192, garden: true })
console.log(`English Garden LOCAL simulation. No remote account, Stripe connection or real money.\n${fixture.origin}/dev/english-garden-purchase/\nUse an @example.test address and sign-in code 123456. Data disappears when stopped.\nThe real Solitaire board uses this origin's local save.`)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await fixture.close(); process.exit(0) })
