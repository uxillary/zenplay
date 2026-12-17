import { useId, useState, useSyncExternalStore } from 'react'
import type { AppNavigation } from '../app/navigation'
import { appPathForNavigation } from '../app/navigation'
import { waitForAllGameWrites } from '../persistence/pendingWrites'
import { LANGUAGE_KEY, languages, type Language } from './languages'
import { useLocale } from './localeContext'
import { isPilotPath, localePreviewEnabled, previewPath, splitPreviewPath, suggestedPreviewLanguage } from './previewRoutes'
import './preview.css'

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify)
  window.addEventListener('languagechange', notify)
  return () => { window.removeEventListener('storage', notify); window.removeEventListener('languagechange', notify) }
}
const readSuggestion = () => {
  let preference: string | null = null
  try { preference = localStorage.getItem(LANGUAGE_KEY) } catch { /* URL still works without storage. */ }
  return suggestedPreviewLanguage(preference, navigator.languages)
}

export const LocalePreviewBar = ({ navigation }: { navigation: AppNavigation }) => {
  const { language, t } = useLocale()
  const id = useId()
  const suggested = useSyncExternalStore(subscribe, readSuggestion, () => null)
  const [temporary, setTemporary] = useState(false)
  const [busy, setBusy] = useState(false)
  const route = navigation.screen === 'not-found' ? '' : appPathForNavigation(navigation)
  const base = splitPreviewPath(route)?.path ?? route
  if (!localePreviewEnabled || !isPilotPath(base)) return null
  const choose = async (next: Language) => {
    setBusy(true)
    try { localStorage.setItem(LANGUAGE_KEY, next) } catch { setTemporary(true) }
    // Finish pending writes before leaving a live puzzle. Never translate IDs.
    await waitForAllGameWrites()
    window.location.assign(`${previewPath(base, next)}${window.location.hash}`)
  }
  return <aside className="ml01-preview-bar" aria-label={t('Translation preview')}>
    <span>{t('Draft translations')}</span>
    <label htmlFor={id}>{t('Language')}</label>
    <select id={id} value={language} disabled={busy} onChange={event => { void choose(event.target.value as Language) }}>
      {languages.map(entry => <option key={entry.tag} value={entry.tag} lang={entry.tag}>{entry.name}</option>)}
    </select>
    {suggested && suggested !== language ? <button type="button" disabled={busy} onClick={() => { void choose(suggested) }}>
      {t('Suggested: {language}', { language: languages.find(entry => entry.tag === suggested)!.name })}</button> : null}
    {temporary ? <small role="status">{t('Language choice lasts for this visit only.')}</small> : null}
  </aside>
}
