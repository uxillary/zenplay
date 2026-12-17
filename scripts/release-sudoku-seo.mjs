// Owner-approved Sudoku editorial publication; freeze the clean live GitHub source.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { resolve, join, relative, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
import { productionProject, account } from './profile-policy-release-tools.mjs'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const root = resolve('.'), output = resolve('planning/zenplay-2/evidence/sudoku-seo-published-20261216')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const configHash = p => sha(JSON.stringify(p.deployment_configs))
const save = (name, data) => writeFile(join(output, name + '.json'), JSON.stringify(data, null, 2) + '\n')
const load = async name => JSON.parse(await readFile(join(output, name + '.json'), 'utf8'))
const hashes = async directory => {
  const result = {}
  const walk = async dir => { for (const item of await readdir(dir, { withFileTypes: true })) { const file = join(dir, item.name); if (item.isDirectory()) await walk(file); else result[relative(directory, file).replaceAll('\\', '/')] = sha(await readFile(file)) } }
  await walk(directory); return result
}
const cleanHtml = html => html.replace(/<meta name="agent:[^"]+" content="[^"]*">/g, '')
const body = html => html.match(/<body>([\s\S]*?)<\/body>/)[1]
const run = async (stage, name, args, env = process.env) => {
  const r = spawnSync(process.execPath, args, { cwd: stage, env, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 })
  await writeFile(join(output, name + '.log'), (r.stdout ?? '') + (r.stderr ?? ''))
  assert.equal(r.status, 0, name + ' failed; inspect evidence')
}
const build = async (stage, name, env) => {
  await run(stage, name + '-typecheck', [join(root, 'node_modules/typescript/bin/tsc'), '-b'], env)
  await run(stage, name + '-ssr', [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/seo/render.tsx', '--outDir', 'dist-ssr'], env)
  await run(stage, name + '-build', [join(root, 'node_modules/vite/bin/vite.js'), 'build'], env)
}
await mkdir(output, { recursive: true })
const command = process.argv[2]
if (command === 'prepare') {
  const p = await productionProject(), d = p.canonical_deployment
  assert.equal(d.deployment_trigger.type, 'github:push')
  assert.equal(d.deployment_trigger.metadata.commit_dirty, false)
  assert.equal(p.production_branch, 'main')
  assert(!p.deployment_configs.production.web_analytics_tag && !p.deployment_configs.production.web_analytics_token)
  const baseCommit = d.deployment_trigger.metadata.commit_hash
  const stage = resolve(process.env.ZENPLAY_RELEASE_STAGE ?? '.sudoku-seo-release-' + randomUUID() + '.local')
  assert(dirname(stage) === root && /\.sudoku-seo-release-[\da-f-]+\.local$/.test(stage))
  if (!process.env.ZENPLAY_RELEASE_STAGE) {
    await mkdir(stage)
    // Include the tracked editorial/previews scanned by Tailwind.
    execFileSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.eol=lf', 'archive', '--format=tar', '--output=' + join(stage, 'source.tar'), baseCommit], { windowsHide: true })
    execFileSync('tar', ['-xf', join(stage, 'source.tar'), '-C', stage], { windowsHide: true })
  }
  // The Windows archive export applies native line endings to this template;
  // Linux Pages uses LF, which also determines HTML precache revisions.
  await writeFile(join(stage, 'index.html'), (await readFile(join(stage, 'index.html'), 'utf8')).replaceAll('\r', ''))
  const normalizePublic = async dir => {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      const file = join(dir, entry.name)
      if (entry.isDirectory()) await normalizePublic(file)
      else if (/\.(svg|json|txt|html|xml|webmanifest|css|js)$/.test(file)) await writeFile(file, (await readFile(file, 'utf8')).replaceAll('\r', ''))
    }
  }
  await normalizePublic(join(stage, 'public'))
  const env = { ...process.env }, buildEnvironment = { CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }
  for (const key of Object.keys(env)) if (key.startsWith('VITE_') || key.startsWith('ZENPLAY_')) delete env[key]
  for (const [key, value] of Object.entries(p.deployment_configs.production.env_vars)) if (key.startsWith('VITE_') || key.startsWith('ZENPLAY_')) env[key] = value.value
  Object.assign(env, buildEnvironment)
  for (const key of ['ZENPLAY_PRODUCTION_BRANCH', 'VITE_ACCOUNT_SYNC_ENABLED', 'VITE_PROFILE_STARS_MODE', 'VITE_PROFILE_REVIEW_ONLY', 'VITE_PUBLIC_SHOWCASES_ENABLED']) buildEnvironment[key] = env[key]
  if (!process.env.ZENPLAY_RELEASE_REUSE_BASELINE) await build(stage, 'baseline', env)
  const baselineArtifacts = await hashes(join(stage, 'dist'))
  const representativePaths = ['/', '/games/sudoku/', '/games/nonograms/', '/profile-stars/terms/', '/sw.js']
  for (const path of representativePaths) {
    const response = await fetch('https://playadfree.games' + path, { signal: AbortSignal.timeout(20000) })
    assert.equal(response.status, 200, path)
    const html = cleanHtml(await response.text()), file = path === '/sw.js' ? 'sw.js' : path.slice(1) + 'index.html'
    if (path === '/sw.js') {
      // Workbox emits identical bytes with a platform-dependent chunk filename.
      const local = await readFile(join(stage, 'dist/sw.js'), 'utf8')
      const workerName = s => s.match(/\.\/workbox-[\da-f]+/)?.[0].slice(2) + '.js'
      assert.equal(sha(await (await fetch('https://playadfree.games/' + workerName(html))).text()), sha(await readFile(join(stage, 'dist', workerName(local)))))
      const entries = s => [...s.matchAll(/\{url:"([^"]+)",revision:(null|"[^"]*")\}/g)].map(m => m[0]).sort()
      assert.deepEqual(entries(html), entries(local), 'Preserve every live precache URL and revision')
      const behavior = s => s.replace(/workbox-[\da-f]+/g, 'workbox-HASH').replace(/\{url:"([^"]+)",revision:(null|"[^"]*")\}/g, 'ENTRY')
      assert.equal(sha(behavior(html)), sha(behavior(local)), 'Preserve worker behavior independent of filesystem ordering')
    } else assert.equal(sha(html), baselineArtifacts[file], 'Rebuilt live-source drift: ' + path)
    if (path === '/') await writeFile(join(output, 'baseline-home.html'), html)
  }
  const original = await hashes(join(stage, 'src'))
  const files = ['src/editorial/SudokuPrintPack.tsx', 'src/editorial/PointingPairLesson.tsx', 'src/editorial/sudokuResources.css', 'src/editorial/printableSudoku.ts', 'src/editorial/pointingPairExample.ts', 'src/editorial/sudokuResourceArticles.ts', 'src/editorial/sudokuResources.test.ts', 'src/editorial/searchArticles.ts', 'src/editorial/SearchArticleBody.tsx', 'src/editorial/printableArticles.ts', 'src/seo/discovery.test.ts', 'scripts/seoCases.mjs', 'scripts/verify-organic-discovery.mjs', 'scripts/verify-search-troubleshooting.mjs', 'scripts/verify-sudoku-resources.mjs']
  const delta = {}
  for (const file of files) {
    const bytes = await readFile(file)
    let old; try { old = await readFile(join(stage, file)) } catch { /* New resource. */ }
    if (old && sha(old) === sha(bytes)) continue
    await mkdir(dirname(join(stage, file)), { recursive: true }); await copyFile(file, join(stage, file))
    delta[file] = { sha256: sha(bytes), base64: bytes.toString('base64') }
  }
  const current = await hashes(join(stage, 'src'))
  for (const [path, hash] of Object.entries(original)) if (!files.includes('src/' + path)) assert.equal(current[path], hash, 'Unapproved source: ' + path)
  await build(stage, 'candidate', env)
  await run(stage, 'seo', ['scripts/verify-seo-build.mjs'], env)
  await run(stage, 'unit', ['--test', '--experimental-strip-types', 'src/editorial/sudokuResources.test.ts', 'src/games/sudoku/model/rules.test.ts', 'src/seo/discovery.test.ts'], env)
  assert.equal(body(await readFile(join(stage, 'dist/index.html'), 'utf8')), body(await readFile(join(output, 'baseline-home.html'), 'utf8')))
  const sourceSha256 = await hashes(join(stage, 'src')), artifactsSha256 = await hashes(join(stage, 'dist'))
  const publicPaths = [...(await readFile(join(stage, 'dist/sitemap.xml'), 'utf8')).matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
  const newPublicPaths = publicPaths.filter(path => !baselineArtifacts[path.slice(1) + 'index.html'])
  assert.deepEqual(newPublicPaths.sort(), ['/discover/printable-sudoku-large-print/', '/discover/sudoku-pointing-pairs/'])
  assert.equal(publicPaths.length, 48)
  const candidate = { at: new Date().toISOString(), stage, baseCommit, previousDeployment: d.id, delta, sourceSha256, artifactsSha256, publicPaths, newPublicPaths, buildEnvironment, configurationSha256: configHash(p), buildPassed: true, liveSourceReproduced: representativePaths, homepageMarkupPreserved: true }
  candidate.candidateSha256 = sha(JSON.stringify({ sourceSha256, artifactsSha256, flags: buildEnvironment }))
  await save('candidate', candidate)
  console.log(JSON.stringify({ prepared: true, stage, baseCommit, previousDeployment: d.id, publicUrls: publicPaths.length, newPublicPaths, candidateSha256: candidate.candidateSha256 }))
} else if (command === 'qualify') {
  const c = await load('candidate')
  await run(c.stage, 'resource-browser', ['--experimental-strip-types', 'scripts/verify-sudoku-resources.mjs'])
  const evidence = join(c.stage, 'planning/zenplay-2/evidence/organic-sudoku-resources-20261216')
  for (const file of ['browser-checks.json', 'pointing-pair-phone.png']) await copyFile(join(evidence, file), join(output, 'candidate-' + file))
  await run(c.stage, 'solitaire', ['--experimental-strip-types', 'scripts/verify-solitaire-design.mjs'], { ...process.env, ZENPLAY_DESIGN_EVIDENCE: pathToFileURL(join(output, 'solitaire') + '/').href, ZENPLAY_DESIGN_CAPTURES: '0', ZENPLAY_DESIGN_CACHE_DIR: join(c.stage, '.cache-solitaire') })
  assert.deepEqual(await hashes(join(c.stage, 'src')), c.sourceSha256); assert.deepEqual(await hashes(join(c.stage, 'dist')), c.artifactsSha256)
  await save('qualification', { at: new Date().toISOString(), candidateSha256: c.candidateSha256, passed: true, checks: ['exact clean live-source reconstruction', 'production-configured build and 60-document SEO', '12 focused unit tests', 'unchanged homepage body and unrelated source', 'resource responsive/print/keyboard/navigation/offline browser acceptance', 'eight Solitaire design regression groups'] })
  console.log(JSON.stringify({ qualified: true, candidateSha256: c.candidateSha256 }))
} else if (command === 'publish') {
  const c = await load('candidate'), p = await productionProject(), q = await load('qualification')
  assert.equal(p.canonical_deployment.id, c.previousDeployment); assert.equal(configHash(p), c.configurationSha256)
  assert(q.passed); assert.equal(q.candidateSha256, c.candidateSha256)
  assert.deepEqual(await hashes(join(c.stage, 'src')), c.sourceSha256); assert.deepEqual(await hashes(join(c.stage, 'dist')), c.artifactsSha256)
  await run(root, 'publish', ['C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js', 'pages', 'deploy', join(c.stage, 'dist'), '--project-name', 'zenplay', '--branch', 'main', '--commit-hash', c.baseCommit, '--commit-dirty=true', '--commit-message', 'Publish printable Sudoku and pointing-pair SEO resources'], { ...process.env, CLOUDFLARE_ACCOUNT_ID: account, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: join(output, 'wrangler.log') })
  const log = await readFile(join(output, 'publish.log'), 'utf8'), urls = [...log.matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)]
  assert(urls.length); const prefix = urls.at(-1)[1]
  let live
  for (let i = 0; i < 20; i++) { live = await productionProject(); if (live.canonical_deployment.id.startsWith(prefix) && live.canonical_deployment.latest_stage.status === 'success') break; await new Promise(r => setTimeout(r, 1000)) }
  assert(live.canonical_deployment.id.startsWith(prefix)); assert.equal(live.canonical_deployment.latest_stage.status, 'success'); assert.equal(configHash(live), c.configurationSha256)
  const published = { at: new Date().toISOString(), deploymentId: live.canonical_deployment.id, deploymentUrl: urls.at(-1)[0], previousDeployment: c.previousDeployment, candidateSha256: c.candidateSha256, productionConfigurationPreserved: true }
  await save('published', published)
  await writeFile('scripts/backup/recovery/deployed-sudoku-seo-20261216.json', JSON.stringify({ format: 'zenplay-deployed-source-delta', version: 1, capturedAt: published.at, deploymentId: published.deploymentId, baseGitCommit: c.baseCommit, files: c.delta, artifactsSha256: c.artifactsSha256, buildEnvironment: c.buildEnvironment, requiredPublicBrowserVariableNames: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'], liveCheckoutEnabled: true, reviewCheckoutLocked: false }, null, 2) + '\n')
  console.log(JSON.stringify(published))
} else if (command === 'verify') {
  const c = await load('candidate'), published = await load('published'), p = await productionProject()
  assert.equal(p.canonical_deployment.id, published.deploymentId); assert.equal(configHash(p), c.configurationSha256)
  const paths = [...new Set([...c.publicPaths, '/profile/', '/settings/', '/install/', '/privacy/', '/profile-stars/terms/', '/robots.txt', '/sitemap.xml', '/sw.js'])], pages = []
  for (let i = 0; i < paths.length; i += 6) await Promise.all(paths.slice(i, i + 6).map(async path => {
    const response = await fetch('https://playadfree.games' + path, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(20000) })
    assert.equal(response.status, 200, path)
    const html = cleanHtml(await response.text()), file = /\.(?:xml|txt|js)$/.test(path) ? path.slice(1) : path.slice(1) + 'index.html'
    assert.equal(sha(html), c.artifactsSha256[file], path); assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(html))
    if (c.publicPaths.includes(path)) { assert.match(html, /name="robots" content="index,follow"/); assert(html.includes(`rel="canonical" href="https://playadfree.games${path}"`)) }
    else if (path.endsWith('/')) { assert.match(html, /name="robots" content="noindex,follow"/); assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/) }
    pages.push({ path, status: 200, matchesCandidate: true })
  }))
  await save('public-artifacts', { at: new Date().toISOString(), deploymentId: published.deploymentId, pages, sitemapUrls: c.publicPaths.length, productionConfigurationPreserved: true, analyticsOff: true })
  const browser = await openBrowser(), { navigate, evaluate, waitFor, viewport, click, send } = browser
  try {
    await send('Network.setBlockedURLs', { urls: ['*create-profile-checkout*', '*create-support-checkout*'] }); await viewport(390, 1000)
    for (const path of c.newPublicPaths) { await navigate('https://playadfree.games' + path); await waitFor(`!!document.querySelector('.zp-play-next') && history.state?.zenplayNavigationVersion===2`); assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + path); assert(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`)) }
    await click('.zp-pointing-lesson button'); await waitFor(`document.querySelectorAll('[data-removed]').length===2`); await click('.zp-pointing-lesson button'); await waitFor(`document.querySelectorAll('[data-removed]').length===0`)
    const printPath = c.newPublicPaths.find(path => path.includes('printable'))
    await navigate('https://playadfree.games' + printPath); await waitFor(`!!document.querySelector('.zp-sudoku-print-tools') && history.state?.zenplayNavigationVersion===2`)
    await click('.zp-sudoku-answer-toggle'); await waitFor(`document.querySelector('.zp-sudoku-sheet-answer').dataset.revealed==='true'`); await click('.zp-sudoku-answer-toggle')
    await send('Emulation.setEmulatedMedia', { media: 'print' })
    const pdf = Buffer.from((await send('Page.printToPDF', { paperWidth: 210/25.4, paperHeight: 297/25.4, displayHeaderFooter: false, printBackground: false })).data, 'base64')
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 4); await writeFile(join(output, 'live-print-check.pdf'), pdf)
    await send('Emulation.setEmulatedMedia', { media: '' })
    await evaluate(`document.querySelector('.zp-sudoku-print-tools').scrollIntoView({block:'start'});window.scrollBy(0,-90)`); await browser.screenshot(join(output, 'live-printable-phone.png'))
    await evaluate(`document.querySelector('.zp-play-next .zp-primary-link').scrollIntoView({block:'center'})`); await click('.zp-play-next .zp-primary-link'); await waitFor(`location.pathname==='/games/sudoku/' && !!document.querySelector('.sudoku-board')`)
    await navigate('https://playadfree.games' + printPath); await waitFor(`history.state?.zenplayNavigationVersion===2`)
    await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`); await click('.zp-play-next a[href="/install/"]'); await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
    const deadline = Date.now() + 60000
    while (Date.now() < deadline) { if (await evaluate(`!!navigator.serviceWorker.controller`)) break; if (await evaluate(`navigator.serviceWorker.getRegistration().then(r=>r?.active?.state==='activated')`)) { await navigate('https://playadfree.games' + printPath); await waitFor(`history.state?.zenplayNavigationVersion===2`); break } await new Promise(r=>setTimeout(r, 1500)) }
    assert(await evaluate(`!!navigator.serviceWorker.controller`), 'Fresh worker installation')
    await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await navigate('https://playadfree.games' + printPath); await waitFor(`!!document.querySelector('.zp-sudoku-print-tools') && history.state?.zenplayNavigationVersion===2`)
    await click('.zp-sudoku-answer-toggle'); await waitFor(`document.querySelector('.zp-sudoku-sheet-answer').dataset.revealed==='true'`)
    await navigate('https://playadfree.games/discover/sudoku-pointing-pairs/'); await waitFor(`!!document.querySelector('.zp-pointing-lesson') && history.state?.zenplayNavigationVersion===2`); await click('.zp-pointing-lesson button'); await waitFor(`document.querySelectorAll('[data-removed]').length===2`)
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    const errors = browser.events.filter(e => e.method === 'Runtime.exceptionThrown' || e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error')
    assert.deepEqual(errors, [])
    const checkoutRequests = browser.events.filter(e => e.method === 'Network.requestWillBeSent' && /create-(?:profile|support)-checkout/.test(e.params.request.url)).length
    assert.equal(checkoutRequests, 0)
    await save('live-browser', { at: new Date().toISOString(), deploymentId: published.deploymentId, passed: true, pages: c.newPublicPaths, printPages: 4, gameAndInstallNavigation: true, offlineResources: true, checkoutRequests, errors, screenshots: 1 })
  } finally { await browser.close() }
  console.log(JSON.stringify({ verified: true, responses: pages.length, indexableUrls: c.publicPaths.length, deploymentId: published.deploymentId }))
} else throw Error('Use prepare, qualify, publish or verify')
