import type { ReactNode } from 'react'
import type { AppNavigation } from '../app/navigation'
import { AppFrame, HomePage } from '../seo/PublicShell'
import type { GamesRoom } from '../lib/gamesRoom'
import type { GameStatistics } from '../persistence/types'
import { GameShell } from '../components/GameShell'
import { SudokuHelp } from '../components/help/SudokuHelp'
import { SiteMenuLinks } from '../components/UtilityNavigation'
import { GameArtwork } from '../components/GameArtwork'
import { gameContent, gameTips } from '../seo/publicContent'
import { useLocale } from './localeContext'
import { pilotGuide } from './pilotContent'
import { LocaleLink } from './LocaleLink'

export const PilotShell = ({ navigation, children, room, statistics, availability, onFavourite, onClearRecent }: {
  navigation: AppNavigation; children?: ReactNode; room?: GamesRoom; statistics?: GameStatistics[]; availability?: Record<string, boolean>;
  onFavourite?: Parameters<typeof HomePage>[0]['onFavourite']; onClearRecent?: () => void
}) => {
  const { t, language } = useLocale()
  return <AppFrame navigation={navigation} workspace={navigation.screen === 'game'}>
    {navigation.screen === 'home' ? <HomePage room={room} statistics={statistics} continueAvailability={availability} onFavourite={onFavourite} onClearRecent={onClearRecent} />
      : navigation.screen === 'guide' ? <PilotGuide /> : <GameShell title="Sudoku" help={<>
        <SudokuHelp />
        <p>{t('Your unfinished Sudoku is saved on this device when storage is available. Language changes keep the same puzzle.')}</p>
        <p><LocaleLink href="/guides/sudoku/">{t('Sudoku guide & strategy →')}</LocaleLink></p>
        <p><LocaleLink href="/install/">{t('Install & offline play')}</LocaleLink></p>
        <SiteMenuLinks current={navigation} includePlay />
      </>}>
        <section className="zen-game-stage" aria-label={t('Sudoku grid')} lang={language}>
          {children ?? <p className="my-3 text-lg" role="status">{t('Loading Sudoku…')}</p>}
        </section>
      </GameShell>}
  </AppFrame>
}

const PilotGuide = () => {
  const { t, language } = useLocale()
  const copy = pilotGuide(language as 'es' | 'fr' | 'de')
  return <div className="zp-editorial"><nav className="zp-crumbs" aria-label={t('In this guide')}><LocaleLink href="/">{t('Games')}</LocaleLink><span aria-hidden="true">/</span><span aria-current="page">Sudoku</span></nav>
    <article><header className="zp-guide-hero"><div><p className="zp-eyebrow">{t('The field guide · ZenPlay')}</p>
      <h1 data-screen-heading tabIndex={-1}>{t('How to play Sudoku.')}</h1><p>{t(gameContent.sudoku.introduction)}</p>
      <LocaleLink className="zp-primary-link" href="/games/sudoku/">{t('Play Sudoku →')}</LocaleLink></div><GameArtwork id="sudoku" /></header>
      <div className="zp-lesson-layout"><nav className="zp-contents" aria-label={t('In this guide')}>
        <a href="#quick-answer">{t('At a glance')}</a><a href="#first-moves">{t('First moves')}</a><a href="#rules">{t('Rules & controls')}</a><a href="#further">{t('Go further')}</a>
      </nav><div className="zp-lesson-body">
        <aside id="quick-answer" className="zp-answer"><p className="zp-eyebrow">{t('The short answer')}</p><p>{copy.answer}</p></aside>
        <section id="first-moves" className="zp-lesson-section"><h2>{t('Your first few moves')}</h2><ol>{copy.steps.map(step => <li key={step}>{step}</li>)}</ol></section>
        <section className="zp-lesson-section"><h2>{t('See it in a position')}</h2><p>{copy.example}</p></section>
        <section id="rules" className="zp-lesson-section"><h2>{t('Rules & controls')}</h2><div className="zp-rule-disclosures">{gameContent.sudoku.rules.map(rule => <details key={rule.heading}><summary>{t(rule.heading)}</summary><p>{t(rule.text)}</p></details>)}</div></section>
        <section className="zp-lesson-section"><h2>{t('A mistake to watch for')}</h2><p>{copy.mistake}</p></section>
        <section id="further" className="zp-lesson-section"><h2>{t('Go a little further')}</h2><p>{copy.deeper}</p><p>{t(gameTips.sudoku)}</p></section>
        <aside className="zp-play-next"><div><h2>{t('Ready for a move?')}</h2><p>{t('The guide stays here whenever you need it.')}</p></div><LocaleLink className="zp-primary-link" href="/games/sudoku/">{t('Play Sudoku →')}</LocaleLink></aside>
        <nav className="zp-related-reading" aria-label={t('Related reading')}><LocaleLink href="/discover/sudoku-first-move/">{t('More Sudoku reading →')}</LocaleLink><LocaleLink href="/discover/">{t('Discover')}</LocaleLink></nav>
      </div></div>
    </article><footer className="zp-editorial-footer"><LocaleLink href="/">{t('Back to Games →')}</LocaleLink><LocaleLink href="/privacy/">{t('Privacy notice')}</LocaleLink></footer>
  </div>
}
