import { useEffect, useState, useSyncExternalStore } from 'react'
import { LANGUAGE_KEY, publishedLanguages, languages, resolveLanguage, type LanguagePreference } from './languages'

const subscribe = (notify: () => void) => {
  window.addEventListener('storage', notify)
  window.addEventListener('languagechange', notify)
  window.addEventListener('zenplay-language', notify)
  return () => { window.removeEventListener('storage', notify); window.removeEventListener('languagechange', notify); window.removeEventListener('zenplay-language', notify) }
}
const readPreference = (): LanguagePreference => {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY)
    return languages.some(language => language.tag === saved) ? saved as LanguagePreference : 'auto'
  } catch { return 'auto' }
}
export const LanguageSelector = () => {
  const storedPreference = useSyncExternalStore(subscribe, readPreference, () => 'auto' as const)
  const browserLanguage = useSyncExternalStore(subscribe, () => navigator.language, () => 'en')
  const [visitPreference, setVisitPreference] = useState<LanguagePreference | null>(null)
  const preference = visitPreference ?? storedPreference
  const fallback = preference === 'auto' && !browserLanguage.toLowerCase().startsWith('en') || preference !== 'auto' && !publishedLanguages.includes(preference)
  const [temporary, setTemporary] = useState(false)
  useEffect(() => {
    document.documentElement.lang = resolveLanguage(preference, [browserLanguage])
  }, [preference, browserLanguage])
  return <div className="zp-language"><label htmlFor="library-language">Language</label>
    <select id="library-language" value={preference} aria-describedby="language-note" onChange={event => {
      const value = event.target.value as LanguagePreference
      setVisitPreference(value)
      document.documentElement.lang = resolveLanguage(value, navigator.languages)
      try { localStorage.setItem(LANGUAGE_KEY, value); setVisitPreference(null); window.dispatchEvent(new Event('zenplay-language')); setTemporary(false) } catch { setTemporary(true) }
    }}><option value="auto">Browser language</option>{languages.map(language => <option key={language.tag} value={language.tag} disabled={!language.reviewed}>{language.name}{language.reviewed ? '' : ' · coming later'}</option>)}</select>
    <small id="language-note">{temporary ? 'Language choice lasts for this visit only. ' : ''}{fallback ? 'English is shown while translations await review.' : 'English edition. More languages after review.'}</small>
  </div>
}
