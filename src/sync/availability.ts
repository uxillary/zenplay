// Cloud saves are deferred from the first public release. Only the explicit
// development account harness exercises the prepared continuity integration.
export const cloudSyncEnabledForRuntime = (development: boolean, accountPreview: unknown): boolean =>
  development && (accountPreview === true || accountPreview === 'true')
