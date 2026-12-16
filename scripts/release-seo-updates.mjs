// Publish the approved editorial delta over the verified live source, preserving services.
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir, readdir, copyFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { resolve, join, relative } from 'node:path'
import { pathToFileURL } from 'node:url'
import { productionProject, account } from './profile-policy-release-tools.mjs'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const root = resolve('.'), output = resolve('planning/zenplay-2/evidence/seo-published-20261215')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const save = (name, value) => writeFile(join(output, name + '.json'), JSON.stringify(value, null, 2) + '\n')
const load = async name => JSON.parse(await readFile(join(output, name + '.json'), 'utf8'))
const hashes = async directory => {
  const result = {}
  const walk = async dir => { for (const item of await readdir(dir, { withFileTypes: true })) { const path = join(dir, item.name); if (item.isDirectory()) await walk(path); else result[relative(directory, path).replaceAll('\\', '/')] = sha(await readFile(path)) } }
  await walk(directory); return result
}
const configHash = p => sha(JSON.stringify(p.deployment_configs))
await mkdir(output, { recursive: true })
const command = process.argv[2]
if (command === 'prepare') {
  const previous = JSON.parse(await readFile('scripts/backup/recovery/deployed-completed-site-20261215.json', 'utf8'))
  const p = await productionProject()
  assert.equal(p.canonical_deployment.id, previous.deploymentId, 'Live deployment changed; inspect its source before preparing')
  assert.equal(p.production_branch, 'main')
  assert.equal(Object.keys(previous.files).length, 0)
  for (const [key, value] of Object.entries(previous.buildEnvironment).filter(([key]) => key.startsWith('VITE_') || key === 'ZENPLAY_PRODUCTION_BRANCH')) assert.equal(p.deployment_configs.production.env_vars[key]?.value, value, key)
  assert(!p.deployment_configs.production.web_analytics_tag && !p.deployment_configs.production.web_analytics_token)
  const stage = resolve('.seo-release-' + randomUUID() + '.local')
  await mkdir(stage)
  execFileSync('git', ['archive', '--format=tar', '--output=' + join(stage, 'source.tar'), previous.baseGitCommit, 'src', 'public', 'scripts', 'supabase', 'index.html', 'package.json', 'package-lock.json', 'vite.config.ts', 'tsconfig.json', 'tsconfig.app.json', 'tsconfig.node.json'], { windowsHide: true })
  execFileSync('tar', ['-xf', join(stage, 'source.tar'), '-C', stage], { windowsHide: true })
  const original = await hashes(join(stage, 'src'))
  const files = (await readdir('src/editorial')).filter(name => /\.(?:tsx?|css)$/.test(name)).map(name => 'src/editorial/' + name)
  files.push('src/seo/publicContent.ts', 'src/seo/discovery.test.ts', 'scripts/seoCases.mjs', 'scripts/verify-seo-build.mjs', 'scripts/verify-organic-discovery.mjs', 'scripts/verify-search-troubleshooting.mjs', 'scripts/verify-word-search-printables.mjs', 'scripts/verify-zp10.mjs')
  const delta = {}
  for (const file of files) {
    const bytes = await readFile(file)
    let old; try { old = await readFile(join(stage, file)) } catch { /* New editorial files are expected. */ }
    if (old && sha(old) === sha(bytes)) continue
    await copyFile(file, join(stage, file)); delta[file] = { sha256: sha(bytes), base64: bytes.toString('base64') }
  }
  const current = await hashes(join(stage, 'src'))
  for (const [path, hash] of Object.entries(original)) if (!path.startsWith('editorial/') && !['seo/publicContent.ts', 'seo/discovery.test.ts'].includes(path)) assert.equal(current[path], hash, `Unapproved source change: ${path}`)
  for (const path of ['/', '/profile-stars/terms/', '/sw.js']) {
    const file = path === '/sw.js' ? 'sw.js' : path.slice(1) + 'index.html'
    const response = await fetch('https://playadfree.games' + path, { signal: AbortSignal.timeout(20000) })
    assert.equal(response.status, 200)
    const body = (await response.text()).replace(/<meta name="agent:[^"]+" content="[^"]*">/g, '')
    assert.equal(sha(body), previous.artifactsSha256[file], `Live artifact drift: ${path}`)
    if (path === '/') await writeFile(join(output, 'baseline-home.html'), body)
  }
  // The frozen directory is inside the repository; Node/TypeScript resolve its
  // dependencies from the parent's existing node_modules without a junction.
  const env = { ...process.env }
  for (const key of Object.keys(env)) if (key.startsWith('VITE_') || key.startsWith('ZENPLAY_')) delete env[key]
  for (const [key, value] of Object.entries(p.deployment_configs.production.env_vars)) if (key.startsWith('VITE_') || key.startsWith('ZENPLAY_')) env[key] = value.value
  Object.assign(env, previous.buildEnvironment)
  const run = async (name, args) => {
    const result = spawnSync(process.execPath, args, { cwd: stage, env, encoding: 'utf8', windowsHide: true, maxBuffer: 16 * 1024 * 1024 })
    await writeFile(join(output, name + '.log'), (result.stdout ?? '') + (result.stderr ?? ''))
    assert.equal(result.status, 0, name + ' failed; inspect evidence')
  }
  await run('typecheck', [join(root, 'node_modules/typescript/bin/tsc'), '-b'])
  await run('ssr-build', [join(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/seo/render.tsx', '--outDir', 'dist-ssr'])
  await run('production-build', [join(root, 'node_modules/vite/bin/vite.js'), 'build'])
  await run('seo', ['scripts/verify-seo-build.mjs'])
  await run('editorial-unit', ['--test', '--experimental-strip-types', 'src/editorial/*.test.ts', 'src/seo/discovery.test.ts'])
  const homeBody = html => html.match(/<body>([\s\S]*?)<\/body>/)[1]
  assert.equal(homeBody(await readFile(join(stage, 'dist/index.html'), 'utf8')), homeBody(await readFile(join(output, 'baseline-home.html'), 'utf8')), 'Preserve the live homepage markup')
  const sourceSha256 = await hashes(join(stage, 'src')), artifactsSha256 = await hashes(join(stage, 'dist'))
  const publicPaths = [...(await readFile(join(stage, 'dist/sitemap.xml'), 'utf8')).matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url).pathname)
  const newPublicPaths = publicPaths.filter(path => !previous.artifactsSha256[path.slice(1) + 'index.html'])
  const candidate = { at: new Date().toISOString(), stage, baseCommit: previous.baseGitCommit, previousDeployment: previous.deploymentId, delta, sourceSha256, artifactsSha256, publicPaths, newPublicPaths, buildEnvironment: previous.buildEnvironment, configurationSha256: configHash(p), buildPassed: true, homepageMarkupPreserved: true }
  candidate.candidateSha256 = sha(JSON.stringify({ sourceSha256, artifactsSha256, flags: candidate.buildEnvironment }))
  await save('candidate', candidate)
  console.log(JSON.stringify({ prepared: true, stage, changedSource: Object.keys(delta), newPublicPaths, publicUrls: publicPaths.length, candidateSha256: candidate.candidateSha256 }))
} else if (command === 'qualify') {
  const c = await load('candidate')
  await mkdir(join(c.stage, 'planning/zenplay-2/tools'), { recursive: true })
  await writeFile(join(c.stage, 'planning/zenplay-2/tools/browser.mjs'), execFileSync('git', ['show', c.baseCommit + ':planning/zenplay-2/tools/browser.mjs'], { windowsHide: true }))
  const run = async (name, args, extraEnv = {}) => {
    const result = spawnSync(process.execPath, args, { cwd: c.stage, env: { ...process.env, ...extraEnv }, encoding: 'utf8', windowsHide: true, maxBuffer: 12 * 1024 * 1024 })
    await writeFile(join(output, name + '.log'), (result.stdout ?? '') + (result.stderr ?? ''))
    assert.equal(result.status, 0, name + ' failed; inspect evidence')
  }
  await run('candidate-print-browser', ['--experimental-strip-types', 'scripts/verify-word-search-printables.mjs'])
  const printEvidence = join(c.stage, 'planning/zenplay-2/evidence/organic-word-search-printables-20261215')
  await copyFile(join(printEvidence, 'print-checks.json'), join(output, 'candidate-print-checks.json'))
  await copyFile(join(printEvidence, 'printable-word-search-phone.png'), join(output, 'candidate-print-phone.png'))
  await run('solitaire', ['--experimental-strip-types', 'scripts/verify-solitaire-design.mjs'], { ZENPLAY_DESIGN_EVIDENCE: pathToFileURL(join(output, 'solitaire') + '/').href, ZENPLAY_DESIGN_CAPTURES: '0', ZENPLAY_DESIGN_CACHE_DIR: join(c.stage, '.cache-solitaire') })
  assert.deepEqual(await hashes(join(c.stage, 'src')), c.sourceSha256)
  assert.deepEqual(await hashes(join(c.stage, 'dist')), c.artifactsSha256)
  await save('qualification', { at: new Date().toISOString(), candidateSha256: c.candidateSha256, passed: true, checks: ['production-configured isolated build and SEO', 'editorial unit tests', 'homepage body identical to live baseline', 'puzzle data/keyboard/print/game/install/offline browser check', 'A4 and Letter four-page exports; existing rules remain one page', 'eight Solitaire regression groups'], sourceScope: Object.keys(c.delta) })
  console.log(JSON.stringify({ qualified: true, candidateSha256: c.candidateSha256 }))
} else if (command === 'publish') {
  const c = await load('candidate'), p = await productionProject(), qualification = await load('qualification')
  assert.equal(p.canonical_deployment.id, c.previousDeployment)
  assert.equal(configHash(p), c.configurationSha256)
  assert.equal(qualification.candidateSha256, c.candidateSha256); assert(qualification.passed)
  assert.deepEqual(await hashes(join(c.stage, 'src')), c.sourceSha256)
  assert.deepEqual(await hashes(join(c.stage, 'dist')), c.artifactsSha256)
  const cli = 'C:/Users/trigg/AppData/Local/npm-cache/_npx/5b1755f15b6fdad9/node_modules/wrangler/bin/wrangler.js'
  const result = spawnSync(process.execPath, [cli, 'pages', 'deploy', join(c.stage, 'dist'), '--project-name', 'zenplay', '--branch', 'main', '--commit-hash', c.baseCommit, '--commit-dirty=true', '--commit-message', 'Publish SEO guides and printable Word Search resource'], { encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024, env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: account, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: join(output, 'wrangler.log') } })
  await writeFile(join(output, 'publish.log'), (result.stdout ?? '') + (result.stderr ?? '')); assert.equal(result.status, 0, 'Upload failed; inspect publish log')
  const urls = [...result.stdout.matchAll(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/g)]; assert(urls.length)
  const deploymentUrl = urls.at(-1)[0], prefix = urls.at(-1)[1]
  let live
  for (let i = 0; i < 20; i++) { live = await productionProject(); if (live.canonical_deployment.id.startsWith(prefix) && live.canonical_deployment.latest_stage.status === 'success') break; await new Promise(resolve => setTimeout(resolve, 1000)) }
  assert(live.canonical_deployment.id.startsWith(prefix)); assert.equal(live.canonical_deployment.latest_stage.status, 'success'); assert.equal(configHash(live), c.configurationSha256)
  const published = { at: new Date().toISOString(), deploymentId: live.canonical_deployment.id, deploymentUrl, previousDeployment: c.previousDeployment, candidateSha256: c.candidateSha256, productionConfigurationPreserved: true }
  await save('published', published)
  await writeFile('scripts/backup/recovery/deployed-seo-20261215.json', JSON.stringify({ format: 'zenplay-deployed-source-delta', version: 1, capturedAt: published.at, deploymentId: published.deploymentId, baseGitCommit: c.baseCommit, files: c.delta, artifactsSha256: c.artifactsSha256, buildEnvironment: c.buildEnvironment, requiredPublicBrowserVariableNames: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'], liveCheckoutEnabled: true, reviewCheckoutLocked: false }, null, 2) + '\n')
  console.log(JSON.stringify(published))
} else if (command === 'verify') {
  const c = await load('candidate'), published = await load('published'), p = await productionProject()
  assert.equal(p.canonical_deployment.id, published.deploymentId); assert.equal(configHash(p), c.configurationSha256)
  const paths = [...new Set([...c.publicPaths, '/profile/', '/settings/', '/install/', '/privacy/', '/profile-stars/terms/', '/robots.txt', '/sitemap.xml', '/sw.js'])]
  const pages = []
  for (let index = 0; index < paths.length; index += 6) await Promise.all(paths.slice(index, index + 6).map(async path => {
    const file = /\.(?:xml|txt|js)$/.test(path) ? path.slice(1) : path.slice(1) + 'index.html'
    const response = await fetch('https://playadfree.games' + path, { headers: { 'Cache-Control': 'no-cache' }, signal: AbortSignal.timeout(20000) })
    assert.equal(response.status, 200, path)
    const html = await response.text(), body = html.replace(/<meta name="agent:[^"]+" content="[^"]*">/g, '')
    assert.equal(sha(body), c.artifactsSha256[file], path)
    assert(!/static\.cloudflareinsights\.com\/beacon|data-cf-beacon/.test(body))
    if (c.publicPaths.includes(path)) {
      assert.match(body, /name="robots" content="index,follow"/)
      assert.ok(body.includes(`rel="canonical" href="https://playadfree.games${path}"`))
    } else if (path.endsWith('/')) {
      assert.match(body, /name="robots" content="noindex,follow"/)
      assert.match(response.headers.get('x-robots-tag') ?? '', /noindex/)
    }
    pages.push({ path, status: 200, matchesCandidate: true })
  }))
  await save('public-artifacts', { at: new Date().toISOString(), deploymentId: published.deploymentId, pages, sitemapUrls: c.publicPaths.length, productionConfigurationPreserved: true, analyticsOff: true })
  const browser = await openBrowser(), { navigate, evaluate, waitFor, viewport, click, send } = browser
  try {
    await send('Network.setBlockedURLs', { urls: ['*create-profile-checkout*', '*create-support-checkout*'] })
    await viewport(390, 1000)
    for (const path of c.newPublicPaths) {
      await navigate('https://playadfree.games' + path)
      await waitFor(`!!document.querySelector('.zp-play-next') && history.state?.zenplayNavigationVersion===2`)
      assert.equal(await evaluate(`document.querySelector('link[rel=canonical]').href`), 'https://playadfree.games' + path)
      assert.ok(await evaluate(`document.documentElement.scrollWidth<=innerWidth+1`), path)
    }
    const printPath = '/discover/printable-word-searches/'
    await navigate('https://playadfree.games' + printPath)
    await waitFor(`!!document.querySelector('.zp-word-sheets') && history.state?.zenplayNavigationVersion===2`)
    await click('.zp-word-sheet-answer-toggle')
    await waitFor(`document.querySelector('.zp-word-sheet-answer').dataset.revealed==='true'`)
    await click('.zp-word-sheet-answer-toggle')
    await send('Emulation.setEmulatedMedia', { media: 'print' })
    const pdf = Buffer.from((await send('Page.printToPDF', { paperWidth: 210/25.4, paperHeight: 297/25.4, displayHeaderFooter: false, printBackground: false })).data, 'base64')
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 4)
    await writeFile(join(output, 'live-print-check.pdf'), pdf)
    await send('Emulation.setEmulatedMedia', { media: '' })
    await evaluate(`document.querySelector('.zp-word-sheet-tools').scrollIntoView({block:'start'});window.scrollBy(0,-90)`)
    await browser.screenshot(join(output, 'live-printable-phone.png'))
    await evaluate(`document.querySelector('.zp-play-next .zp-primary-link').scrollIntoView({block:'center'})`)
    await click('.zp-play-next .zp-primary-link')
    await waitFor(`location.pathname==='/games/word-search/' && !!document.querySelector('.word-search-grid')`)
    await navigate('https://playadfree.games' + printPath)
    await waitFor(`history.state?.zenplayNavigationVersion===2`)
    await evaluate(`document.querySelector('.zp-play-next a[href="/install/"]').scrollIntoView({block:'center'})`)
    await click('.zp-play-next a[href="/install/"]')
    await waitFor(`location.pathname==='/install/' && !!document.querySelector('.zp-install-help')`)
    const offlineDeadline = Date.now() + 60000
    while (Date.now() < offlineDeadline) {
      if (await evaluate(`!!navigator.serviceWorker.controller`)) break
      if (await evaluate(`navigator.serviceWorker.getRegistration().then(registration=>registration?.active?.state==='activated')`)) {
        // This release preserves clientsClaim:false. A fresh install takes
        // control on the next navigation, without changing update behaviour.
        await navigate('https://playadfree.games' + printPath)
        await waitFor(`!!document.querySelector('.zp-word-sheets') && history.state?.zenplayNavigationVersion===2`)
        break
      }
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
    const workerStatus = await evaluate(`navigator.serviceWorker.getRegistrations().then(registrations=>registrations.map(registration=>({scope:registration.scope,active:registration.active?.state,installing:registration.installing?.state,waiting:registration.waiting?.state})))`)
    await save('live-worker-status', { at: new Date().toISOString(), workerStatus, controlled: await evaluate(`!!navigator.serviceWorker.controller`), errors: browser.events.filter(event=>event.method==='Runtime.consoleAPICalled' && event.params.type==='error').map(event=>event.params.args.map(arg=>arg.value ?? arg.description)) })
    assert.ok(await evaluate(`!!navigator.serviceWorker.controller`), 'Fresh live offline installation must finish; inspect live-worker-status.json')
    await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
    await navigate('https://playadfree.games' + printPath)
    await waitFor(`!!document.querySelector('.zp-word-sheets') && history.state?.zenplayNavigationVersion===2`)
    await click('.zp-word-sheet-answer-toggle')
    await waitFor(`document.querySelector('.zp-word-sheet-answer').dataset.revealed==='true'`)
    await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
    const errors = browser.events.filter(event => event.method === 'Runtime.exceptionThrown' || event.method === 'Runtime.consoleAPICalled' && event.params.type === 'error')
    assert.deepEqual(errors, [])
    const checkoutRequests = browser.events.filter(event => event.method === 'Network.requestWillBeSent' && /create-(?:profile|support)-checkout/.test(event.params.request.url)).length
    assert.equal(checkoutRequests, 0)
    await save('live-browser', { at: new Date().toISOString(), deploymentId: published.deploymentId, passed: true, pages: c.newPublicPaths, printPages: 4, gameAndInstallNavigation: true, offlinePrintResource: true, checkoutRequests, errors, screenshots: 1 })
  } finally { await browser.close() }
  assert.equal((await productionProject()).canonical_deployment.id, published.deploymentId)
  console.log(JSON.stringify({ verified: true, responses: pages.length, indexableUrls: c.publicPaths.length, deploymentId: published.deploymentId }))
} else throw Error('Use prepare, qualify, publish or verify')
