// This is an owner-selected adult-payer policy, not a gambling age requirement.
export const paymentEligibilityVersion = 'uk-adult-support-v1'
export type PaymentEligibility = {
  policyVersion: typeof paymentEligibilityVersion
  adultPayer: boolean
  residenceCountry: string
  paymentAuthorised: boolean
}
export const isEligibleSupportPayer = (value: unknown): value is PaymentEligibility => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const input = value as Record<string, unknown>
  return Object.keys(input).length === 4 && input.policyVersion === paymentEligibilityVersion
    && input.adultPayer === true && input.residenceCountry === 'GB' && input.paymentAuthorised === true
}
