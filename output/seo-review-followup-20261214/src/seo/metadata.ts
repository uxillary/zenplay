import type { AppNavigation } from '../app/navigation'
import { identityLinks, identityMeta } from '../app/applicationIdentity'
import { identityForNavigation } from '../app/routeIdentity'
import { appPathForNavigation } from '../app/navigation'
import { languageAlternates } from '../i18n/languages'
import { canonicalOrigin } from './publicContent'
import { metadataForNavigation, metadataTags, serializeStructuredData, structuredDataForNavigation } from './publicContent'

export const updatePageMetadata = (navigation: AppNavigation) => {
  const page = metadataForNavigation(navigation)
  document.title = page.title
  document.documentElement.lang = 'en'
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(link => link.remove())
  if (!page.noindex) for (const alternate of languageAlternates(appPathForNavigation(navigation))) {
    const link = document.createElement('link')
    link.rel = 'alternate'; link.hreflang = alternate.language; link.href = `${canonicalOrigin}${alternate.path}`
    document.head.append(link)
  }
  const identity = identityForNavigation(navigation)
  document.querySelectorAll('link[rel="manifest"], link[rel="icon"], link[rel="apple-touch-icon"]').forEach(link => link.remove())
  for (const attributes of identityLinks(identity)) {
    const link = document.createElement('link')
    for (const [key, value] of Object.entries(attributes)) link.setAttribute(key, value)
    document.head.append(link)
  }
  for (const { name, content } of identityMeta(identity)) {
    let meta = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)
    if (!meta) { meta = document.createElement('meta'); meta.name = name; document.head.append(meta) }
    meta.content = content
  }
  for (const { attribute, key, content } of metadataTags(page, page.noindex || document.documentElement.dataset.indexing === 'noindex')) {
    let element = document.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(attribute, key)
      document.head.append(element)
    }
    element.content = content
  }
  const previousUrl = document.querySelector('meta[property="og:url"]')
  if (!page.canonical) previousUrl?.remove()
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!page.canonical) canonical?.remove()
  else {
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.append(canonical) }
    canonical.href = page.canonical
  }
  const data = structuredDataForNavigation(navigation)
  let script = document.getElementById('zenplay-structured-data')
  if (!data) script?.remove()
  else {
    if (!script) { script = document.createElement('script'); script.id = 'zenplay-structured-data'; script.setAttribute('type', 'application/ld+json'); document.head.append(script) }
    script.textContent = serializeStructuredData(data)
  }
}
