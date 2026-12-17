import { gameCatalogue } from './gameCatalogue.ts'
import { articlePath, guidePath, supportingArticles } from '../editorial/catalogue.ts'
import { localePreviewEnabled, pilotPaths, previewLanguages } from '../i18n/previewRoutes.ts'
import type { Language } from '../i18n/languages.ts'

export type AppScreen = 'home' | 'game' | 'discover' | 'guide' | 'article' | 'daily' | 'journeys' | 'achievements' | 'journal' | 'collections' | 'settings' | 'profile' | 'support' | 'install' | 'privacy' | 'star-policy' | 'not-found'

export type AppNavigation = {
  language?: Language
  screen: AppScreen
  gameId: string | null
  dailyDate?: string
  dailyGame?: string
  dailyVersion?: string
  showcaseId?: string
  journeyWeek?: string
  journeyStep?: string
  journeyTrail?: string
}

const NAVIGATION_KEY = 'zenplayNavigation'
const NAVIGATION_VERSION_KEY = 'zenplayNavigationVersion'
export const homeNavigation: AppNavigation = { screen: 'home', gameId: null }
export const solitaireNavigation: AppNavigation = { screen: 'game', gameId: 'solitaire' }
export const notFoundNavigation: AppNavigation = { screen: 'not-found', gameId: null }

export const utilityRoutes = [
  { screen: 'journeys', path: '/journeys/', heading: 'Weekly puzzle journeys', description: 'Four puzzles, one illustrated journey. Play in any order, collect a keepsake and return to past journeys without deadlines.' },
  { screen: 'collections', path: '/collections/', heading: 'Your Personal Collections', description: 'Collect and equip earned game accessories, kept privately on this device. Existing free appearances remain available.' },
  { screen: 'achievements', path: '/achievements/', heading: 'The Achievement Cabinet', description: 'A personal collection of recorded accomplishments. Discover emblems and enjoy them at your own pace.' },
  { screen: 'journal', path: '/journal/', heading: 'Your Playing Journal', description: 'Your recorded games, personal bests, Daily Tables and achievements, kept privately on this device.' },
  { screen: 'daily', path: '/daily/', heading: 'The Daily Table', description: 'Three puzzles to enjoy at your own pace. Replay previous tables, with no missed-day penalties.' },
  { screen: 'settings', path: '/settings/', heading: 'Settings', description: 'Choose text size, contrast, motion and game preferences on this device.' },
  { screen: 'profile', path: '/profile/', heading: 'Profile', description: 'Manage your private local profile and optional online account. An account is never required to play.' },
  { screen: 'support', path: '/support/', heading: 'Support ZenPlay', description: 'Optional one-time support preview. Every game and accessibility option stays free. Live payments remain unavailable.' },
  { screen: 'install', path: '/install/', heading: 'Install ZenPlay', description: 'Find installation guidance for ZenPlay and play offline after its offline copy is ready.' },
  { screen: 'privacy', path: '/privacy/', heading: 'Privacy notice', description: 'How ZenPlay handles local game data, optional accounts and support enquiries, and how to exercise your privacy rights.' },
  { screen: 'star-policy', path: '/profile-stars/terms/', heading: 'Profile-star payment policy', description: 'The £2 profile-star purchase terms, refunds, support, payment privacy and full confirmation. Purchase availability is shown in Profile.' },
] as const

export const pageRoutes: readonly { path: string; navigation: AppNavigation }[] = [
  { path: '/', navigation: homeNavigation },
  ...gameCatalogue.map((game) => ({ path: game.target, navigation: { screen: 'game' as const, gameId: game.id } })),
  { path: '/discover/', navigation: { screen: 'discover', gameId: null } },
  ...gameCatalogue.map(game => ({ path: guidePath(game.id), navigation: { screen: 'guide' as const, gameId: game.id } })),
  ...supportingArticles.map(article => ({ path: articlePath(article.id), navigation: { screen: 'article' as const, gameId: article.id } })),
  ...utilityRoutes.map(({ path, screen }) => ({ path, navigation: { screen, gameId: null } })),
  ...(localePreviewEnabled ? previewLanguages.flatMap(language => pilotPaths.map(path => ({
    path: `/${language}${path}`,
    navigation: { screen: path === '/' ? 'home' as const : path.startsWith('/guides/') ? 'guide' as const : 'game' as const,
      gameId: path === '/' ? null : 'sudoku', language },
  }))) : []),
]

export const canonicalPathForRequest = (pathname: string): string | null => pageRoutes.find(({ path }) =>
  pathname === path || pathname === `${path}index.html` || path !== '/' && pathname === path.slice(0, -1))?.path ?? null

export const parseAppPath = (pathname: string): AppNavigation | null => {
  const canonical = canonicalPathForRequest(pathname)
  return pageRoutes.find(({ path }) => path === canonical)?.navigation ?? null
}

export const appPathForNavigation = (navigation: AppNavigation): string => {
  if (navigation.screen === 'journeys') {
    const query = new URLSearchParams()
    if (navigation.journeyWeek !== undefined) query.set('week', navigation.journeyWeek)
    if (navigation.journeyStep !== undefined) query.set('step', navigation.journeyStep)
    if (navigation.journeyTrail !== undefined) query.set('trail', navigation.journeyTrail)
    return `/journeys/${query.size ? `?${query}` : ''}`
  }
  if (navigation.screen === 'profile' && navigation.showcaseId !== undefined) return `/profile/?${new URLSearchParams({ showcase: navigation.showcaseId })}`
  if (navigation.screen === 'daily') {
    const query = new URLSearchParams()
    if (navigation.dailyDate !== undefined) query.set('date', navigation.dailyDate)
    if (navigation.dailyGame !== undefined) query.set('game', navigation.dailyGame)
    if (navigation.dailyVersion !== undefined) query.set('v', navigation.dailyVersion)
    return `/daily/${query.size ? `?${query}` : ''}`
  }
  const route = pageRoutes.find((entry) => entry.navigation.screen === navigation.screen && entry.navigation.gameId === navigation.gameId && entry.navigation.language === navigation.language)
  if (!route) throw new Error('Unknown ZenPlay navigation')
  return route.path
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const readAppNavigation = (
  historyState: unknown,
  knownGameIds: ReadonlySet<string>,
): AppNavigation | null => {
  if (!isRecord(historyState) || !isRecord(historyState[NAVIGATION_KEY])) return null
  const navigation = historyState[NAVIGATION_KEY]
  if (navigation.screen === 'home'
    || navigation.screen === 'settings'
    || navigation.screen === 'profile'
    || navigation.screen === 'support'
    || navigation.screen === 'install'
    || navigation.screen === 'privacy'
    || navigation.screen === 'star-policy'
    || navigation.screen === 'daily'
    || navigation.screen === 'journeys'
    || navigation.screen === 'achievements'
    || navigation.screen === 'journal'
    || navigation.screen === 'collections') {
    return { screen: navigation.screen, gameId: null }
  }
  if (navigation.screen === 'game' && typeof navigation.gameId === 'string' && knownGameIds.has(navigation.gameId)) {
    return { screen: 'game', gameId: navigation.gameId }
  }
  return null
}

export const createAppHistoryState = (historyState: unknown, navigation: AppNavigation): Record<string, unknown> => ({
  ...(isRecord(historyState) ? historyState : {}),
  [NAVIGATION_KEY]: navigation,
  [NAVIGATION_VERSION_KEY]: 2,
})

export const resolveAppNavigation = (pathname: string, historyState: unknown, knownGameIds: ReadonlySet<string>, search = ''): AppNavigation => {
  const route = parseAppPath(pathname)
  if (!route) return notFoundNavigation
  if (route.screen === 'journeys') {
    const query = new URLSearchParams(search)
    return { ...route, ...(query.has('week') ? { journeyWeek: query.get('week')! } : {}), ...(query.has('step') ? { journeyStep: query.get('step')! } : {}), ...(query.has('trail') ? { journeyTrail: query.get('trail')! } : {}) }
  }
  if (route.screen === 'profile') {
    const query = new URLSearchParams(search)
    return query.has('showcase') ? { ...route, showcaseId: query.get('showcase')!.slice(0, 80) } : route
  }
  if (route.screen === 'daily') {
    const query = new URLSearchParams(search)
    return { ...route, ...(query.has('date') ? { dailyDate: query.get('date')! } : {}), ...(query.has('game') ? { dailyGame: query.get('game')! } : {}), ...(query.has('v') ? { dailyVersion: query.get('v')! } : {}) }
  }
  if (route.screen !== 'home') return route
  const saved = readAppNavigation(historyState, knownGameIds)
  if (!saved || !isRecord(historyState)) return homeNavigation
  const legacy = !(NAVIGATION_VERSION_KEY in historyState)
  // M20B.1 kept non-Solitaire screens in version-1 root entries. Upgrade those
  // too, while retaining its protection against stale Solitaire/Home entries.
  const partialCatalogue = historyState[NAVIGATION_VERSION_KEY] === 1
    && !(saved.screen === 'game' && saved.gameId === 'solitaire')
  return legacy || partialCatalogue ? saved : homeNavigation
}

export const shouldHandleLinkClick = (event: {
  defaultPrevented: boolean
  button: number
  metaKey: boolean
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
}): boolean => !event.defaultPrevented && event.button === 0
  && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
