import type { Language } from './languages.ts'

// Draft routes exist only in the explicitly selected local preview build.
// This does not change publishedLanguages or advertise draft hreflang links.
export const localePreviewEnabled = import.meta.env?.MODE === 'ml01'
  || (typeof process !== 'undefined' && process.env.ZENPLAY_LOCALE_PREVIEW === '1')
export const pilotPaths = ['/', '/games/sudoku/', '/guides/sudoku/'] as const
export const previewLanguages = ['es', 'fr', 'de'] as const
export const pilotReadiness = { state: 'translated', reviewed: false, released: false, sourceRevision: 'ml01-20261217-v1' } as const

export const isPilotPath = (path: string) => (pilotPaths as readonly string[]).includes(path)
export const previewPath = (path: string, language: Language): string =>
  language === 'en' || !isPilotPath(path) ? path : `/${language}${path}`

export const splitPreviewPath = (path: string): { language: Language; path: string } | null => {
  const match = /^\/(es|fr|de)(\/.*)$/.exec(path)
  return match && isPilotPath(match[2]) ? { language: match[1] as Language, path: match[2] } : null
}

export const suggestedPreviewLanguage = (preference: unknown, browserLanguages: readonly string[]): Language => {
  const choices = preference === 'auto' || preference === null ? browserLanguages : [preference]
  for (const choice of choices) {
    if (typeof choice !== 'string') continue
    const tag = choice.toLowerCase().split('-')[0]
    if (['en', ...previewLanguages].includes(tag)) return tag as Language
  }
  return 'en'
}
