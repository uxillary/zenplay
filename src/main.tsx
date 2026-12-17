import './styles/audio.css'
import './styles/editorial.css'
import './privacy/privacy.css'
import './styles/accounts.css'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './styles/tailwind.css'
import './styles/brand.css'
import './styles/games-room.css'
import './styles/progression.css'
import './styles/daily.css'
import './styles/collection.css'
import './styles/gameplay.css'
import './styles/puzzles.css'
import './styles/solitaire.css'
import './styles/mahjong.css'
import './styles/remaining-games.css'
import './styles/rewards.css'
import './styles/visual-first.css'
import './styles/home-refresh.css'
import './styles/home-refinement.css'
import './styles/settings-refresh.css'
import './styles/navigation.css'
import './games/freecell/freecell.css'
import './journeys/journeys.css'
import { Bootstrap } from './seo/Bootstrap'
import { notFoundNavigation, parseAppPath } from './app/navigation'
import { LocaleContext } from './i18n/localeContext'
import { LocalePreviewBar } from './i18n/LocalePreviewBar'

const root = document.getElementById('root')!
// Local development must retain noindex through client-side navigation too.
if (import.meta.env.DEV) document.documentElement.dataset.indexing = 'noindex'
const navigation = parseAppPath(root.dataset.page ?? window.location.pathname) ?? notFoundNavigation
const application = (
  <StrictMode>
    <LocaleContext.Provider value={navigation.language ?? 'en'}>
    <LocalePreviewBar navigation={navigation} />
    <Bootstrap navigation={navigation} />
    </LocaleContext.Provider>
  </StrictMode>
)

if ((import.meta.env.DEV || import.meta.env.MODE === 'garden-review') && window.location.pathname === '/dev/english-garden-purchase/') {
  document.title = 'English Garden · local purchase test'
  const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'))
  robots.setAttribute('name', 'robots'); robots.setAttribute('content', 'noindex,nofollow')
  void import('./collections/DevelopmentGardenPurchase').then(({ DevelopmentGardenPurchase }) => createRoot(root).render(<StrictMode><DevelopmentGardenPurchase /></StrictMode>))
  if (import.meta.env.MODE === 'garden-review') void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }))
} else if (import.meta.env.DEV && window.location.pathname === '/dev/english-garden/') {
  document.title = 'English Garden · collection preview'
  const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'))
  robots.setAttribute('name', 'robots'); robots.setAttribute('content', 'noindex,nofollow')
  void import('./collections/DevelopmentGarden').then(({ DevelopmentGarden }) => createRoot(root).render(<StrictMode><DevelopmentGarden /></StrictMode>))
} else if (import.meta.env.DEV && window.location.pathname === '/dev/audio/') {
  document.title = 'Sound audition · development only'
  void import('./audio/DevelopmentAudio').then(({ DevelopmentAudio }) => createRoot(root).render(<StrictMode><DevelopmentAudio /></StrictMode>))
} else if (import.meta.env.DEV && window.location.pathname === '/dev/rewards/') {
  document.title = 'Collections inspection · development only'
  const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'))
  robots.setAttribute('name', 'robots'); robots.setAttribute('content', 'noindex,nofollow')
  void import('./rewards/DevelopmentRewards').then(({ DevelopmentRewards }) => createRoot(root).render(<StrictMode><DevelopmentRewards /></StrictMode>))
} else if (import.meta.env.DEV && window.location.pathname === '/dev/solitaire-artwork/') {
  document.title = 'Solitaire artwork studio · development only'
  const robots = document.querySelector('meta[name="robots"]') ?? document.head.appendChild(document.createElement('meta'))
  robots.setAttribute('name', 'robots')
  robots.setAttribute('content', 'noindex,nofollow')
  void import('./games/solitaire/ui/ArtworkPreview').then(({ ArtworkPreview }) => createRoot(root).render(<StrictMode><ArtworkPreview /></StrictMode>))
} else if (root.dataset.page) hydrateRoot(root, application)
else createRoot(root).render(application)
