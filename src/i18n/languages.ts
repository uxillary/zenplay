// Shared by web/native clients. Locale never participates in puzzle or save IDs.
export const languages = [
  { tag: 'en', name: 'English', reviewed: true },
  { tag: 'de', name: 'Deutsch', reviewed: false },
  { tag: 'fr', name: 'Français', reviewed: false },
  { tag: 'es', name: 'Español', reviewed: false },
] as const
export type Language = typeof languages[number]['tag']
export type LanguagePreference = Language | 'auto'
export const LANGUAGE_KEY = 'zenplay-language-v1'
export const sourceLanguage = 'en'
export const publishedLanguages: readonly Language[] = languages.filter(language => language.reviewed).map(language => language.tag)
export const resolveLanguage = (preference: unknown, browserLanguages: readonly string[] = []): Language => {
  const candidates = preference === 'auto' || preference === null ? browserLanguages : [preference]
  for (const candidate of candidates) {
    if (typeof candidate !== 'string') continue
    const tag = candidate.toLowerCase().split('-')[0] as Language
    if (publishedLanguages.includes(tag)) return tag
  }
  return sourceLanguage
}
// Use only for reviewed complete route variants. Never link to draft translations.
export const languagePath = (path: string, language: Language): string | null =>
  !publishedLanguages.includes(language) ? null : language === 'en' ? path : `/${language}${path}`
export const languageAlternates = (path: string) => [
  ...publishedLanguages.map(language => ({ language, path: languagePath(path, language)! })),
  { language: 'x-default', path },
]
export const english = {
  loadingGame: 'Loading game…', play: 'Play', guides: 'Guides', games: 'All games',
  language: 'Language', automatic: 'Browser language', back: 'Back',
} as const
export type InterfaceMessages = { [Key in keyof typeof english]: string }
export const messages = (language: Language): InterfaceMessages => {
  // Draft dictionaries are deliberately not shipped as usable translations.
  void language
  return english
}
export const formatNumber = (value: number, language: Language) => new Intl.NumberFormat(language).format(value)
export const formatDate = (date: Date, language: Language) => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone: 'UTC' }).format(date)
