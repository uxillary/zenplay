// Test activation is an explicit server setting, separate from live checkout.
export const hostedGardenTestEnabled = (mode: string | undefined, enabled: string | undefined): boolean =>
  mode === 'test' && enabled === 'true'
