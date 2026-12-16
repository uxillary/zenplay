import { getBrowserSupabaseClient } from '../lib/supabaseAccountService'
import { showcaseConsentVersion, type PublicShowcase, type ShowcaseSettings } from './collection'
export const publicShowcasesEnabled = import.meta.env.VITE_PUBLIC_SHOWCASES_ENABLED === 'true'
export type OwnShowcase = ShowcaseSettings & { slug: string; published: boolean }
const invoke = async (body: object) => {
  if (!publicShowcasesEnabled || !navigator.onLine) throw Error('Public sharing is unavailable. No visibility change has been confirmed.')
  const client = getBrowserSupabaseClient()
  if (!client) throw Error('Online showcase services are unavailable.')
  const { data, error } = await client.functions.invoke('profile-showcase', { body })
  if (error) throw Error('Your showcase could not be checked or changed. Please try again online.')
  return data
}
export const readPublicShowcase = async (slug: string): Promise<PublicShowcase> => (await invoke({ action: 'read', slug })).showcase
export const readOwnShowcase = async (): Promise<OwnShowcase | null> => (await invoke({ action: 'own' })).profile
export const publishShowcase = async (settings: ShowcaseSettings): Promise<OwnShowcase> => (await invoke({ action: 'publish', settings, consentVersion: showcaseConsentVersion })).profile
export const unpublishShowcase = async () => { await invoke({ action: 'unpublish' }) }
