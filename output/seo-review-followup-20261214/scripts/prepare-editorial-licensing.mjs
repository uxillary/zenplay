// Produces review material only. Never writes into a deployable directory.
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { strategies } from '../src/editorial/strategies.ts'
const output = new URL('../planning/zenplay-2/licensing/', import.meta.url)
await mkdir(output, { recursive: true })
const candidates = Object.entries(strategies).map(([id, text]) => ({
  source: `https://playadfree.games/guides/${id}/`, language: 'en',
  status: 'rights-review-required', scope: 'original-strategy-prose-only',
  text: [text.answer, ...text.steps, text.example, text.mistake, text.deeper].join('\n\n'),
}))
const payload = JSON.stringify({ status: 'unlicensed-review-candidates', candidates }, null, 2) + '\n'
const digest = createHash('sha256').update(payload).digest('hex')
await writeFile(new URL('editorial-text.candidate.json', output), payload)
await writeFile(new URL('inventory.json', output), JSON.stringify({
  status: 'inactive', file: 'editorial-text.candidate.json', sha256: digest,
  candidates: candidates.map(({ source, language, status, scope }) => ({ source, language, status, scope })),
  excluded: ['player-data', 'saved-games', 'account-data', 'progression', 'artwork', 'flags', 'audio', 'third-party-assets'],
}, null, 2) + '\n')
console.log(`Prepared ${candidates.length} text-only candidates for rights review; no licence activated. SHA-256 ${digest}`)
