// Owner-authorised indexing activation for the existing, verified privacy deployment.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const root = resolve('.'), stage = resolve('node_modules/.tmp/zenplay-privacy-deployment-20261212')
const evidence = resolve('planning/zenplay-2/evidence/indexing-release-20261212')
await mkdir(evidence, { recursive: true })
const manifest = JSON.parse(await readFile('planning/zenplay-2/evidence/privacy-deployment-20261212/candidate.json', 'utf8'))
for (const [file, hash] of Object.entries(manifest.copiedSourceSha256)) {
  assert.equal(createHash('sha256').update(await readFile(join(stage, file))).digest('hex'), hash, `Candidate source changed: ${file}`)
}
// The indexing release adds documented Pages-host noindex rules, without changing game code.
const indexingSourceSha256 = {}
for (const file of ['src/seo/discovery.ts', 'src/seo/discovery.test.ts']) {
  await copyFile(resolve(file), join(stage, file))
  indexingSourceSha256[file] = createHash('sha256').update(await readFile(resolve(file))).digest('hex')
}
const config = await readFile(join(process.env.APPDATA, 'xdg.config', '.wrangler', 'config', 'default.toml'), 'utf8')
const token = config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1]
assert.ok(token, 'Saved Cloudflare login required')
const endpoint = 'https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay'
const api = async (method = 'GET', body) => {
  const response = await fetch(endpoint, { method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) })
  const result = await response.json(); assert.ok(response.ok && result.success, `Project ${method} failed HTTP ${response.status}`)
  return result.result
}
const before = await api(), rollback = '2456f08f-4096-4dd7-b620-6faa09933be0'
assert.equal(before.canonical_deployment.id, rollback, 'Public deployment changed; review before activation')
assert.equal(before.production_branch, 'main')
const prodBefore = before.deployment_configs.production, previewBefore = before.deployment_configs.preview
assert.ok(!prodBefore.env_vars?.VITE_SUPPORT_CHECKOUT_MODE?.value)
assert.ok(!prodBefore.web_analytics_tag && !prodBefore.web_analytics_token)
const productionVars = { ...prodBefore.env_vars, ZENPLAY_PRODUCTION_BRANCH: { type: 'plain_text', value: 'main' }, ZENPLAY_NOINDEX: null }
const previewVars = { ...previewBefore.env_vars, ZENPLAY_NOINDEX: { type: 'plain_text', value: '1' } }
await api('PATCH', { deployment_configs: { production: { env_vars: productionVars }, preview: { env_vars: previewVars } } })
const project = await api(), prod = project.deployment_configs.production, preview = project.deployment_configs.preview
assert.equal(project.canonical_deployment.id, rollback, 'Settings unexpectedly triggered a deployment')
assert.equal(prod.env_vars.ZENPLAY_PRODUCTION_BRANCH.value, 'main')
assert.ok(!prod.env_vars.ZENPLAY_NOINDEX?.value)
assert.equal(preview.env_vars.ZENPLAY_NOINDEX.value, '1')
for (const [name, value] of Object.entries(prodBefore.env_vars ?? {})) {
  if (name !== 'ZENPLAY_PRODUCTION_BRANCH' && name !== 'ZENPLAY_NOINDEX') assert.deepEqual(prod.env_vars[name], value, `Existing production variable changed: ${name}`)
}
for (const [name, value] of Object.entries(previewBefore.env_vars ?? {})) if (name !== 'ZENPLAY_NOINDEX') assert.deepEqual(preview.env_vars[name], value)
assert.ok(!prod.env_vars.VITE_SUPPORT_CHECKOUT_MODE?.value)
assert.ok(!prod.web_analytics_tag && !prod.web_analytics_token)
const settings = { at: new Date().toISOString(), project: project.name, rollbackDeployment: rollback, productionBranch: project.production_branch, productionIndexingBranch: prod.env_vars.ZENPLAY_PRODUCTION_BRANCH.value, productionForceNoindex: prod.env_vars.ZENPLAY_NOINDEX?.value ?? null, previewForceNoindex: preview.env_vars.ZENPLAY_NOINDEX.value, existingVariablesPreserved: true, checkoutModeUnset: true, analyticsDisabled: true }
await writeFile(join(evidence, 'settings.json'), JSON.stringify(settings, null, 2) + '\n')
const env = { ...process.env, CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }
for (const name of Object.keys(env)) if (name.startsWith('VITE_') || ['ZENPLAY_NOINDEX', 'ZENPLAY_PRODUCTION_BRANCH'].includes(name)) delete env[name]
for (const [name, entry] of Object.entries(prod.env_vars)) if (entry?.value !== undefined) env[name] = entry.value
delete env.VITE_SUPPORT_CHECKOUT_MODE
assert.equal(env.ZENPLAY_PRODUCTION_BRANCH, 'main'); assert.ok(!env.ZENPLAY_NOINDEX)
const run = args => {
  const result = spawnSync(process.execPath, args, { cwd: stage, env, windowsHide: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  assert.equal(result.status, 0, `Candidate command failed: ${args.join(' ')}`)
}
run([join(root, 'node_modules/typescript/bin/tsc'), '-b'])
run([join(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/seo/render.tsx', '--outDir', 'dist-ssr'])
run([join(root, 'node_modules/vite/bin/vite.js'), 'build'])
run(['scripts/verify-seo-build.mjs'])
assert.match(await readFile(join(stage, 'dist/robots.txt'), 'utf8'), /Allow: \//)
assert.doesNotMatch(await readFile(join(stage, 'dist/_headers'), 'utf8'), /^\/\*\n/)
assert.match(await readFile(join(stage, 'dist/_headers'), 'utf8'), /\/profile\/\n {2}X-Robots-Tag: noindex/)
assert.match(await readFile(join(stage, 'dist/_headers'), 'utf8'), /Cache-Control: no-transform/)
await writeFile(join(evidence, 'candidate.json'), JSON.stringify({ at: new Date().toISOString(), stage, sourceManifest: '../privacy-deployment-20261212/candidate.json', gameAndPaymentSourceUnchanged: true, indexingSourceSha256, sourceBaseCommit: manifest.baseCommit, rollbackDeployment: rollback, productionIndexing: true, privateRoutesNoindex: true, checkoutModeUnset: true, cloudSaveSyncReleased: false, analyticsDisabled: true, productionMigrationsApplied: false }, null, 2) + '\n')
console.log('PASS production indexing candidate; existing browser config preserved; private routes noindex; checkout off')
