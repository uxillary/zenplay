import type { ComponentProps } from 'react'
import { useLocale } from './localeContext'
import { isPilotPath } from './previewRoutes'
import { shouldHandleLinkClick } from '../app/navigation'
import { waitForAllGameWrites } from '../persistence/pendingWrites'

// Keep unavailable destinations real and explicitly mark the English boundary.
export const LocaleLink = ({ href, children, onClick, ...props }: ComponentProps<'a'>) => {
  const { language, t, path } = useLocale()
  const internal = href?.startsWith('/') && !href.startsWith('//')
  const base = href?.split(/[?#]/)[0] ?? ''
  const fallback = language !== 'en' && internal && !isPilotPath(base)
  const destination = internal && isPilotPath(base) ? `${path(base)}${href!.slice(base.length)}` : href
  return <a {...props} href={destination} onClick={language === 'en' ? onClick : event => {
    onClick?.(event)
    if (!internal || !destination || !shouldHandleLinkClick(event)) return
    event.preventDefault()
    void waitForAllGameWrites().then(() => window.location.assign(destination))
  }} hrefLang={fallback ? 'en' : props.hrefLang}
    title={fallback ? t('This page is available in English.') : props.title}>{children}{fallback ? <small className="ml01-english"> · {t('English')}</small> : null}</a>
}
