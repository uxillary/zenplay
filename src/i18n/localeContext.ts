import { createContext, useContext } from 'react'
import type { Language } from './languages'
import { translate } from './pilotMessages'
import { previewPath } from './previewRoutes'

export const LocaleContext = createContext<Language>('en')
export const useLocale = () => {
  const language = useContext(LocaleContext)
  return { language, t: (source: string, values?: Record<string, string | number>) => translate(language, source, values),
    path: (path: string) => previewPath(path, language) }
}
