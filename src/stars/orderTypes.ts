export type StarOrder = {
  id: string; amount_minor: number; currency: string; status: string; created_at: string
  terms_version: string; terms_text: string; terms_sha256: string
  confirmation_text?: string | null; confirmation_sha256?: string | null
  confirmation_issued_at?: string | null; confirmation_kind?: 'at_payment' | 'historical_copy' | null
}
