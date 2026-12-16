import { startCommercePreview } from './commerce-preview-server.mjs'
const fixture = await startCommercePreview({ port: 5192, garden: true, reviewBuild: true, hotReload: false })
console.log(`English Garden private offline review. Local simulated purchases only; no real money.\n${fixture.origin}/dev/english-garden-purchase/\nUse an @example.test address and sign-in code 123456.\nAfter purchasing and equipping, reload once online before trying offline.\nAccounts, purchases and signing keys disappear when this server stops.`)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await fixture.close(); process.exit(0) })
