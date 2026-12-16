// Local preparation by default; no SQL, Stripe objects or hosted changes without approval.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { privateDirectory, assertStripeTestIdentity, setServerSecrets, supabase, target } from './hosted-payment-tools.mjs'
const action = process.argv[2] ?? 'inspect'
assert(['inspect', 'prepare-local', 'apply-approved'].includes(action))
const path = `${privateDirectory}/garden-receipt-key-20261214.json`, kid = 'garden-test-20261214-v1'
const output = 'planning/zenplay-2/evidence/garden-offline-20261214/'
let candidate
try { candidate = JSON.parse(await readFile(path, 'utf8')) } catch (error) { if (error.code !== 'ENOENT') throw error }
if (action === 'prepare-local' && !candidate) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  candidate = { kid, privateKey: await crypto.subtle.exportKey('jwk', pair.privateKey), publicKey: await crypto.subtle.exportKey('jwk', pair.publicKey) }
  await writeFile(path, JSON.stringify(candidate), { mode: 0o600, flag: 'wx' })
}
if (action === 'apply-approved') {
  assert(candidate?.kid === kid, 'Prepare the local candidate first; existing keys must not be silently rotated')
  assert(!candidate.publicKey.d && candidate.privateKey.d)
  assertStripeTestIdentity()
  await setServerSecrets({ ZENPLAY_GARDEN_RECEIPT_KEY_ID: kid, ZENPLAY_GARDEN_RECEIPT_PRIVATE_JWK: JSON.stringify(candidate.privateKey) })
  supabase(['functions', 'deploy', 'read-garden-ownership', '--project-ref', target.supabaseProjectRef, '--use-api'])
}
await mkdir(output, { recursive: true })
if (candidate) await writeFile(output + 'public-keys.json', JSON.stringify({ [kid]: candidate.publicKey }, null, 2) + '\n')
const report = { at: new Date().toISOString(), action, keyId: candidate?.kid ?? null, localCandidatePrepared: !!candidate, hostedChangesApplied: action === 'apply-approved', function: 'read-garden-ownership', newDatabaseMigrations: false, liveCheckoutEnabled: false, publicFrontendDeployed: false, privateKeyPrinted: false }
await writeFile(output + `setup-${action}.json`, JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
