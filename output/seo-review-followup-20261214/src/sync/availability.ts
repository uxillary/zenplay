// Public activation is explicit; development preview flags cannot enable it.
export const cloudSyncEnabledForRuntime = (development: boolean, accountPreview: unknown, releaseEnabled?: unknown): boolean =>
  releaseEnabled === 'true' || (development && (accountPreview === true || accountPreview === 'true'))
