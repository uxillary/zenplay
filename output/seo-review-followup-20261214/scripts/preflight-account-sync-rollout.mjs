import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import { cloudflare, database, inventorySql, output, privateOutput, projectRef } from './account-sync-rollout-tools.mjs'
import { supabase } from './hosted-payment-tools.mjs'
const project = await cloudflare(), query = await database(), inventory = JSON.parse(query(inventorySql))
assert.equal(project.production_branch, 'main')
const env = project.deployment_configs.production.env_vars
assert.equal(env.VITE_SUPABASE_URL.value, 'https://' + projectRef + '.supabase.co'); assert.ok(env.VITE_SUPABASE_PUBLISHABLE_KEY.value)
assert.ok(!project.deployment_configs.production.web_analytics_tag && !project.deployment_configs.production.web_analytics_token)
for (const name of ['VITE_SUPPORT_CHECKOUT_MODE', 'VITE_PROFILE_STARS_PREVIEW', 'VITE_PROFILE_STARS_MODE', 'VITE_ZENPLAY_LIVE_CHECKOUT']) assert.ok(!env[name]?.value)
assert.deepEqual(inventory.liveControls, { checkout_enabled: false, policies_ready: false, contract_delivery_ready: false })
assert.equal(inventory.livePayments, 0)
const recoveryPath = 'scripts/backup/recovery/deployed-policy-release-20261214.json'
const recovery = JSON.parse(await readFile(recoveryPath, 'utf8')); assert.equal(project.canonical_deployment.id, recovery.deploymentId, 'Current production needs a matching recoverable source snapshot')
for (const name of ['index.html', 'privacy/index.html', 'sw.js']) {
  const response = await fetch('https://playadfree.games/' + (name === 'index.html' ? '' : name), { headers: { 'Cache-Control': 'no-cache' } }); assert.ok(response.ok)
  let bytes = Buffer.from(await response.arrayBuffer())
  // Cloudflare can inject its site-search discovery metadata at the edge. Never
  // execute those instructions; permit only its four discovery metadata tags.
  if (name === 'index.html') bytes = Buffer.from(bytes.toString('utf8').replace(/<meta name="agent:(?:instructions|endpoint|method|documentation)"[^>]*>/g, ''))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), recovery.artifactsSha256[name], 'Published artifact changed: ' + name)
}
const functionBackup = resolve(privateOutput, 'delete-account-before'); await mkdir(join(functionBackup, 'supabase'), { recursive: true })
await writeFile(join(functionBackup, 'supabase/config.toml'), 'project_id="zenplay-sync-rollback"\n')
supabase(['functions', 'download', 'delete-account', '--project-ref', projectRef, '--workdir', functionBackup, '--use-api'])
const functionFiles = []
const walk = async dir => { for (const file of await readdir(dir, { withFileTypes: true })) { const path = join(dir, file.name); if (file.isDirectory()) await walk(path); else functionFiles.push(path) } }
await walk(join(functionBackup, 'supabase/functions'))
assert.ok(functionFiles.length)
const hashes = {}; for (const path of functionFiles) hashes[path.slice(functionBackup.length + 1).replaceAll('\\', '/')] = createHash('sha256').update(await readFile(path)).digest('hex')
await writeFile(privateOutput + '/cloudflare-before.json', JSON.stringify(project), { mode: 0o600 })
const report = { at: new Date().toISOString(), mode: 'Read-only production preflight', deploymentId: project.canonical_deployment.id, baseCommit: recovery.baseGitCommit, recoveryPath, productionVariableNames: Object.keys(env), inventory, functionBackup, functionHashes: hashes, productionWritten: false }
await writeFile(output + '/preflight.json', JSON.stringify(report, null, 2) + '\n'); console.log(JSON.stringify(report, null, 2))
