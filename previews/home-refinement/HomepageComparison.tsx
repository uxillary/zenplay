import { useState, type MouseEvent } from 'react'
import { AppFrame } from '../../src/seo/PublicShell'
import { OriginalHomePage } from './OriginalHomePage'
import { gameCatalogue, type GameId } from '../../src/app/gameCatalogue'
import type { GamesRoom } from '../../src/lib/gamesRoom'
import { GameArtwork } from '../../src/components/GameArtwork'
import { RoomIcon } from '../../src/components/RoomIcon'
import { JourneyArtwork } from '../../src/journeys/JourneyArtwork'
import { AchievementEmblem } from '../../src/components/AchievementEmblem'
import { RewardPreview } from '../../src/components/RewardPreview'
import { rewards } from '../../src/rewards/catalogue'

const initialRoom = (returning: boolean): GamesRoom => ({ version: 1,
  favourites: returning ? ['sudoku', 'solitaire'] : [],
  recent: returning ? ['sudoku', 'solitaire', 'pairs'] : [],
})
const starterGames = ['solitaire', 'sudoku', 'pairs'] as const

const StartingChoices = () => <section className="hp-starting-choices" aria-labelledby="hp-start-heading">
  <div><p className="zp-eyebrow">A familiar place to begin</p><h2 id="hp-start-heading">What takes your fancy?</h2></div>
  <div className="hp-start-grid">{starterGames.map(id => {
    const game = gameCatalogue.find(game => game.id === id)!
    return <a key={id} href={game.target}><span className="hp-starter-art" aria-hidden="true"><GameArtwork id={id} /></span><strong>{game.name}</strong><small>{id === 'solitaire' ? 'A hand of cards' : id === 'sudoku' ? 'A little logic' : 'A memory game'}</small></a>
  })}</div>
</section>

const SampleDaily = ({ returning }: { returning: boolean }) => <section className="zp-daily-entry" aria-labelledby="daily-entry-title">
  <div className="zp-daily-miniatures" aria-hidden="true">{(['word-search', 'pairs', 'fifteen'] as const).map((id, index) => <span key={id}><GameArtwork id={id} />{returning && index === 0 ? <b>✓</b> : null}</span>)}</div>
  <div><p className="zp-eyebrow">15 Dec</p><h2 id="daily-entry-title">The Daily Table</h2><p>{returning ? '1 of 3 complete' : '0 of 3 complete'}</p></div>
  <a href="/daily/" className="zp-daily-entry__link">{returning ? 'Resume table' : 'Play'} <span aria-hidden="true">→</span></a>
</section>

const SampleJourney = ({ returning }: { returning: boolean }) => <section className="zp-weekly-entry" aria-label="Weekly puzzle journey">
  <JourneyArtwork week="2026-12-14" /><div><p className="zp-eyebrow">This week’s journey</p><h2>Through the garden</h2><p>{returning ? '2' : '0'} of 4 stops complete · no deadline</p></div>
  <a href="/journeys/">{returning ? 'Continue journey' : 'Explore'} <RoomIcon name="arrow" /></a>
</section>

// Read-only equivalents of the existing shelf: no progression or account hooks.
const SamplePersonal = () => <nav className="zp-personal-entry" aria-label="Your personal collection">
  <a href="/achievements/"><AchievementEmblem reference="achievement/first-finish" earned={false} /><span><strong>Cabinet</strong><small>Your emblems</small></span><span aria-hidden="true">↗</span></a>
  <a href="/journal/"><svg className="zp-journal-book" aria-hidden="true" viewBox="0 0 100 100"><path d="M18 16h60l6 8v63H23l-5-8Z" fill="var(--zp-brand-accent)" /><path d="M26 16v63h58v8H23l-5-8V16m13 10h44M37 40h30M37 49h30M37 58h18" fill="none" stroke="var(--zp-brand-gold)" strokeWidth="2" /><path d="M68 67v29l-7-5-7 5V67" fill="var(--zp-brand-gold)" /></svg><span><strong>Journal</strong><small>Your playing story</small></span><span aria-hidden="true">↗</span></a>
  <a href="/collections/"><RewardPreview reward={rewards[0]} compact /><span><strong>Collections</strong><small>Your accessories</small></span><span aria-hidden="true">↗</span></a>
</nav>

export const HomepageComparison = () => {
  const params = new URLSearchParams(window.location.search)
  const [proposed, setProposed] = useState(params.get('view') !== 'current')
  const [returning, setReturning] = useState(params.get('visitor') === 'returning')
  const [room, setRoom] = useState<GamesRoom>(() => initialRoom(params.get('visitor') === 'returning'))
  const [dark, setDark] = useState(false)
  const [notice, setNotice] = useState('')
  const availability: Record<string, boolean> = returning ? { sudoku: true, solitaire: true } : {}
  const showStarters = proposed && !room.favourites.length && !room.recent.length
  const selectVisitor = (value: boolean) => { setReturning(value); setRoom(initialRoom(value)); setNotice('') }
  const toggleFavourite = (id: GameId) => setRoom(previous => ({ ...previous, favourites: previous.favourites.includes(id) ? previous.favourites.filter(game => game !== id) : [...previous.favourites, id] }))
  const keepInPreview = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as Element).closest('a')
    if (!anchor || anchor.getAttribute('href')?.startsWith('#')) return
    event.preventDefault()
    setNotice(`${anchor.textContent?.trim().replace(/\s+/g, ' ') || 'Link'} selected. Navigation is paused in this design comparison.`)
  }
  return <>
    <aside className="hp-comparison-bar" aria-label="Homepage comparison controls">
      <div className="hp-comparison-intro"><strong>Homepage comparison</strong><small>Sample activity · favourites reset on refresh</small></div>
      <div className="hp-version-controls" role="group" aria-label="Design version">
        <button type="button" aria-pressed={!proposed} onClick={() => { setProposed(false); setNotice('') }}>Original</button>
        <button type="button" aria-pressed={proposed} onClick={() => { setProposed(true); setNotice('') }}>Approved</button>
      </div>
      <label>Visitor<select aria-label="Visitor scenario" value={returning ? 'returning' : 'first'} onChange={event => selectVisitor(event.target.value === 'returning')}><option value="first">First visit</option><option value="returning">Returning player</option></select></label>
      <button type="button" className="hp-theme-toggle" aria-pressed={dark} onClick={() => { document.documentElement.classList.toggle('dark', !dark); setDark(!dark) }}>{dark ? 'Dark' : 'Light'}</button>
      <p className="hp-preview-notice" role="status">{notice}</p>
    </aside>
    <div className={proposed ? 'home-refinement' : 'home-current'} data-comparison-view={proposed ? 'proposed' : 'current'} onClickCapture={keepInPreview}>
      <AppFrame navigation={{ screen: 'home', gameId: null }}>
        <OriginalHomePage room={room} continueAvailability={availability} onFavourite={toggleFavourite} onClearRecent={() => setRoom(previous => ({ ...previous, recent: [] }))}
          dailyEntry={<><SampleDaily returning={returning} />{showStarters ? <StartingChoices /> : null}</>}
          weeklyEntry={<SampleJourney returning={returning} />} personalEntry={<SamplePersonal />} />
      </AppFrame>
    </div>
  </>
}
