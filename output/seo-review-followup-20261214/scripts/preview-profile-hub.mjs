import { startProfileHubPreview } from './profile-hub-preview-server.mjs'
const fixture = await startProfileHubPreview({ port: 5194 })
console.log(`Local collection demo · simulated purchases · no real money\n${fixture.origin}/profile/\nSign in using any @example.test email and code 123456. Sharing is local to this volatile demo.`)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await fixture.close(); process.exit(0) })
