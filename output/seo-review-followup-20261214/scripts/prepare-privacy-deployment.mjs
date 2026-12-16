// Prepare only the authorised privacy/local-progress delta over the current live base.
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readFile, symlink, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

const root = resolve('.'), stage = resolve('node_modules/.tmp/zenplay-privacy-deployment-20261212')
const base = '7ba88b755256d42027a698c549396a7f0cbeea9f'
const evidence = resolve('planning/zenplay-2/evidence/privacy-deployment-20261212')
await mkdir(stage, { recursive: true }); await mkdir(evidence, { recursive: true })
const archive = resolve('node_modules/.tmp/zenplay-privacy-live-base.tar')
if (!process.argv.includes('--refine')) {
  execFileSync('git', ['archive', '--format=tar', `--output=${archive}`, base], { windowsHide: true })
  execFileSync('tar', ['-xf', archive, '-C', stage], { windowsHide: true })
  await symlink(resolve('node_modules'), join(stage, 'node_modules'), 'junction')
}
const changes = [
  'src/privacy/PrivacyPage.tsx', 'src/privacy/privacy.css', 'src/app/App.tsx', 'src/app/navigation.ts',
  'src/main.tsx', 'src/seo/PublicShell.tsx', 'src/editorial/Editorial.tsx', 'src/components/AccountPanel.tsx',
  'src/components/ContinuityPanel.tsx', 'src/sync/browser.ts', 'src/sync/availability.ts', 'src/sync/availability.test.ts',
  'src/app/navigation.test.ts', 'src/seo/discovery.ts', 'src/seo/discovery.test.ts', 'scripts/seoCases.mjs', 'scripts/verify-seo-build.mjs',
  'scripts/verify-seo-browser.mjs', 'scripts/verify-privacy.mjs',
  'package-lock.json',
]
const hashes = {}
for (const file of changes) {
  await mkdir(dirname(join(stage, file)), { recursive: true }); await copyFile(resolve(file), join(stage, file))
  hashes[file] = createHash('sha256').update(await readFile(resolve(file))).digest('hex')
}
// No payment UI/backend, migrations, credentials, drafts or general asset edits are copied.
const config = await readFile(join(process.env.APPDATA, 'xdg.config', '.wrangler', 'config', 'default.toml'), 'utf8')
const token = config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1]
assert.ok(token, 'Saved Cloudflare login required')
const response = await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay', { headers: { Authorization: `Bearer ${token}` } })
const data = await response.json(); assert.ok(response.ok && data.success, `Project read HTTP ${response.status}`)
const project = data.result, vars = project.deployment_configs.production.env_vars
assert.equal(project.production_branch, 'main')
assert.ok(project.canonical_deployment.id === '60a02c3d-15e2-4abc-8613-c29e96a10795' || process.argv.includes('--refine') && ['f3b1820d', '2456f08f'].some(id => project.canonical_deployment.id.startsWith(id)), 'Live base changed; review before proceeding')
assert.ok(!vars.VITE_SUPPORT_CHECKOUT_MODE?.value, 'Public checkout mode must remain unset')
assert.ok(!project.deployment_configs.production.web_analytics_tag && !project.deployment_configs.production.web_analytics_token)
const env = { ...process.env, CF_PAGES: '1', CF_PAGES_BRANCH: 'main', ZENPLAY_NOINDEX: '1' }
for (const name of Object.keys(env)) if (name.startsWith('VITE_') || name === 'ZENPLAY_PRODUCTION_BRANCH') delete env[name]
for (const [name, entry] of Object.entries(vars)) if (name.startsWith('VITE_')) env[name] = entry.value
assert.equal(env.VITE_SUPABASE_URL, 'https://lwdgvjyodnzmfcdrpsbl.supabase.co')
assert.ok(env.VITE_SUPABASE_PUBLISHABLE_KEY)
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
assert.ok(key.startsWith('sb_publishable_') || JSON.parse(Buffer.from(key.split('.')[1], 'base64url')).role === 'anon', 'Browser key must be public')
delete env.VITE_SUPPORT_CHECKOUT_MODE
const run = args => {
  const result = spawnSync(process.execPath, args, { cwd: stage, env, windowsHide: true, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 })
  if (result.stdout) process.stdout.write(result.stdout)
  if (result.stderr) process.stderr.write(result.stderr)
  assert.equal(result.status, 0, `Failed: ${args.join(' ')}`)
}
run([join(root, 'node_modules/typescript/bin/tsc'), '-b'])
run([join(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/seo/render.tsx', '--outDir', 'dist-ssr'])
run([join(root, 'node_modules/vite/bin/vite.js'), 'build'])
run(['scripts/verify-seo-build.mjs'])
assert.match(await readFile(join(stage, 'dist/robots.txt'), 'utf8'), /Disallow: \//)
assert.match(await readFile(join(stage, 'dist/privacy/index.html'), 'utf8'), /Live checkout is disabled/)
assert.match(await readFile(join(stage, 'dist/_headers'), 'utf8'), /\/privacy\/\*\n {2}Cache-Control: no-transform/)
const manifest = { at: new Date().toISOString(), baseCommit: base, previousDeployment: project.canonical_deployment.id, stage, copiedSourceSha256: hashes, productionBrowserAccountConfigPreserved: true, publicCheckoutModeUnset: true, cloudSavesDisabled: true, analyticsDisabled: true, indexingPolicyPreserved: 'noindex / Disallow /', paymentChangesPublished: false, migrationsApplied: false }
await writeFile(join(evidence, 'candidate.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log('PASS isolated privacy candidate: live base plus explicit privacy/local-progress files; existing public account config; checkout off; indexing unchanged')
