// Platform-neutral wire contract. No browser, Supabase or commercial entitlements.
export type Values = Record<string, unknown>
export type SyncDocument = { version: 1; values: Values; archive: Record<string, { key: string; value: unknown }> }
export type RemoteSnapshot = { revision: number; document: SyncDocument }
export interface SyncTransport {
  read(owner: string): Promise<RemoteSnapshot>
  compareAndSet(owner: string, revision: number, document: SyncDocument): Promise<boolean>
}
export const emptyDocument = (): SyncDocument => ({ version: 1, values: {}, archive: {} })
export const equal = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b)
export const canonical = (value: unknown): string => JSON.stringify(value, (_key, item) =>
  item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b))) : item)
export type Conflict = { key: string; local: unknown; remote: unknown }
export type Choices = Record<string, 'local' | 'remote'>
