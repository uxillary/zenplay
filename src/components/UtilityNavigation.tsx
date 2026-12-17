import { LocaleLink } from '../i18n/LocaleLink'
import { useLocale } from '../i18n/localeContext'
import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react'
import { shouldHandleLinkClick, type AppNavigation, type AppScreen } from '../app/navigation'
import { RoomIcon } from './RoomIcon'
import { BrandLogo } from './BrandLogo'

const primary = [
  { screen: 'home', href: '/', label: 'Games', icon: 'cards' },
  { screen: 'daily', href: '/daily/', label: 'Daily Table', icon: 'calendar' },
  { screen: 'discover', href: '/discover/', label: 'Discover', icon: 'book' },
] as const

const groups = [
  { label: 'Your space', kind: 'personal', links: [
    { screen: 'journeys', href: '/journeys/', label: 'Weekly journeys', icon: 'leaf' },
    { screen: 'profile', href: '/profile/', label: 'Profile', icon: 'profile' },
    { screen: 'collections', href: '/collections/', label: 'Collections', icon: 'cards' },
    { screen: 'achievements', href: '/achievements/', label: 'Achievements', icon: 'star' },
    { screen: 'journal', href: '/journal/', label: 'Journal', icon: 'book' },
  ] },
  { label: 'Comfort & help', kind: 'comfort', links: [
    { screen: 'settings', href: '/settings/', label: 'Settings', icon: 'settings' },
    { screen: 'install', href: '/install/', label: 'Install & offline', icon: 'download' },
  ] },
  { label: 'Policies & support', kind: 'policies', links: [
    { screen: 'privacy', href: '/privacy/', label: 'Privacy notice', icon: 'shield' },
    { screen: 'star-policy', href: '/profile-stars/terms/', label: 'Payment policy', icon: 'info' },
    { screen: 'support', href: '/support/', label: 'Support ZenPlay', icon: 'leaf' },
  ] },
] as const

type NavigationProps = { current: AppNavigation; onNavigate?: (navigation: AppNavigation) => void }
const handleNavigation = (screen: AppScreen, onNavigate?: NavigationProps['onNavigate']) => (event: MouseEvent<HTMLAnchorElement>) => {
  if (onNavigate && shouldHandleLinkClick(event)) { event.preventDefault(); onNavigate({ screen, gameId: null }) }
}

// Shared by the site menu and game Help, so destinations and labels cannot drift.
export const SiteMenuLinks = ({ current, onNavigate, includePlay = false }: NavigationProps & { includePlay?: boolean }) => { const { t } = useLocale(); return <nav className="zp-site-menu-links" aria-label={t("Explore ZenPlay")}>
  {(includePlay ? [{ label: 'Play', kind: 'play', links: primary }, ...groups] : groups).map(group => <section key={t(group.label)} className={`zp-menu-group zp-menu-group--${group.kind}`}>
    <h2>{group.label}</h2>
    <div className="zp-menu-tiles">{group.links.map(link => <LocaleLink key={link.screen} href={link.href} aria-current={current.screen === link.screen ? 'page' : undefined} onClick={handleNavigation(link.screen, onNavigate)}><RoomIcon name={link.icon} /><span>{t(link.label)}</span>{current.screen === link.screen ? <RoomIcon name="check" /> : null}</LocaleLink>)}</div>
  </section>)}
</nav>
}

export const UtilityNavigation = ({ current, onNavigate, profileEntry }: NavigationProps & { profileEntry?: ReactNode }) => {
  const { t } = useLocale()
  const menu = useRef<HTMLDetailsElement>(null)
  const close = (focus = false) => {
    if (!menu.current?.open) return
    menu.current.open = false
    if (focus) menu.current.querySelector('summary')?.focus()
  }
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !menu.current?.contains(event.target)) close() }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [])
  const activePrimary = ['guide', 'article'].includes(current.screen) ? 'discover' : current.screen
  return <header className="zp-site-header">
    <LocaleLink className="zp-site-brand" href="/" aria-label={t("ZenPlay home")} onClick={handleNavigation('home', onNavigate)}><BrandLogo /></LocaleLink>
    <nav className="zp-site-primary" aria-label={t("Main navigation")}>{primary.map(link => <LocaleLink key={link.screen} href={link.href} aria-label={link.screen === 'home' && current.screen !== 'home' ? t('Back to Games') : undefined} aria-current={activePrimary === link.screen ? activePrimary === current.screen ? 'page' : 'location' : undefined} onClick={handleNavigation(link.screen, onNavigate)}><RoomIcon name={link.icon} /><span>{t(link.label)}</span></LocaleLink>)}</nav>
    <details className="zp-site-menu" ref={menu} onKeyDown={event => { if (event.key === 'Escape' && menu.current?.open) { event.preventDefault(); event.stopPropagation(); close(true) } }}>
      <summary><RoomIcon name="menu" /><span>{t("Menu")}</span></summary>
      <div className="zp-site-menu-panel" onClick={event => { const anchor = (event.target as Element).closest('a'); if (anchor && shouldHandleLinkClick(event)) close() }}>
        <div className="zp-site-menu-title"><span>{t("Find your way")}</span><button type="button" onClick={() => close(true)} aria-label={t("Close menu")}><RoomIcon name="close" /></button></div>
        <SiteMenuLinks current={current} onNavigate={onNavigate} includePlay />
      </div>
    </details>
    {profileEntry ? <div className="zp-site-profile">{profileEntry}</div> : null}
  </header>
}
