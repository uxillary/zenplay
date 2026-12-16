// Persistent owner-review stack. Local WSL only; separate from all hosted projects.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

export const previewDirectory = resolve('node_modules/.cache/zp09-account-review')
export async function openPreviewStack() {
  await mkdir(previewDirectory, { recursive: true })
  const pointer = resolve(previewDirectory, 'runtime-path.txt')
  const root = (await readFile(pointer, 'utf8').catch(() => '')).trim() || '/home/adam/.cache/zenplay-zp09-preview-' + crypto.randomUUID()
  assert.match(root, /^\/home\/adam\/\.cache\/zenplay-zp09-preview-[a-f0-9-]{36}$/)
  await writeFile(pointer, root)
  const wsl = (args, timeout = 120000) => {
    const r = spawnSync('wsl.exe', ['-d', 'Ubuntu', '--exec', ...args], { encoding: 'utf8', windowsHide: true, timeout })
    if (r.status !== 0) throw Error(`Isolated preview runtime operation failed (${r.status}); credential output withheld`)
    return r.stdout
  }
  const put = (name, text) => {
    assert.match(name, /^[a-zA-Z0-9_./-]+$/)
    const path = root + '/project/supabase/' + name
    wsl(['sh', '-lc', `mkdir -p '${path.slice(0, path.lastIndexOf('/'))}'; printf '%s' '${Buffer.from(text).toString('base64')}' | base64 -d > '${path}'`])
  }
  const cli = args => {
    assert.ok(!args.some(arg => /^(--remote|--linked|--project-ref|--db-url)/.test(arg)))
    return wsl(['env', 'SUPABASE_HOME=' + root + '/home', 'SUPABASE_EXPERIMENTAL_STACK_ENABLED=1', root + '/supabase', ...args, '--workdir', root + '/project'])
  }
  let binary = false
  try { wsl(['test', '-x', root + '/supabase']); binary = true } catch { /* First launch. */ }
  if (!binary) wsl(['sh', '-lc', `set -eu
mkdir -p '${root}'
curl --fail --silent --show-error --location --max-time 120 https://github.com/supabase/cli/releases/download/v3.6.0/supabase_3.6.0_linux_amd64.tar.gz --output '${root}/cli.tar.gz'
curl --fail --silent --show-error --location --max-time 30 https://github.com/supabase/cli/releases/download/v3.6.0/checksums.txt --output '${root}/checksums.txt'
expected=$(awk '$2 == "supabase_3.6.0_linux_amd64.tar.gz" {print $1}' '${root}/checksums.txt')
actual=$(sha256sum '${root}/cli.tar.gz' | cut -d ' ' -f 1)
test -n "$expected" && test "$expected" = "$actual"
tar -xzf '${root}/cli.tar.gz' -C '${root}' supabase`], 180000)
  assert.equal(wsl([root + '/supabase', '--version']).trim(), '3.6.0')
  put('config.jsonc', JSON.stringify({
    project_id: 'zenplay-zp09-owner-review', experimental: { stack: { enabled: true } },
    api: { enabled: true, schemas: ['public'], extra_search_path: ['public', 'extensions'], max_rows: 1000 },
    db: { major_version: 17, seed: { enabled: false } },
    auth: { enabled: true, site_url: 'http://127.0.0.1:5173', enable_signup: true, jwt_expiry: 3600,
      rate_limit: { email_sent: 100, token_verifications: 100, sign_in_sign_ups: 100 },
      email: { enable_signup: true, enable_confirmations: true, max_frequency: '1s', otp_length: 6, otp_expiry: 600,
        template: { confirmation: { subject: 'ZenPlay review sign-in code', content_path: './supabase/templates/confirmation.html' }, magic_link: { subject: 'ZenPlay review sign-in code', content_path: './supabase/templates/magic_link.html' } } } },
    local_smtp: { enabled: true }, realtime: { enabled: false }, studio: { enabled: false }, storage: { enabled: false }, analytics: { enabled: false }, edge_runtime: { enabled: true, policy: 'per_worker' },
  }, null, 2))
  for (const name of ['migrations/20260928090000_create_private_profiles.sql', 'migrations/20261211090000_player_continuity.sql', 'templates/confirmation.html', 'templates/magic_link.html', 'functions/delete-account/index.ts', 'functions/delete-account/handler.ts']) put(name, await readFile('supabase/' + name, 'utf8'))
  wsl(['sh', '-lc', `SUPABASE_HOME='${root}/home' SUPABASE_EXPERIMENTAL_STACK_ENABLED=1 '${root}/supabase' stack start --runtime native --stack zp09-owner-review --exclude realtime,storage,studio,analytics,pooler --eager --workdir '${root}/project' > '${root}/start.log' 2>&1`], 600000)
  const status = JSON.parse(cli(['stack', 'status', '--stack', 'zp09-owner-review', '--output-format', 'json']))
  assert.equal(status.identity.project_root, root + '/project'); assert.equal(status.runtime, 'native')
  for (const field of ['API_URL', 'MAILPIT_URL', 'DB_URL']) assert.equal(new URL(status.env[field]).hostname, '127.0.0.1')
  return {
    api: status.env.API_URL.replace(/\/$/, ''), mail: status.env.MAILPIT_URL.replace(/\/$/, ''), publicKey: status.env.PUBLISHABLE_KEY || status.env.ANON_KEY,
    async allowOrigin(origin) {
      assert.match(origin, /^https:\/\/[a-z0-9-]+\.trycloudflare\.com$/)
      const handler = await readFile('supabase/functions/delete-account/handler.ts', 'utf8')
      put('functions/delete-account/handler.ts', handler.replace('const allowedOrigins = new Set([', 'const allowedOrigins = new Set([' + JSON.stringify(origin) + ','))
    },
    stop() { cli(['stack', 'stop', '--stack', 'zp09-owner-review']) },
  }
}
