// Narrow production account-sync operator. Credentials stay in process/private files.
import assert from 'node:assert/strict'
import { readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { supabase, target } from './hosted-payment-tools.mjs'
export const projectRef = 'lwdgvjyodnzmfcdrpsbl'
export const cloudflareAccount = '09ac9e23a76d7b3e7290b630f2e90055'
export const output = 'planning/zenplay-2/evidence/zp09-live-rollout-20261214'
export const privateOutput = 'node_modules/.cache/zp09-rollout-private'
assert.equal(target.supabaseProjectRef, projectRef)
await mkdir(output, { recursive: true }); await mkdir(privateOutput, { recursive: true })
export async function cloudflare(path = '', options = {}) {
  const config = await readFile(join(process.env.APPDATA, 'xdg.config/.wrangler/config/default.toml'), 'utf8')
  const token = config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1]; assert.ok(token)
  const response = await fetch('https://api.cloudflare.com/client/v4/accounts/' + cloudflareAccount + '/pages/projects/zenplay' + path, { ...options, headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', ...options.headers }, signal: AbortSignal.timeout(30000) })
  const data = await response.json(); assert.ok(response.ok && data.success, 'Cloudflare project operation failed; credentials withheld')
  return data.result
}
export async function database(readOnly = true) {
  const { pgBin } = JSON.parse(await readFile('C:/Users/trigg/AppData/Local/ZenPlayBackup/settings.json', 'utf8'))
  const dry = supabase(['db', 'dump', '--linked', '--project-ref', projectRef, '--schema', 'public', '--dry-run', '--agent', 'no'])
  const env = { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key))), PGSSLMODE: 'require', PGCONNECT_TIMEOUT: '20', PGOPTIONS: '-c statement_timeout=30000' + (readOnly ? ' -c default_transaction_read_only=on' : '') }
  for (const name of ['PGHOST', 'PGPORT', 'PGUSER', 'PGPASSWORD', 'PGDATABASE']) {
    const value = dry.match(new RegExp('^export ' + name + '="([^\\n]*)"\\s*$', 'm'))?.[1]
    assert.ok(value && !/[\r\n]/.test(value)); env[name] = value.replace(/\\(["\\$`])/g, '$1')
  }
  assert.ok(env.PGHOST.endsWith('.supabase.com')); assert.equal(env.PGDATABASE, 'postgres')
  return sql => {
    const result = spawnSync(join(pgBin, 'psql.exe'), ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], { input: 'set role postgres; ' + sql, env, windowsHide: true, encoding: 'utf8', timeout: 120000, maxBuffer: 8 * 1024 * 1024 })
    if (result.status !== 0) writeFileSync(privateOutput+'/sql-diagnostic.txt', result.stderr ?? '', { mode: 0o600 })
    assert.equal(result.status, 0, 'Account-sync SQL operation failed; credentials and row contents withheld')
    return result.stdout.trim()
  }
}
export const inventorySql = `select json_build_object(
 'continuityInstalled',to_regclass('public.player_continuity') is not null,
 'syncFunctionInstalled',to_regprocedure('public.sync_player_continuity(bigint,jsonb)') is not null,
 'migrationRecorded',exists(select 1 from supabase_migrations.schema_migrations where version='20261211090000'),
 'privateProfiles',(select count(*) from public.private_profiles),
 'users',(select count(*) from auth.users),
 'payments',(select count(*) from public.support_payments),
 'events',(select count(*) from public.support_payment_events),
 'livePayments',(select count(*) from public.support_payments where provider_livemode),
 'liveControls',(select row_to_json(c) from (select checkout_enabled,policies_ready,contract_delivery_ready from public.commerce_live_control)c),
 'profileConstraint',(select pg_get_constraintdef(oid) from pg_constraint where conrelid='public.private_profiles'::regclass and conname='private_profiles_favourite_game_id_check')
);`
