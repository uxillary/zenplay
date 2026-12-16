// Preserve the exact deployed source delta, including uncommitted additions, for encrypted backup.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

const evidence = 'planning/zenplay-2/evidence/free-release-final-20261212/'
const live = JSON.parse(await readFile(evidence + 'verification.json', 'utf8'))
assert.ok(live.passed && !live.liveCheckoutEnabled && !live.cloudSaveSyncReleased)
const privacy = JSON.parse(await readFile('planning/zenplay-2/evidence/privacy-deployment-20261212/candidate.json', 'utf8'))
const indexing = JSON.parse(await readFile('planning/zenplay-2/evidence/indexing-release-20261212/candidate.json', 'utf8'))
const current = JSON.parse(await readFile(evidence + 'candidate.json', 'utf8'))
const hashes = { ...privacy.copiedSourceSha256, ...indexing.indexingSourceSha256, ...current.sourceSha256 }
const files = {}
for (const [file, expected] of Object.entries(hashes)) {
  assert.ok(!file.includes('..') && /^(?:src\/|scripts\/|planning\/zenplay-2\/tools\/browser\.mjs$|package-lock\.json$)/.test(file), file)
  const bytes = await readFile(join(current.stage, file)), sha256 = createHash('sha256').update(bytes).digest('hex')
  assert.equal(sha256, expected, file)
  assert.doesNotMatch(bytes.toString('utf8'), /(?:sk|rk)_(?:test|live)_[A-Za-z0-9]{16,}/, 'Unexpected credential in source delta')
  files[file] = { sha256, base64: bytes.toString('base64') }
}
const artifacts = {}, dist = join(current.stage, 'dist')
const walk = async directory => {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await walk(path)
    else artifacts[relative(dist, path).replaceAll('\\', '/')] = createHash('sha256').update(await readFile(path)).digest('hex')
  }
}
await walk(dist)
const snapshot = { format: 'zenplay-deployed-source-delta', version: 1, capturedAt: new Date().toISOString(), deploymentId: live.deploymentId, baseGitCommit: current.baseCommit, files, artifactsSha256: artifacts, buildEnvironment: { CF_PAGES: '1', CF_PAGES_BRANCH: 'main', ZENPLAY_PRODUCTION_BRANCH: 'main' }, requiredPublicBrowserVariableNames: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'], liveCheckoutEnabled: false, recovery: 'Restore the base Git commit from the existing repository, overlay these files after verifying their hashes, install the locked dependencies and supply the existing/reissued public browser configuration. Build with the repository scripts; compare artifact hashes only when using the same build configuration. No managed-provider settings, server credentials or running Auth service are restored by this source snapshot.' }
const directory = resolve('scripts/backup/recovery')
await mkdir(directory, { recursive: true })
const path = join(directory, 'deployed-free-release.json'), bytes = Buffer.from(JSON.stringify(snapshot, null, 2) + '\n')
await writeFile(path, bytes)
const roundTrip = JSON.parse(await readFile(path, 'utf8'))
for (const [name, entry] of Object.entries(roundTrip.files)) assert.equal(createHash('sha256').update(Buffer.from(entry.base64, 'base64')).digest('hex'), hashes[name], name)
const result = { at: snapshot.capturedAt, deploymentId: snapshot.deploymentId, baseGitCommit: snapshot.baseGitCommit, sourceFiles: Object.keys(files).length, artifactFiles: Object.keys(artifacts).length, snapshotPath: relative(resolve('.'), path).replaceAll('\\', '/'), sha256: createHash('sha256').update(bytes).digest('hex'), embeddedFileHashesVerified: true, credentialsIncluded: false, databaseRecordsIncluded: false, includedByExistingEncryptedBackup: 'scripts/backup/recovery/deployed-free-release.json' }
await writeFile(evidence + 'release-source-recovery.json', JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
