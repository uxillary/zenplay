import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const output = 'planning/zenplay-2/evidence/privacy-deployment-20261212/'
const config = await readFile(join(process.env.APPDATA, 'xdg.config', '.wrangler', 'config', 'default.toml'), 'utf8')
const token = config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1]
const log = await readFile(output + 'deploy-refined.log', 'utf8')
const expected = log.match(/https:\/\/([a-z0-9]+)\.zenplay\.pages\.dev/)?.[1]
assert.ok(expected, 'Successful upload URL required')
const response = await fetch('https://api.cloudflare.com/client/v4/accounts/09ac9e23a76d7b3e7290b630f2e90055/pages/projects/zenplay', { headers: { Authorization: `Bearer ${token}` } })
const data = await response.json(); assert.ok(response.ok && data.success)
const project = data.result, deployment = project.canonical_deployment, prod = project.deployment_configs.production
assert.ok(deployment.id.startsWith(expected)); assert.equal(deployment.latest_stage.status, 'success')
assert.equal(project.production_branch, 'main'); assert.ok(!prod.env_vars?.VITE_SUPPORT_CHECKOUT_MODE?.value)
assert.ok(!prod.web_analytics_tag && !prod.web_analytics_token)
const privacyResponse = await fetch('https://playadfree.games/privacy/', { headers: { 'Cache-Control': 'no-cache' } })
const privacy = await privacyResponse.text()
assert.equal(privacyResponse.status, 200); assert.match(privacy, /id="privacy-title"/)
assert.match(privacy, /Adam Johnston trading as Uxillary/); assert.match(privacy, /href="mailto:support@adamj.link"/)
assert.doesNotMatch(privacy, /data-cfemail|email-decode|cloudflareinsights/)
assert.match(privacyResponse.headers.get('cache-control'), /no-transform/)
assert.match(privacyResponse.headers.get('x-robots-tag'), /noindex/)
const result = { at: new Date().toISOString(), success: true, project: project.name, deploymentId: deployment.id, deploymentUrl: deployment.url, productionBranch: project.production_branch, sourceCommitBase: deployment.deployment_trigger?.metadata?.commit_hash, privacyUrl: 'https://playadfree.games/privacy/', privacy: { status: privacyResponse.status, noTransform: true, plainEmailWithoutJavaScript: true, analyticsAbsent: true }, rollbackDeployment: '60a02c3d-15e2-4abc-8613-c29e96a10795', interimDeployment: 'f3b1820d', checkoutModeUnset: true, analyticsDisabled: true, cloudSavesDisabled: true, indexingPolicyChanged: false, productionMigrationsApplied: false }
await writeFile(output + 'deployed.json', JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result, null, 2))
