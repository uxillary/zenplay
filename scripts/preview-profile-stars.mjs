import { startCommercePreview } from './commerce-preview-server.mjs'
const fixture = await startCommercePreview({ port: 5193, stars: true })
console.log(`Profile stars · local purchase test · £2 per star · no real charges\n${fixture.origin}/profile/\nSign in with an @example.test email and code 123456. Data disappears when stopped.`)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await fixture.close(); process.exit(0) })
