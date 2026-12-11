import { startAccountPreview } from './account-preview-server.mjs'
const preview = await startAccountPreview({ port: 5189 })
console.log(`ZP09 LOCAL SIMULATION — no real accounts or remote storage. Data disappears when stopped.\n${preview.origin}/profile/\nUse any @example.test email and code 123456. Two separate browser profiles can sign into the same simulated account.\nOrdinary gameplay remains available. Do not enter a real email or password.`)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { await preview.close(); process.exit(0) })
