import { shouldHandleLinkClick, type AppNavigation } from '../app/navigation'

const links = [
  { screen: 'collections', label: 'Collections', href: '/collections/' },
  { screen: 'achievements', label: 'Achievements', href: '/achievements/' },
  { screen: 'journal', label: 'Journal', href: '/journal/' },
] as const

export const CollectionNavigation = ({ current, onNavigate }: { current: AppNavigation['screen']; onNavigate: (navigation: AppNavigation) => void }) => <nav className="zp-section-nav" aria-label="Your records">
  {links.map(link => <a key={link.screen} href={link.href} aria-current={current === link.screen ? 'page' : undefined} onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate({ screen: link.screen, gameId: null }) } }}>{link.label}</a>)}
</nav>
