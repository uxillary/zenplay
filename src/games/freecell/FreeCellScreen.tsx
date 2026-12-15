import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { CardView } from '../solitaire/ui/CardView'
import { ArtworkContext } from '../solitaire/ui/artworkContext'
import { collectionFor } from '../solitaire/ui/collections'
import { SUITS, type Card } from '../solitaire/model/types'
import type { AppSettings } from '../../lib/settings'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../persistence/gameSave'
import { trackGameWrites } from '../../persistence/pendingWrites'
import { recordGameCompleted, recordGameStarted } from '../../persistence/statistics'
import { recordSessionCompleted, recordSessionStarted } from '../../progression/service'
import { GameDialog } from '../../components/GameDialog'
import { GameIcon } from '../../components/GameIcon'
import { audio } from '../../audio/service'
import { useCompletionSound } from '../../audio/useCompletionSound'
import { loadFreeCellSave } from './save'
import { rejectedFreeCellMove } from './feedback'
import { canMoveFreeCell, cardName, cardsAt, createFreeCell, foundationMove, freeCellHint, isFreeCellWon, isOrderedRun, moveFreeCell, replayFreeCell, sameLocation, undoFreeCell, type FreeCellLocation, type FreeCellMove } from './model'

type Props = { settings: AppSettings; onBack: () => void; onSaveAvailabilityChange: (available: boolean) => void; onSaveFailure: () => void; onSaveRecovery: () => void }
type Selection = { from: FreeCellLocation; cardId: string }
const placeName = (location: FreeCellLocation) => location.type === 'tableau' ? `column ${location.index + 1}` : location.type === 'cell' ? `free cell ${location.index + 1}` : `${SUITS[location.index]} foundation`

export const FreeCellScreen = ({ settings, onBack, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery }: Props) => {
  const [state, setState] = useState(createFreeCell)
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState<Selection | null>(null)
  const [hint, setHint] = useState<FreeCellMove | null>(null)
  const [message, setMessage] = useState('Choose a card, then a free cell, column or foundation.')
  const [confirm, setConfirm] = useState<'new' | 'replay' | null>(null)
  const [invalid, setInvalid] = useState(false)
  const [panning, setPanning] = useState(false)
  const scroll = useRef<HTMLDivElement>(null)
  const table = useRef<HTMLDivElement>(null)
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const writes = useRef<Promise<void>>(Promise.resolve())
  const focusCard = useRef<string | null>(null)
  const focusDestination = useRef<FreeCellLocation | null>(null)
  const complete = isFreeCellWon(state)
  useCompletionSound(complete, ready)

  useEffect(() => {
    let mounted = true
    void (async () => {
      const loaded = await loadFreeCellSave()
      if (!mounted) return
      if (loaded.status === 'rejected') onSaveRecovery()
      if (loaded.status === 'loaded') {
        session.current = { sessionId: loaded.save.sessionId, createdAt: loaded.save.createdAt }
        setState(loaded.save.state)
        setMessage('Your FreeCell deal is ready to continue.')
      } else {
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        await recordGameStarted('freecell', undefined, session.current.sessionId)
        await recordSessionStarted('freecell', session.current.sessionId, {})
      }
      if (mounted) setReady(true)
    })()
    return () => { mounted = false }
  }, [onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current) return
    const current = session.current
    writes.current = writes.current.then(async () => {
      // Keep a completed snapshot until both durable records have succeeded.
      if (!await saveActiveGame('freecell', state, current)) { onSaveFailure(); return }
      if (isFreeCellWon(state)) {
        const recorded = await recordGameCompleted('freecell', current.sessionId, state.moves)
        const progressed = await recordSessionCompleted(current.sessionId, { gameId: 'freecell', outcome: 'won', moves: state.moves })
        if (!recorded || !progressed || !await deleteActiveSave('freecell')) { onSaveFailure(); return }
        onSaveAvailabilityChange(false)
      } else onSaveAvailabilityChange(true)
    }).catch(onSaveFailure)
    trackGameWrites('freecell', writes.current)
  }, [ready, state, onSaveAvailabilityChange, onSaveFailure])

  useEffect(() => {
    const viewport = scroll.current
    const board = table.current
    if (!viewport || !board) return
    const update = () => setPanning(viewport.scrollWidth > viewport.clientWidth + 1)
    const observer = new ResizeObserver(update)
    observer.observe(viewport); observer.observe(board)
    update()
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const id = focusCard.current
    if (!id) return
    focusCard.current = null
    const destination = focusDestination.current
    focusDestination.current = null
    const button = table.current?.querySelector<HTMLButtonElement>(`[data-freecell-card="${id}"] button`)
      ?? (destination?.type === 'foundation' ? table.current?.querySelector<HTMLButtonElement>(`[data-freecell-foundation="${destination.index}"] .fc-slot`) : null)
    button?.focus({ preventScroll: true })
  }, [state])

  const perform = (move: FreeCellMove) => {
    if (!ready || complete || confirm) return
    const next = moveFreeCell(state, move)
    if (next === state) { setInvalid(true); setMessage(rejectedFreeCellMove(state, move)); return }
    const card = cardsAt(state, move.from, move.cardId)[0]
    focusCard.current = move.cardId
    focusDestination.current = move.to
    setState(next)
    setInvalid(false)
    setSelected(null)
    setHint(null)
    setMessage(`${cardName(card)} moved to ${placeName(move.to)}.`)
    audio.play('card-move')
  }
  const select = (from: FreeCellLocation, cardId: string) => {
    if (!ready || complete || confirm) return
    if (selected && !sameLocation(selected.from, from)) { perform({ ...selected, to: from }); return }
    if (selected?.cardId === cardId) { setSelected(null); setInvalid(false); setMessage('Selection cleared.'); return }
    const cards = cardsAt(state, from, cardId)
    if (!isOrderedRun(cards)) { setInvalid(true); setMessage('Choose the exposed card, or a descending run in alternating colours.'); return }
    setSelected({ from, cardId })
    setInvalid(false)
    setHint(null)
    setMessage(`${cardName(cards[0])} selected${cards.length > 1 ? ` with ${cards.length - 1} following cards` : ''}. Choose a destination.`)
  }
  const start = (kind: 'new' | 'replay') => {
    session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    const nextSession = session.current
    writes.current = writes.current.then(async () => {
      await recordGameStarted('freecell', undefined, nextSession.sessionId)
      await recordSessionStarted('freecell', nextSession.sessionId, {})
    }).catch(onSaveFailure)
    trackGameWrites('freecell', writes.current)
    setState(kind === 'replay' ? replayFreeCell(state) : createFreeCell())
    setSelected(null); setHint(null); setConfirm(null)
    setInvalid(false)
    setMessage(kind === 'replay' ? 'The same deal, from the beginning.' : 'A new deal. All 52 cards are face up.')
  }
  const request = (kind: 'new' | 'replay') => state.moves > 0 && !complete ? setConfirm(kind) : start(kind)
  const showHint = () => {
    setInvalid(false)
    const suggestion = freeCellHint(state)
    setHint(suggestion)
    setSelected(null)
    setMessage(suggestion ? `Try ${cardName(cardsAt(state, suggestion.from, suggestion.cardId)[0])} to ${placeName(suggestion.to)}.` : 'No legal move is available. Try Undo, replay this deal or start another.')
  }
  const selectedCards = selected ? cardsAt(state, selected.from, selected.cardId) : []
  const destination = (to: FreeCellLocation) => selected && canMoveFreeCell(state, { ...selected, to }) ? 'ready' : hint && sameLocation(hint.to, to) ? 'hinted' : ''
  const clear = () => { setSelected(null); setHint(null); setInvalid(false); setMessage(hint ? 'Hint dismissed.' : 'Selection cleared.') }
  const drawCard = (card: Card, from: FreeCellLocation, covered = false) => <div key={card.id} data-freecell-card={card.id} className={`fc-card${selectedCards.some(item => item.id === card.id) ? ' fc-card--selected-run' : ''}${!covered && from.type === 'tableau' && destination(from) ? ` fc-card--${destination(from)}` : ''}`} style={from.type === 'tableau' ? { top: `calc(${state.tableau[from.index].findIndex(item => item.id === card.id)} * var(--fc-step))` } : undefined}>
    <CardView card={card} covered={covered} cardFaces={settings.solitaireCardFaces} largeCards={settings.gamePieceScale === 'large'}
      selected={selected?.cardId === card.id} hinted={hint?.cardId === card.id}
      onClick={() => select(from, card.id)} onDoubleClick={() => { const move = foundationMove(state, from, card.id); if (move) perform(move) }} />
  </div>
  const target = (to: FreeCellLocation, children: ReactNode, label: string) => <button type="button" className={`fc-slot${destination(to) ? ` fc-slot--${destination(to)}` : ''}`} aria-label={label} disabled={!ready || complete} onClick={() => selected ? perform({ ...selected, to }) : setMessage('Choose a card first, then this space.')}>{children}</button>
  return <ArtworkContext.Provider value={collectionFor(settings.solitaireCollection).artwork}>
    <div className="freecell-screen" data-card-faces={settings.solitaireCardFaces} data-card-style={settings.solitaireCardStyle}>
      <div className="fc-intro"><div><p className="zp-eyebrow">Four free cells. Room to plan.</p><p>Every card in sight.</p></div>{!settings.calmStats ? <div className="fc-score"><span><strong>{state.moves}</strong> moves</span><span><strong>{state.foundations.flat().length}<small> / 52</small></strong> home</span></div> : null}</div>
      <p className="fc-pan-note" hidden={!panning}><span aria-hidden="true">↔</span> Swipe across for all eight columns. Tab brings cards into view.</p>
      <div className="fc-scroll" ref={scroll} role="region" aria-label="FreeCell table, scroll horizontally when needed" tabIndex={0}>
        <div className="zen-freecell-table" ref={table} onKeyDown={event => {
          if (event.key === 'Escape') clear()
        }} data-panning={panning} style={{ '--fc-min-card': settings.gamePieceScale === 'large' || settings.simpleMode ? '64px' : '44px' } as CSSProperties}>
          <div className="fc-top">
            <section className="fc-reserves" aria-label="Four free cells"><h2>Free cells <span className="fc-open-cells" aria-label={`${state.cells.filter(card => !card).length} free cells available`}>{state.cells.filter(card => !card).length} open</span></h2><div>{state.cells.map((card, index) => <div className="fc-top-place" key={index} data-freecell-cell={index}>{card ? drawCard(card, { type: 'cell', index }) : target({ type: 'cell', index }, <span aria-hidden="true">○</span>, `Empty free cell ${index + 1}`)}</div>)}</div></section>
            <section className="fc-foundations" aria-label="Four suit foundations"><h2>Foundations · Ace to King</h2><div>{state.foundations.map((pile, index) => <div className="fc-top-place" key={index} data-freecell-foundation={index}>{pile.length ? <div className="fc-foundation-face" inert aria-hidden="true"><CardView card={pile.at(-1)} cardFaces={settings.solitaireCardFaces} /></div> : null}{target({ type: 'foundation', index }, <span aria-hidden="true">{pile.length ? '' : ['♣', '♦', '♥', '♠'][index]}</span>, `${SUITS[index]} foundation, ${pile.length ? cardName(pile.at(-1)!) : 'empty, needs Ace'}`)}</div>)}</div></section>
          </div>
          <div className="fc-columns" aria-label="Eight FreeCell columns">{state.tableau.map((pile, index) => <div key={index} className="fc-column" role="group" aria-label={`Column ${index + 1}, ${pile.length} cards`} data-freecell-column={index} style={{ height: `calc(${Math.max(0, pile.length - 1)} * var(--fc-step) + var(--zen-card-height))` }}>
            {!pile.length ? target({ type: 'tableau', index }, <span aria-hidden="true">＋</span>, `Empty column ${index + 1}, accepts any card`) : pile.map((card, depth) => drawCard(card, { type: 'tableau', index }, depth < pile.length - 1))}
          </div>)}</div>
        </div>
      </div>
      <div className="fc-controls">
      <div className="fc-feedback" data-feedback={invalid ? 'invalid' : hint ? 'hint' : selected ? 'selection' : 'quiet'}><p className="fc-message" role="status" aria-live="polite" aria-atomic="true">{ready ? message : 'Opening your FreeCell table…'}</p>{selected || hint ? <button type="button" className="fc-clear" onClick={clear}>{hint ? 'Dismiss hint' : 'Cancel selection'}</button> : null}</div>
      <div className="fc-actions" aria-label="FreeCell actions">
        <button type="button" className="zen-game-button" disabled={!ready} onClick={() => request('new')}><GameIcon name="new" />New deal</button>
        <button type="button" className="zen-game-button" disabled={!ready || complete || !state.history.length} onClick={() => { setState(undoFreeCell(state)); setSelected(null); setHint(null); setInvalid(false); setMessage('Move undone.') }}><GameIcon name="undo" />Undo</button>
        <button type="button" className="zen-game-button" disabled={!ready || complete} onClick={showHint}><GameIcon name="hint" />Hint</button>
        <button type="button" className="zen-game-button" disabled={!ready} onClick={() => request('replay')}><GameIcon name="sync" />Replay deal</button>
      </div>
      </div>
      {confirm ? <GameDialog title={confirm === 'new' ? 'Start a new deal?' : 'Replay this deal?'} description="Your unfinished FreeCell deal will be replaced. Your other games are kept." onDismiss={() => setConfirm(null)}><div className="flex flex-wrap gap-3"><button type="button" className="zen-game-button zen-game-button--primary" onClick={() => start(confirm)}>{confirm === 'new' ? 'New deal' : 'Replay deal'}</button><button type="button" className="zen-game-button" onClick={() => setConfirm(null)}>Keep playing</button></div></GameDialog> : null}
      {ready && complete ? <GameDialog completion title="Every card home." description={settings.calmStats ? 'A FreeCell deal, beautifully finished.' : `FreeCell complete in ${state.moves} moves.`}><div className="flex flex-wrap gap-3"><button type="button" className="zen-game-button zen-game-button--primary" onClick={() => start('new')}>New deal</button><button type="button" className="zen-game-button" onClick={onBack}>Back to Games</button></div></GameDialog> : null}
    </div>
  </ArtworkContext.Provider>
}
