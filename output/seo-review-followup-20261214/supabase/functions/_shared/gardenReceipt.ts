// Signed offline appearance permission. Never a payment/ledger ownership grant.
export const gardenReceiptLifetime = 30 * 24 * 60 * 60 * 1000
export const gardenReceiptProduct = 'collection-english-garden'
export type GardenReceipt = { version: 1; issuer: 'zenplay-garden'; accountId: string; productId: typeof gardenReceiptProduct; mode: 'test'; owned: boolean; paymentId: string | null; issuedAt: number; expiresAt: number }
export type GardenPublicKeys = Record<string, JsonWebKey>
const encoder = new TextEncoder()
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
const decode = (value: string) => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw Error('Invalid receipt encoding')
  return Uint8Array.from(atob(value.replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0))
}
const valid = (value: unknown): value is GardenReceipt => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const p = value as GardenReceipt
  return Object.keys(p).sort().join(',') === 'accountId,expiresAt,issuedAt,issuer,mode,owned,paymentId,productId,version'
    && p.version === 1 && p.issuer === 'zenplay-garden' && p.mode === 'test' && p.productId === gardenReceiptProduct
    && typeof p.accountId === 'string' && p.accountId.length > 0 && p.accountId.length <= 128
    && typeof p.owned === 'boolean' && (p.owned ? typeof p.paymentId === 'string' && p.paymentId.length > 0 && p.paymentId.length <= 128 : p.paymentId === null)
    && Number.isSafeInteger(p.issuedAt) && p.issuedAt > 0 && Number.isSafeInteger(p.expiresAt)
    && p.expiresAt - p.issuedAt === gardenReceiptLifetime
}
export const signGardenReceipt = async (payload: GardenReceipt, keyId: string, privateJwk: JsonWebKey): Promise<string> => {
  if (!valid(payload) || !/^[a-z0-9-]{1,48}$/.test(keyId) || privateJwk.kty !== 'EC' || privateJwk.crv !== 'P-256' || !privateJwk.d) throw Error('Receipt signing unavailable')
  const body = `${keyId}.${encode(encoder.encode(JSON.stringify(payload)))}`
  const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, encoder.encode(body))
  return `${body}.${encode(new Uint8Array(signature))}`
}
export const verifyGardenReceipt = async (token: unknown, accountId: string, keys: GardenPublicKeys, now: number): Promise<GardenReceipt | null> => {
  try {
    if (typeof token !== 'string' || token.length > 4096 || !Number.isFinite(now)) return null
    const parts = token.split('.'); if (parts.length !== 3) return null
    const [kid, body, signature] = parts
    if (!Object.hasOwn(keys, kid)) return null
    const jwk = keys[kid]
    if (jwk.d || jwk.kty !== 'EC' || jwk.crv !== 'P-256') return null
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, decode(signature), encoder.encode(`${kid}.${body}`))) return null
    const payload: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(decode(body)))
    if (!valid(payload) || payload.accountId !== accountId || now < payload.issuedAt - 5 * 60 * 1000 || now >= payload.expiresAt) return null
    return payload
  } catch { return null }
}
export const gardenReceiptPayload = (accountId: string, entitlements: readonly { productId: string; paymentId: string }[], now: number): GardenReceipt => {
  const entitlement = entitlements.find(item => item.productId === gardenReceiptProduct)
  return { version: 1, issuer: 'zenplay-garden', accountId, productId: gardenReceiptProduct, mode: 'test', owned: !!entitlement, paymentId: entitlement?.paymentId ?? null, issuedAt: now, expiresAt: now + gardenReceiptLifetime }
}
