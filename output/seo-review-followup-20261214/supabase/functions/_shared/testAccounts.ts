// Hosted verification uses the owner's existing database. Only dedicated test users
// can access these test-only endpoints; ordinary players are never enrolled.
export const isPaymentTestAccount = (accountId: string | undefined, mode: string | undefined, allowlist: string | undefined): boolean =>
  mode === 'test' && Boolean(accountId) && Boolean(allowlist?.split(',').map(id => id.trim()).filter(Boolean).includes(accountId!))
