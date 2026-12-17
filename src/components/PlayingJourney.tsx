import { LocaleLink } from '../i18n/LocaleLink'
import { useLocale } from '../i18n/localeContext'
import { gameCatalogue } from '../app/gameCatalogue'
import { NONOGRAM_PUZZLES } from '../games/nonograms/model'
import type { GameStatistics } from '../persistence/types'
import type { ReactNode } from 'react'

const categoryNames: Record<string, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard', standard: '8 pairs', more: '12 pairs',
  ...Object.fromEntries(NONOGRAM_PUZZLES.map(puzzle => [puzzle.id, puzzle.name])),
  'crosses-win': 'Crosses wins', 'noughts-win': 'Noughts wins', 'player-win': 'Player wins', 'computer-win': 'Computer wins', draw: 'Draws' }

export const PlayingJourney = ({ statistics, children }: { statistics?: GameStatistics[]; children?: ReactNode }) => {
  const { t } = useLocale()
  const played = statistics?.filter(stat => stat.gamesStarted > 0 || stat.gamesCompleted > 0) ?? []
  return <section id="journey" className="zp-journey" aria-labelledby="journey-heading">
    <div className="zp-section-title"><div><h2 id="journey-heading">{t("Yours to keep")}</h2></div></div>
    {children ?? <div className="zp-personal-entry"><LocaleLink href="/achievements/">{t("Visit the Achievement Cabinet →")}</LocaleLink><LocaleLink href="/journal/">{t("Open your Playing Journal →")}</LocaleLink><LocaleLink href="/collections/">{t("Your personal collections →")}</LocaleLink></div>}
    {played.length ? <details className="zp-home-records"><summary>{t("Game totals")}</summary><div className="zp-records">{played.map(stat => {
      const game = gameCatalogue.find(game => game.id === stat.gameId)!
      const categories = Object.entries(stat.completionBreakdown).filter(([, count]) => count > 0)
      return <details className="zp-record" key={stat.gameId}>
        <summary><span>{t(game.name)}</span><span>{t('{started} started · {completed} completed', { started: stat.gamesStarted, completed: stat.gamesCompleted })}</span></summary>
        <div>
          {stat.gameId === 'solitaire' || stat.gameId === 'freecell' || stat.gameId === 'fifteen' ? <p>{stat.bestMoves === null ? t('Your first completed game will set a personal best.') : t('Fewest moves in a completed game: {count}.', { count: stat.bestMoves })}</p> : null}
          {categories.length ? <ul>{categories.map(([category, count]) => <li key={category}>{t(stat.gameId === 'pairs' && category === 'easy' ? '6 pairs' : categoryNames[category] ?? category)}: {count}</li>)}</ul> : null}
          {stat.gameId === 'mahjong' ? <p>{t("Completed boards cleared, with your existing game records.")}</p> : null}
          {stat.gameId === 'noughts-crosses' ? <p>{t("Rounds are session-only; these totals stay on this device.")}</p> : null}
        </div>
      </details>
    })}</div><p className="zp-room-note">{t("Totals cover each game’s modes. Find recent Flags results in your Journal. Live Flags and Noughts & Crosses rounds cannot be resumed.")}</p></details> : null}
  </section>
}
