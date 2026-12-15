// Static frontend release only. Does not configure services, migrate or invoke checkout.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, readdir, symlink, copyFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { resolve, join, relative } from 'node:path'
import { preview } from 'vite'
import { createClient } from '@supabase/supabase-js'
import { productionProject, account } from './profile-policy-release-tools.mjs'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { liveStarPurchaseTerms } from '../supabase/functions/_shared/profileStarTerms.ts'

const output = process.env.ZENPLAY_RELEASE_EVIDENCE || 'planning/zenplay-2/evidence/latest-site-release-20261214'
const root = resolve('.'), sha = x => createHash('sha256').update(x).digest('hex')
const flags = { CF_PAGES: '1', CF_PAGES_BRANCH: 'main', ZENPLAY_PRODUCTION_BRANCH: 'main', VITE_ACCOUNT_SYNC_ENABLED: 'true', VITE_PROFILE_STARS_MODE: 'live', VITE_PROFILE_REVIEW_ONLY: 'false', VITE_PUBLIC_SHOWCASES_ENABLED: 'true' }
const overrides = process.env.ZENPLAY_RELEASE_COMMITTED_ONLY === '1' ? [] : ['src/app/navigation.ts', 'src/stars/ProfileStarPolicyPage.tsx']
const save = async (name, data) => writeFile(join(output, name + '.json'), JSON.stringify(data, null, 2) + '\n')
const load = async name => JSON.parse(await readFile(join(output, name + '.json'), 'utf8'))
const hashes = async directory => {
  const result = {}
  const walk = async dir => { for (const e of await readdir(dir, { withFileTypes: true })) { const p = join(dir, e.name); if (e.isDirectory()) await walk(p); else result[relative(directory, p).replaceAll('\\', '/')] = sha(await readFile(p)) } }
  await walk(directory); return result
}
const configuration = p => {
  assert.equal(p.production_branch, 'main')
  for (const [key, value] of Object.entries(flags).filter(([k]) => k.startsWith('VITE_') || k === 'ZENPLAY_PRODUCTION_BRANCH')) assert.equal(p.deployment_configs.production.env_vars[key]?.value, value, key)
  for (const key of ['VITE_SUPPORT_CHECKOUT_MODE', 'VITE_PROFILE_STARS_PREVIEW', 'VITE_ZENPLAY_LIVE_CHECKOUT']) assert(!p.deployment_configs.production.env_vars[key]?.value)
  assert(!p.deployment_configs.production.web_analytics_tag && !p.deployment_configs.production.web_analytics_token)
}
const command = process.argv[2]
await mkdir(output, { recursive: true })
if (command === 'prepare') {
  const p = await productionProject(); configuration(p)
  const previous = JSON.parse(await readFile(process.env.ZENPLAY_RELEASE_BASELINE || 'scripts/backup/recovery/deployed-live-stars-20261214.json', 'utf8'))
  assert.equal(p.canonical_deployment.id, previous.deploymentId, 'Recheck a changed live baseline')
  const baseCommit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  const stage = resolve('.latest-site-release-' + crypto.randomUUID() + '.local')
  await mkdir(stage)
  execFileSync('git', ['archive', '--format=tar', '--output=' + join(stage, 'source.tar'), baseCommit, 'src', 'public', 'scripts', 'supabase', 'index.html', 'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json'], { windowsHide: true })
  execFileSync('tar', ['-xf', join(stage, 'source.tar'), '-C', stage], { windowsHide: true })
  const delta = {}
  for (const file of overrides) { await copyFile(file, join(stage, file)); const bytes = await readFile(file); delta[file] = { sha256: sha(bytes), base64: bytes.toString('base64') } }
  const previousSource = file => previous.files[file] ? Buffer.from(previous.files[file].base64, 'base64').toString('utf8') : execFileSync('git', ['show', previous.baseGitCommit + ':' + file], { encoding: 'utf8' })
  const policy = await readFile(join(stage, 'src/stars/ProfileStarPolicyPage.tsx'), 'utf8'), oldPolicy = previousSource('src/stars/ProfileStarPolicyPage.tsx')
  assert.equal(policy.match(/<aside[\s\S]*?<\/aside>/)[0], oldPolicy.match(/<aside[\s\S]*?<\/aside>/)[0], 'Preserve the live availability and purchase summary while updating navigation')
  assert.equal((await readFile(join(stage, 'supabase/functions/_shared/profileStarTerms.ts'), 'utf8')).replaceAll('\r\n', '\n'), previousSource('supabase/functions/_shared/profileStarTerms.ts').replaceAll('\r\n', '\n'), 'Accepted terms must remain identical')
  await symlink(join(root, 'node_modules'), join(stage, 'node_modules'), 'junction')
  const env = { ...process.env }
  for (const key of Object.keys(env)) if (key.startsWith('VITE_') || key.startsWith('ZENPLAY_')) delete env[key]
  for (const [key, value] of Object.entries(p.deployment_configs.production.env_vars)) if (key.startsWith('VITE_') || key.startsWith('ZENPLAY_')) env[key] = value.value
  Object.assign(env, flags)
  const run = (name, args) => { const r = spawnSync(process.execPath, args, { cwd: stage, env, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 }); return writeFile(join(output, name + '.log'), (r.stdout ?? '') + (r.stderr ?? '')).then(() => assert.equal(r.status, 0, name + ' failed; see evidence')) }
  await run('typecheck', [join(root, 'node_modules/typescript/bin/tsc'), '-b'])
  await run('ssr-build', [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/seo/render.tsx', '--outDir', 'dist-ssr'])
  await run('production-build', [join(root, 'node_modules/vite/bin/vite.js'), 'build'])
  await run('seo', ['scripts/verify-seo-build.mjs'])
  const sourceSha256 = await hashes(join(stage, 'src')), artifactsSha256 = await hashes(join(stage, 'dist'))
  const sitemap = await readFile(join(stage, 'dist/sitemap.xml'), 'utf8')
  const publicPaths = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
  const newPublicPaths = publicPaths.filter(path => !previous.artifactsSha256[path.slice(1) + 'index.html'])
  const c = { at: new Date().toISOString(), stage, baseCommit, previousDeployment: p.canonical_deployment.id, delta, sourceSha256, artifactsSha256, publicPaths, newPublicPaths, buildEnvironment: flags, configurationSha256: sha(JSON.stringify(p.deployment_configs)), buildPassed: true }
  c.candidateSha256 = sha(JSON.stringify({ sourceSha256, artifactsSha256, flags }))
  await save('candidate', c)
  console.log(JSON.stringify({ prepared: true, baseCommit, candidateSha256: c.candidateSha256, previousDeployment: c.previousDeployment }))
} else if (command === 'browser' || command === 'live-browser') {
  const c = await load('candidate'), live = command === 'live-browser', p = await productionProject(); configuration(p)
  const server = live ? null : await preview({ root: c.stage, configFile: join(c.stage, 'vite.config.ts'), preview: { host: '127.0.0.1', port: 0 } })
  const origin = live ? 'https://playadfree.games' : `http://127.0.0.1:${server.httpServer.address().port}`
  const browser = await openBrowser(), checks = []
  try {
    await browser.send('Network.setBlockedURLs', { urls: ['*create-profile-checkout*', '*create-support-checkout*'] })
    await browser.viewport(390, 1000, true)
    for (const path of ['/', '/settings/', '/profile/', '/achievements/', '/profile-stars/terms/', ...(c.newPublicPaths || [])]) {
      await browser.navigate(origin + path); await browser.waitFor(path.startsWith('/games/') ? "!!document.querySelector('.zen-game-shell')" : "!!document.querySelector('[data-screen-heading]')")
      assert.equal(await browser.evaluate("document.querySelectorAll('.zp-site-header').length"), path.startsWith('/games/') ? 0 : 1)
      if (!path.startsWith('/games/')) assert.equal(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), true)
    }
    await browser.navigate(origin + '/profile-stars/terms/'); await browser.waitFor("!!document.querySelector('#star-policy-contract pre')")
    assert.equal(await browser.evaluate("document.querySelector('#star-policy-contract pre').textContent"), liveStarPurchaseTerms)
    assert.equal(await browser.evaluate("document.body.textContent.includes('Live checkout is disabled')"), false)
    await browser.navigate(origin + '/profile/'); await browser.waitFor("!!document.querySelector('.zp-stars') && !!document.querySelector('#account-email')")
    assert.equal(await browser.evaluate("!!document.querySelector('#profile-showcase')"), true)
    assert.equal(await browser.evaluate("document.querySelectorAll('[data-stars-view]').length"), 3)
    checks.push('Shared navigation, mobile layout, configured account form, flat profile studio and opt-in showcases render; full live contract is unchanged')
    if (live) {
      const vars = p.deployment_configs.production.env_vars, url = vars.VITE_SUPABASE_URL.value, key = vars.VITE_SUPABASE_PUBLISHABLE_KEY.value
      const { users } = JSON.parse(await readFile('node_modules/.cache/zp11-hosted-private/test-users.json', 'utf8'))
      const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      const auth = await client.auth.signInWithPassword({ email: users[0].email, password: users[0].password }); assert.equal(auth.error, null)
      const snapshot = await client.functions.invoke('read-profile-commerce', { body: {} }); assert.equal(snapshot.error, null); assert.equal(snapshot.data.mode, 'live'); assert.equal(snapshot.data.starCheckoutAvailable, true)
      await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `if(location.origin===${JSON.stringify(origin)})localStorage.setItem(${JSON.stringify('sb-' + new URL(url).hostname.split('.')[0] + '-auth-token')},${JSON.stringify(JSON.stringify(auth.data.session))})` })
      await browser.navigate(origin + '/profile/'); await browser.waitFor("[...document.querySelectorAll('button')].some(x=>x.textContent==='Sign out')")
      await browser.click('.zp-stars-checkout summary'); await browser.waitFor("!!document.querySelector('#star-consent')")
      assert.equal(await browser.evaluate("document.querySelector('.zp-stars-buy').disabled"), true)
      for (const selector of ['#star-adult', '#star-uk', '#star-consent']) await browser.click(selector)
      await browser.waitFor("!document.querySelector('.zp-stars-buy').disabled")
      assert.equal(await browser.evaluate("document.querySelector('#star-quantity').options.length"), 25)
      checks.push('Existing disposable account reads live availability; quantity and unchecked consent gate checkout; Buy never clicked and checkout endpoints blocked')
    }
    const newReading = c.newPublicPaths?.find(path => path.startsWith('/discover/'))
    if (newReading) { await browser.navigate(origin + newReading); await browser.waitFor("!!document.querySelector('.zp-play-next')") }
    await browser.screenshot(resolve(output, live ? 'live-profile-phone.png' : 'candidate-profile-phone.png'))
    const checkoutRequests = browser.events.filter(e => e.method === 'Network.requestWillBeSent' && /create-(?:profile|support)-checkout/.test(e.params.request.url)).length
    assert.equal(checkoutRequests, 0); assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
    await save(live ? 'live-browser' : 'candidate-browser', { at: new Date().toISOString(), candidateSha256: c.candidateSha256, checks, checkoutRequests, passed: true, screenshots: 1 })
    console.log(JSON.stringify({ live, passed: true, checks, checkoutRequests }))
  } finally { await browser.close(); if (server) await new Promise(r => server.httpServer.close(r)) }
} else if (command === 'publish') {
  const c = await load('candidate'), browser = await load('candidate-browser'), p = await productionProject(); configuration(p)
  assert.equal(p.canonical_deployment.id, c.previousDeployment); assert.equal(sha(JSON.stringify(p.deployment_configs)), c.configurationSha256)
  assert(browser.passed); assert.equal(browser.candidateSha256, c.candidateSha256)
  assert.deepEqual(await hashes(join(c.stage, 'src')), c.sourceSha256); assert.deepEqual(await hashes(join(c.stage, 'dist')), c.artifactsSha256)
  const cli = 'C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
  const r = spawnSync(process.execPath, [cli, 'pages', 'deploy', join(c.stage, 'dist'), '--project-name', 'zenplay', '--branch', 'main', '--commit-hash', c.baseCommit, '--commit-dirty=true', '--commit-message', 'Publish latest reviewed ZenPlay profiles, navigation and settings'], { encoding: 'utf8', windowsHide: true, maxBuffer: 10 * 1024 * 1024, env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: account, WRANGLER_SEND_METRICS: 'false' } })
  await writeFile(join(output, 'publish.log'), (r.stdout ?? '') + (r.stderr ?? '')); assert.equal(r.status, 0, 'Upload failed; see publish log')
  const urls = [...r.stdout.matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)]; assert(urls.length)
  const deploymentUrl = urls.at(-1)[0], id = urls.at(-1)[1]
  let current
  for (let i = 0; i < 20; i++) { current = await productionProject(); if (current.canonical_deployment.id.startsWith(id) && current.canonical_deployment.latest_stage.status === 'success') break; await new Promise(r => setTimeout(r, 1000)) }
  assert(current.canonical_deployment.id.startsWith(id)); assert.equal(current.canonical_deployment.latest_stage.status, 'success'); assert.equal(sha(JSON.stringify(current.deployment_configs)), c.configurationSha256)
  const report = { at: new Date().toISOString(), deploymentId: current.canonical_deployment.id, deploymentUrl, previousDeployment: c.previousDeployment, baseCommit: c.baseCommit, candidateSha256: c.candidateSha256, productionConfigurationPreserved: true }
  await save('published', report)
  await writeFile(process.env.ZENPLAY_RELEASE_RECOVERY || 'scripts/backup/recovery/deployed-latest-site-20261214.json', JSON.stringify({ format: 'zenplay-deployed-source-delta', version: 1, capturedAt: report.at, deploymentId: report.deploymentId, baseGitCommit: c.baseCommit, files: c.delta, artifactsSha256: c.artifactsSha256, buildEnvironment: flags, requiredPublicBrowserVariableNames: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'], liveCheckoutEnabled: true, reviewCheckoutLocked: false }, null, 2) + '\n')
  console.log(JSON.stringify(report))
} else if (command === 'verify') {
  const c = await load('candidate'), published = await load('published'), p = await productionProject(); configuration(p)
  assert.equal(p.canonical_deployment.id, published.deploymentId)
  const pages = []
  for (const path of ['/', '/settings/', '/profile/', '/achievements/', '/profile-stars/terms/', '/privacy/', '/support/', '/sw.js', ...(c.newPublicPaths || [])]) {
    const file = path === '/sw.js' ? 'sw.js' : path.slice(1) + 'index.html'
    const r = await fetch('https://playadfree.games' + path, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(20000) }); assert.equal(r.status, 200)
    const body = await r.text(), normalized = body.replace(/<meta name="agent:[^"]+" content="[^"]*">/g, '')
    assert.equal(sha(normalized), c.artifactsSha256[file], file)
    assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(body))
    if (path === '/' || c.publicPaths?.includes(path)) assert.match(body, /name="robots" content="index,follow"/)
    else if (path !== '/sw.js') { assert.match(body, /name="robots" content="noindex,follow"/); assert.match(r.headers.get('x-robots-tag') ?? '', /noindex/) }
    pages.push({ path, matchesCandidate: true, status: 200 })
  }
  const sitemap = await fetch('https://playadfree.games/sitemap.xml').then(r => r.text()); assert.equal(sha(sitemap), c.artifactsSha256['sitemap.xml'])
  const sitemapUrls = (sitemap.match(/<loc>/g) ?? []).length
  await save('public-artifacts', { at: new Date().toISOString(), deploymentId: published.deploymentId, pages, analyticsOff: true, sitemapUrls }); console.log(JSON.stringify({ verified: true, pages: pages.length, sitemapUrls, deploymentId: published.deploymentId }))
} else throw Error('Use prepare, browser, publish, verify or live-browser')
