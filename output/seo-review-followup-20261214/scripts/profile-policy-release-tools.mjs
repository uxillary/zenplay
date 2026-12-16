import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
export const output='planning/zenplay-2/evidence/profile-policy-review-20261214'
export const account='09ac9e23a76d7b3e7290b630f2e90055'
export async function productionProject(){
 const config=await readFile(join(process.env.APPDATA,'xdg.config/.wrangler/config/default.toml'),'utf8')
 const token=config.match(/^oauth_token\s*=\s*"([^"]+)"/m)?.[1];assert(token)
 const r=await fetch(`https://api.cloudflare.com/client/v4/accounts/${account}/pages/projects/zenplay`,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(20000)})
 const data=await r.json();assert(r.ok&&data.success,'Cannot verify production baseline (HTTP '+r.status+'); provider details withheld')
 return data.result
}
