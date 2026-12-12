export const liveProfileTermsVersion = 'meadow-live-gbp2-20261212-v1'
export const liveOrigin = 'https://playadfree.games'
export type LiveControl = { checkout_enabled: boolean; policies_ready: boolean; contract_delivery_ready: boolean }
export const liveCheckoutAllowed = (environmentSwitch: string | undefined, control: LiveControl | null): boolean =>
  environmentSwitch === 'true' && control?.checkout_enabled === true && control.policies_ready === true && control.contract_delivery_ready === true
export const isLiveStripeKey = (key: string | undefined): key is string => typeof key === 'string' && /^(rk|sk)_live_[A-Za-z0-9_]+$/.test(key)
