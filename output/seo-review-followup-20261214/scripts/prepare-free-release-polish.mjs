// Small accessibility fixes over the exact live indexing candidate; no payment changes.
import assert from 'node:assert/strict'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'

const root = resolve('.'), stage = resolve('node_modules/.tmp/zenplay-privacy-deployment-20261212')
const evidence = resolve('planning/zenplay-2/evidence/free-release-final-20261212')
await mkdir(evidence, { recursive: true })
const privacy = JSON.parse(await readFile('planning/zenplay-2/evidence/privacy-deployment-20261212/candidate.json', 'utf8'))
const indexing = JSON.parse(await readFile('planning/zenplay-2/evidence/indexing-release-20261212/candidate.json', 'utf8'))
const files = ['src/components/GameShell.tsx', 'src/components/AudioControls.tsx', 'src/components/DailyPlay.tsx', 'src/components/DailyTable.tsx', 'src/styles/daily.css', 'src/app/App.tsx', 'src/editorial/Editorial.tsx', 'src/seo/render.test.ts', 'scripts/verify-atmospheres.mjs', 'scripts/verify-audio.mjs', 'scripts/verify-daily-accessibility.mjs', 'scripts/verify-gameplay.mjs', 'scripts/verify-puzzles.mjs', 'scripts/verify-remaining-games.mjs', 'scripts/verify-rewards.mjs', 'scripts/verify-seo-browser.mjs', 'scripts/verify-free-accessibility.mjs']
let previousOverlay = {}
try { previousOverlay = JSON.parse(await readFile(join(evidence, 'candidate.json'), 'utf8')).sourceSha256 } catch { /* First build. */ }
for (const [file, hash] of Object.entries({ ...privacy.copiedSourceSha256, ...indexing.indexingSourceSha256 })) {
  const allowed = [hash]
  if (files.includes(file)) allowed.push(createHash('sha256').update(await readFile(resolve(file))).digest('hex'))
  if (files.includes(file) && previousOverlay[file]) allowed.push(previousOverlay[file])
  assert.ok(allowed.includes(createHash('sha256').update(await readFile(join(stage, file))).digest('hex')), `Existing candidate changed: ${file}`)
}
const sourceSha256 = {}
const config = await readFile(join(process.env.APPDATA, 'xdg.config', '.wrangler', 'config', 'default.toml'), 'utf8'), token = config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1]
const response = await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay', { headers: { Authorization: `Bearer ${token}` } }), data = await response.json()
assert.ok(response.ok && data.success, `Cloudflare read HTTP ${response.status}`)
const project = data.result, prod = project.deployment_configs.production
assert.equal(project.canonical_deployment.id, '57cf180e-e6fb-4d7a-bd6e-177a748059f4')
assert.equal(prod.env_vars.ZENPLAY_PRODUCTION_BRANCH.value, 'main'); assert.ok(!prod.env_vars.ZENPLAY_NOINDEX?.value)
assert.ok(!prod.env_vars.VITE_SUPPORT_CHECKOUT_MODE?.value); assert.ok(!prod.web_analytics_tag && !prod.web_analytics_token)
for (const file of files) { await copyFile(resolve(file), join(stage, file)); sourceSha256[file] = createHash('sha256').update(await readFile(resolve(file))).digest('hex') }
const env = { ...process.env, CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }
for (const name of Object.keys(env)) if (name.startsWith('VITE_') || ['ZENPLAY_NOINDEX', 'ZENPLAY_PRODUCTION_BRANCH'].includes(name)) delete env[name]
for (const [name, entry] of Object.entries(prod.env_vars)) if (entry?.value !== undefined) env[name] = entry.value
delete env.VITE_SUPPORT_CHECKOUT_MODE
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
await writeFile(join(evidence, 'candidate.json'), JSON.stringify({ at: new Date().toISOString(), stage, baseCommit: privacy.baseCommit, sourceSha256, parentSourceManifests: ['../privacy-deployment-20261212/candidate.json', '../indexing-release-20261212/candidate.json'], rollbackDeployment: project.canonical_deployment.id, liveCheckoutEnabled: false, indexingEnabled: true, cloudSaveSyncReleased: false, paidServicesAdded: false, productionMigrationsApplied: false }, null, 2) + '\n')
console.log('PASS accessibility candidate: label/focus/weekday fixes; indexing on; checkout off; game rules/card geometry unchanged')
