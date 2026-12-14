import { createClient } from 'npm:@supabase/supabase-js@2.100.0'
import { createShowcaseHandler, type ShowcaseRecord } from './handler.ts'
declare const Deno: { serve(handler: (request: Request) => Promise<Response>): void; env: { get(name: string): string | undefined } }

const client = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } })
const record = (value: Record<string, unknown> | null): ShowcaseRecord | null => value ? {
  accountId: String(value.account_id), slug: String(value.slug), displayName: String(value.display_name), published: value.published === true,
  suspended: value.suspended === true, showStars: value.show_stars === true, showCollections: value.show_collections === true, wornStar: typeof value.worn_star === 'string' ? value.worn_star : null,
} : null
const columns = 'account_id,slug,display_name,published,suspended,show_stars,show_collections,worn_star'
Deno.serve(createShowcaseHandler({
  enabled: Deno.env.get('ZENPLAY_PUBLIC_SHOWCASES_ENABLED') === 'true',
  async authenticate(request) {
    const token = request.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1]
    if (!token) return null
    const { data, error } = await client.auth.getUser(token)
    return !error && data.user?.email_confirmed_at ? data.user.id : null
  },
  async own(id) { const { data, error } = await client.from('profile_showcases').select(columns).eq('account_id', id).maybeSingle(); if (error) throw error; return record(data) },
  async read(slug) { const { data, error } = await client.from('profile_showcases').select(columns).eq('slug', slug).eq('published', true).eq('suspended', false).maybeSingle(); if (error) throw error; return record(data) },
  async save(id, settings) {
    const { data, error } = await client.rpc('publish_collection_showcase', { p_account_id: id, p_name: settings.displayName, p_stars: settings.showStars, p_collections: settings.showCollections, p_worn: settings.wornStar })
    if (error || !data?.[0]) throw error ?? Error('Not saved')
    return record(data[0])!
  },
  async unpublish(id) { const { error } = await client.from('profile_showcases').update({ published: false, updated_at: new Date().toISOString() }).eq('account_id', id); if (error) throw error },
  async liveInventory(id) {
    const [stars, items] = await Promise.all([client.rpc('read_profile_star_count', { p_account_id: id, p_livemode: true }), client.rpc('read_live_cosmetic_entitlements', { p_account_id: id })])
    if (stars.error || items.error || !Number.isSafeInteger(stars.data) || stars.data < 0) throw Error('Ownership unavailable')
    return { starCount: stars.data, productIds: (items.data ?? []).map((item: { productId: string }) => item.productId) }
  },
}))
