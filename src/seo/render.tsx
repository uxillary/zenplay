import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { notFoundNavigation, parseAppPath } from '../app/navigation'
import { PublicShell } from './PublicShell'
import { identityLinks, identityMeta } from '../app/applicationIdentity'
import { identityForNavigation } from '../app/routeIdentity'
import { languageAlternates } from '../i18n/languages'
import { canonicalOrigin } from './publicContent'
import { metadataForNavigation, metadataTags, serializeStructuredData, structuredDataForNavigation } from './publicContent'
import { LocaleContext } from '../i18n/localeContext'
import { LocalePreviewBar } from '../i18n/LocalePreviewBar'
import { pilotMetadata, pilotStructuredData } from '../i18n/pilotContent'

export const renderDocument = (template: string, path: string, options: { noindex?: boolean } = {}): string => {
  if (!template.includes('<!--seo-head-->') || !template.includes('<div id="root"></div>')) {
    throw new Error('The SEO renderer requires the unrendered Vite HTML template.')
  }
  const navigation = parseAppPath(path) ?? notFoundNavigation
  const page = navigation.language ? pilotMetadata(navigation) : metadataForNavigation(navigation)
  const data = navigation.language ? pilotStructuredData(navigation) : structuredDataForNavigation(navigation)
  const identity = identityForNavigation(navigation)
  const head = renderToStaticMarkup(<>
    {identityLinks(identity).map((attributes, index) => <link key={`identity-link-${index}`} {...attributes} />)}
    {identityMeta(identity).map(attributes => <meta key={attributes.name} {...attributes} />)}
    {page.canonical ? <link rel="canonical" href={page.canonical} /> : null}
    {!page.noindex ? languageAlternates(path).map(alternate => <link key={alternate.language} rel="alternate" hrefLang={alternate.language} href={`${canonicalOrigin}${alternate.path}`} />) : null}
    {metadataTags(page, page.noindex || options.noindex).filter(tag => tag.key !== 'description').map(({ attribute, key, content }) => <meta key={key} {...{ [attribute]: key }} content={content} />)}
    {data ? <script id="zenplay-structured-data" type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(data) }} /> : null}
  </>)
  return template
    .replace(/<link\b[^>]*rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/g, '')
    .replace(/<meta\b[^>]*name="(?:theme-color|application-name|apple-mobile-web-app-title)"[^>]*>/g, '')
    .replace('<html lang="en">', `<html lang="${navigation.language ?? 'en'}" data-indexing="${options.noindex || navigation.language ? 'noindex' : 'public'}">`)
    .replace(/<title>[^<]*<\/title>/, renderToStaticMarkup(<title>{page.title}</title>))
    .replace(/<meta name="description"[^>]*\/>/, renderToStaticMarkup(<meta name="description" content={page.description} />))
    .replace('<!--seo-head-->', head)
    .replace('<div id="root"></div>', `<div id="root" data-page="${path}">${renderToString(<LocaleContext.Provider value={navigation.language ?? 'en'}><LocalePreviewBar navigation={navigation} /><PublicShell navigation={navigation} /></LocaleContext.Provider>)}</div>`)
}
