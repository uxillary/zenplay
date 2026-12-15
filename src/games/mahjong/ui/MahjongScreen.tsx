import { audio } from '../../../audio/service'
import { useCompletionSound } from '../../../audio/useCompletionSound'
import { recordSessionStarted, recordSessionCompleted } from '../../../progression/service'
import { trackGameWrites } from '../../../persistence/pendingWrites'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { AppSettings } from '../../../lib/settings'
import { GameDialog } from '../../../components/GameDialog'
import { GameToolbar } from '../../../components/GameToolbar'
import { GameIcon } from '../../../components/GameIcon'
import { createSessionId, deleteActiveSave, saveActiveGame } from '../../../persistence/gameSave'
import { recordGameCompleted, recordGameStarted } from '../../../persistence/statistics'
import { applyMahjongHint, createMahjongState, getAvailableMahjongPairs, getMahjongTilePosition, isMahjongComplete, isMahjongTileFree, removeMahjongPair, undoMahjong } from '../model/engine'
import { restoreMahjongState, serializeMahjongState } from '../model/persistence'
import type { MahjongState, MahjongTile } from '../model/types'
import { loadMahjongSave } from '../save'
import { MahjongTileFace } from './MahjongTileFace'
import { getMahjongAccessibleName } from './mahjongFaceData'
import { getMahjongAvailableMatchLabel, getMahjongHintMessage, getMahjongPairCountLabel, getMahjongSelectionMessage } from './mahjongStatus'
import { getMahjongBoardGeometry, getMahjongBoardWidth } from './boardGeometry'
import { loadMahjongAppearance, mahjongFaceKey, mahjongSurfaces, mahjongTilePacks } from './tilePack'
import { RewardChoices } from '../../../components/RewardChoices'
import { useRewards } from '../../../rewards/context'
import { equippedReward } from '../../../rewards/catalogue'
import './mahjong-polish.css'

type Props = { settings: AppSettings; onSaveAvailabilityChange: (hasSave: boolean) => void; onSaveFailure: () => void; onSaveRecovery: () => void }

export const MahjongScreen = ({ settings, onSaveAvailabilityChange, onSaveFailure, onSaveRecovery }: Props) => {
  const rewardData = useRewards()
  const [state, setState] = useState<MahjongState>(() => createMahjongState())
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [hinted, setHinted] = useState<string[]>([])
  const [showNew, setShowNew] = useState(false)
  const [announcement, setAnnouncement] = useState('Select any free tile to begin.')
  const [focusId, setFocusId] = useState<string | null>(null)
  const [showWin, setShowWin] = useState(false)
  const [showFreeTiles, setShowFreeTiles] = useState(false)
  const [enlarged, setEnlarged] = useState(true)
  const [showAppearance, setShowAppearance] = useState(false)
  const [appearance, setAppearance] = useState(loadMahjongAppearance)
  useEffect(() => {
    const refresh = () => setAppearance(loadMahjongAppearance())
    window.addEventListener('zenplay-mahjong-appearance-change', refresh)
    return () => window.removeEventListener('zenplay-mahjong-appearance-change', refresh)
  }, [])
  const [feedback, setFeedback] = useState<{ kind: string; ids: string[] }>({ kind: '', ids: [] })
  const [leaving, setLeaving] = useState<string[]>([])
  const [newlyFree, setNewlyFree] = useState<string[]>([])
  const [viewportSize, setViewportSize] = useState({ width: 1000, height: 600 })
  const viewportRef = useRef<HTMLDivElement>(null)
  const geometry = useMemo(() => getMahjongBoardGeometry(state.tiles), [state.tiles])
  const boardWidth = getMahjongBoardWidth(viewportSize.width, viewportSize.height, geometry.ratio, geometry.columns, enlarged)
  const session = useRef<{ sessionId: string; createdAt: string } | null>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const complete = isMahjongComplete(state)
  useCompletionSound(complete, ready)
  const pairs = getAvailableMahjongPairs(state)
  const freeIds = new Set(state.tiles.filter(tile => isMahjongTileFree(tile, state.tiles)).map(tile => tile.id))
  const focusTileId = focusId && state.tiles.some((tile) => tile.id === focusId && !tile.removed && isMahjongTileFree(tile, state.tiles))
    ? focusId
    : state.tiles.find((tile) => isMahjongTileFree(tile, state.tiles))?.id ?? null

  useEffect(() => {
    if (focusId) document.getElementById(`${showFreeTiles ? 'mahjong-free-' : 'mahjong-'}${focusId}`)?.focus()
  }, [focusId, showFreeTiles])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return
    const observer = new ResizeObserver(() => {
      if (viewport.clientWidth && viewport.clientHeight) setViewportSize({ width: viewport.clientWidth, height: viewport.clientHeight })
    })
    observer.observe(viewport)
    return () => observer.disconnect()
  }, [ready])

  useEffect(() => {
    const viewport = viewportRef.current
    if (viewport) { viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2; viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2 }
  }, [boardWidth, ready])

  useEffect(() => {
    if (!leaving.length && !newlyFree.length && !feedback.ids.length) return
    const timer = window.setTimeout(() => { setLeaving([]); setNewlyFree([]); setFeedback({ kind: '', ids: [] }) }, 650)
    return () => window.clearTimeout(timer)
  }, [leaving, newlyFree, feedback])

  useEffect(() => {
    let mounted = true
    void (async () => {
      const result = await loadMahjongSave()
      if (result.status === 'rejected') onSaveRecovery()
      const save = result.status === 'loaded' ? result.save : null
      if (!mounted) return
      const restored = save ? restoreMahjongState(save.state) : null
      if (save && !restored) { await deleteActiveSave('mahjong'); onSaveRecovery() }
      if (save && restored) {
        session.current = { sessionId: save.sessionId, createdAt: save.createdAt }
        setState(restored)
      } else {
        session.current = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
        await recordGameStarted('mahjong', undefined, session.current!.sessionId)
        await recordSessionStarted('mahjong', session.current!.sessionId, { layout: 'turtle' })
      }
      setReady(true)
    })()
    return () => { mounted = false }
  }, [onSaveRecovery])

  useEffect(() => {
    if (!ready || !session.current) return
    const snapshot = serializeMahjongState(state)
    const current = session.current
    queue.current = queue.current.then(async () => {
      if (isMahjongComplete(snapshot)) {
        const progressionRecorded = await recordSessionCompleted(current.sessionId, { gameId: 'mahjong', outcome: 'won', moves: snapshot.moves, layout: 'turtle' })
        if (!progressionRecorded) await saveActiveGame('mahjong', snapshot, current)
        const recorded = await recordGameCompleted('mahjong', current.sessionId, snapshot.moves)
        if (recorded && progressionRecorded) await deleteActiveSave('mahjong')
        onSaveAvailabilityChange(false)
      } else if (await saveActiveGame('mahjong', snapshot, current)) onSaveAvailabilityChange(true)
      else onSaveFailure()
    })
    trackGameWrites('mahjong', queue.current)
  }, [onSaveAvailabilityChange, onSaveFailure, ready, state])

  const startNew = () => {
    const nextSession = { sessionId: createSessionId(), createdAt: new Date().toISOString() }
    session.current = nextSession
    const next = { ...createMahjongState(), accessibleLabels: state.accessibleLabels }
    setState(next); setSelected(null); setHinted([]); setLeaving([]); setNewlyFree([]); setFeedback({ kind: '', ids: [] }); setShowWin(false); setShowNew(false)
    const firstFreeTile = next.tiles.find((tile) => isMahjongTileFree(tile, next.tiles))
    setFocusId(firstFreeTile?.id ?? null)
    if (firstFreeTile) window.requestAnimationFrame(() => document.getElementById(`${showFreeTiles ? 'mahjong-free-' : 'mahjong-'}${firstFreeTile.id}`)?.focus())
    setAnnouncement('New Turtle board. Select any free tile to begin.')
    queue.current = queue.current.then(async () => {
      await recordGameStarted('mahjong', undefined, nextSession.sessionId)
      await recordSessionStarted('mahjong', nextSession.sessionId, { layout: 'turtle' })
    })
  }
  const chooseTile = (tile: MahjongTile) => {
    if (!isMahjongTileFree(tile, state.tiles)) {
      setFeedback({ kind: 'invalid', ids: [tile.id] })
      setAnnouncement('That tile is blocked. Choose a tile with no tile above it and an open left or right side.')
      return
    }
    setFocusId(tile.id)
    setHinted([])
    if (!selected) { audio.play('tile-select'); setSelected(tile.id); setAnnouncement(getMahjongSelectionMessage(tile, state.tiles)); return }
    if (selected === tile.id) { setSelected(null); setAnnouncement('Selection cleared.'); return }
    const first = state.tiles.find((candidate) => candidate.id === selected)
    if (first && first.matchKey === tile.matchKey) {
      const next = removeMahjongPair(state, first.id, tile.id)
      audio.play('match')
      setLeaving([first.id, tile.id])
      setNewlyFree(next.tiles.filter(item => !freeIds.has(item.id) && isMahjongTileFree(item, next.tiles)).map(item => item.id))
      setFeedback({ kind: 'match', ids: [first.id, tile.id] })
      setState(next); setSelected(null)
      const nextFocus = next.tiles.find((item) => isMahjongTileFree(item, next.tiles))
      // Pointer play keeps the viewport still; keyboard play follows the next
      // free tile. Do not scroll away while the player is inspecting a match.
      if (document.activeElement?.matches(':focus-visible')) setFocusId(nextFocus?.id ?? null)
      const earned = next.rewardedLayers.length - state.rewardedLayers.length
      const rewardMessage = earned === 1 ? 'Layer cleared. One free Hint earned.' : earned > 1 ? `Layers cleared. ${earned} free Hints earned.` : ''
      if (isMahjongComplete(next)) { setAnnouncement(rewardMessage ? `Board cleared. ${rewardMessage}` : 'Board cleared. You did it.'); setShowWin(true) }
      else setAnnouncement(rewardMessage || `${getMahjongAccessibleName(first)} pair removed. ${next.tiles.filter((item) => !item.removed).length} tiles remain.`)
    } else {
      setFeedback({ kind: 'invalid', ids: [selected, tile.id] })
      setSelected(tile.id)
      setAnnouncement(`Those tiles do not match. ${getMahjongSelectionMessage(tile, state.tiles)}`)
    }
  }
  const requestHint = () => {
    const result = applyMahjongHint(state)
    const pair = result.pair
    if (!pair) { setSelected(null); setHinted([]); setAnnouncement(complete ? 'Every tile has been removed.' : 'No available matches. Undo a pair or start a new game.'); return }
    setState(result.state)
    setSelected(null); setHinted(pair); setAnnouncement(getMahjongHintMessage(pair.map(id => state.tiles.find(tile => tile.id === id)!)))
    setFocusId(pair[0])
    // A repeated hint can target the current focus ID, so its effect will not
    // rerun after the Hint button takes focus. Return to the tile explicitly.
    document.getElementById(`${showFreeTiles ? 'mahjong-free-' : 'mahjong-'}${pair[0]}`)?.focus()
  }
  const clearSelection = () => {
    setSelected(null); setHinted([]); setFeedback({ kind: '', ids: [] })
    setAnnouncement(hinted.length ? 'Hint dismissed. Select any free tile to continue.' : 'Selection cleared.')
  }
  const undo = () => {
    if (!state.removedPairs.length) return
    const pair = state.removedPairs.at(-1)
    const next = undoMahjong(state)
    setLeaving([]); setNewlyFree([]); setHinted([]); setFeedback({ kind: 'restored', ids: pair ?? [] })
    setState(next); setSelected(null); setShowWin(false); setFocusId(pair?.[0] ?? null); setAnnouncement('Last pair restored.')
  }
  const onBoardKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') { event.preventDefault(); clearSelection(); return }
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
    event.preventDefault()
    const current = state.tiles.find((tile) => tile.id === focusId)
    const candidates = state.tiles.filter((tile) => !tile.removed && isMahjongTileFree(tile, state.tiles))
    if (!candidates.length) return
    const origin = current ?? candidates[0]
    const direction = event.key === 'ArrowLeft' ? [-1, 0] : event.key === 'ArrowRight' ? [1, 0] : event.key === 'ArrowUp' ? [0, -1] : [0, 1]
    const next = candidates.filter((tile) => (tile.x - origin.x) * direction[0] + (tile.y - origin.y) * direction[1] > 0)
      .sort((a, b) => Math.hypot(a.x - origin.x, a.y - origin.y) - Math.hypot(b.x - origin.x, b.y - origin.y))[0]
    const destination = next ?? candidates[0]
    setFocusId(destination.id)
    document.getElementById(`${showFreeTiles ? 'mahjong-free-' : 'mahjong-'}${destination.id}`)?.focus()
  }

  if (!ready) return <p role="status">Loading Mahjong…</p>
  const previewTiles = (hinted.length ? hinted : selected ? [selected] : []).map(id => state.tiles.find(tile => tile.id === id)).filter((tile): tile is MahjongTile => Boolean(tile && !tile.removed))
  return <div className={`mahjong-screen ${settings.reducedMotion ? 'mahjong-reduced-motion' : ''}`} data-surface={appearance.surface} data-tile-pack={settings.highContrast ? 'contrast' : appearance.pack}>
    <div className="mahjong-board-status" aria-label="Board status">
      <span className="mahjong-board-name">Classic Turtle <span>· {state.tiles.filter(tile => !tile.removed).length} tiles</span></span>
      <span className="mahjong-match-count">{getMahjongAvailableMatchLabel(pairs.length)}{!settings.calmStats ? ` · ${getMahjongPairCountLabel(state.moves)}` : ''}</span>
    </div>
    <div className="mahjong-view-controls" role="group" aria-label="Board view">
      <button type="button" className="zen-game-button" aria-pressed={!showFreeTiles && !enlarged} onClick={() => { setShowFreeTiles(false); setEnlarged(false) }}>Fit board</button>
      <button type="button" className="zen-game-button" aria-pressed={!showFreeTiles && enlarged} onClick={() => { setShowFreeTiles(false); setEnlarged(true) }}>Enlarge</button>
      <button type="button" className="zen-game-button" aria-pressed={showFreeTiles} onClick={() => setShowFreeTiles(value => !value)}>Large free tiles</button>
    </div>
    <p className="mahjong-view-guide" id="mahjong-view-guide">{showFreeTiles ? 'The same board, with every free tile within easy reach.' : enlarged && boardWidth > viewportSize.width + 1 ? 'Swipe or scroll to explore. Fit board shows the whole Turtle.' : 'Match two free tiles. An open side and nothing above.'}</p>
    <GameToolbar className={`mahjong-toolbar ${settings.handedness === 'left' ? 'mahjong-toolbar--left' : ''}`}>
      <button type="button" onClick={() => state.moves ? setShowNew(true) : startNew()} className="zen-game-button"><GameIcon name="new" />New Game</button>
      <button type="button" onClick={undo} disabled={!state.removedPairs.length} className="zen-game-button"><GameIcon name="undo" />Undo</button>
      <button type="button" onClick={requestHint} disabled={complete} className="zen-game-button"
        aria-label={state.freeHints ? `Hint, ${state.freeHints} free ${state.freeHints === 1 ? 'hint' : 'hints'} available` : 'Hint'}>
        <GameIcon name="hint" />
        {state.freeHints ? `Hint · ${state.freeHints} free` : 'Hint'}
      </button>
      <button type="button" className="zen-game-button" aria-haspopup="dialog" onClick={() => setShowAppearance(true)}><GameIcon name="settings" />Appearance</button>
    </GameToolbar>
    {showFreeTiles ? <section className="mahjong-free-tiles" aria-label="Large free tiles">
      <div className="mahjong-free-tiles__grid" role="group" aria-label="Free tiles" onKeyDown={onBoardKeyDown}>
        {state.tiles.filter(tile => isMahjongTileFree(tile, state.tiles)).map(tile => <button type="button" key={tile.id} id={`mahjong-free-${tile.id}`}
          className={`mahjong-free-tile ${selected === tile.id ? 'is-selected' : ''} ${hinted.includes(tile.id) ? 'is-hinted' : ''} ${feedback.ids.includes(tile.id) ? `is-${feedback.kind}` : ''} ${newlyFree.includes(tile.id) ? 'is-newly-free' : ''}`}
          tabIndex={focusTileId === tile.id ? 0 : -1} aria-pressed={selected === tile.id}
          aria-label={`${getMahjongAccessibleName(tile)}, row ${tile.y + 1}, column ${tile.x + 1}, layer ${tile.z + 1}`}
          onFocus={() => setFocusId(tile.id)} onClick={() => chooseTile(tile)}><MahjongTileFace tile={tile} labels /></button>)}
      </div>
    </section> : null}
    <div ref={viewportRef} className="mahjong-table" hidden={showFreeTiles} inert={showFreeTiles} aria-hidden={showFreeTiles || undefined} aria-describedby="mahjong-view-guide">
      <div className="mahjong-board-canvas" style={{ width: Math.max(boardWidth, viewportSize.width), minHeight: viewportSize.height }}>
      <div className="mahjong-board" role="group" aria-label="Classic Turtle Mahjong board" onKeyDown={onBoardKeyDown} style={{ width: boardWidth, aspectRatio: geometry.ratio }}>
        {state.tiles.map((tile) => {
          const isLeaving = tile.removed && leaving.includes(tile.id)
          if (tile.removed && !isLeaving) return null
          const free = freeIds.has(tile.id)
          const isSelected = selected === tile.id
          const isHinted = hinted.includes(tile.id)
          const label = `${getMahjongAccessibleName(tile)}, ${free ? 'free' : 'blocked'}${isSelected ? ', selected' : ''}`
          const position = getMahjongTilePosition(tile)
          // Departure artwork is a fresh decorative node, never a hidden
          // button retaining focus from the move that just removed it.
          const TileElement = isLeaving ? 'span' : 'button'
          return <TileElement id={isLeaving ? undefined : `mahjong-${tile.id}`} key={tile.id} type={isLeaving ? undefined : 'button'} tabIndex={isLeaving ? undefined : free && focusTileId === tile.id ? 0 : -1}
            data-face={mahjongFaceKey(tile)} data-tile-id={tile.id}
            className={`${isLeaving ? 'mahjong-departing-tile' : 'mahjong-tile'} mahjong-tile--layer-${tile.z} ${free ? 'mahjong-tile--free' : 'mahjong-tile--blocked'} ${isSelected ? 'mahjong-tile--selected' : ''} ${isHinted ? 'mahjong-tile--hinted' : ''} ${feedback.ids.includes(tile.id) ? `is-${feedback.kind}` : ''} ${newlyFree.includes(tile.id) ? 'is-newly-free' : ''} mahjong-family--${tile.family}`}
            style={{ left: `${(position.x - geometry.left) / geometry.columns * 100}%`, top: `${(position.y - geometry.top) / geometry.rows * 100}%`, width: `calc(${100 / geometry.columns}% - 2px)`, height: `calc(${100 / geometry.rows}% - 2px)`, zIndex: tile.z * 1000 + Math.round(tile.y * 100) + Math.round(tile.x * 10) }}
            aria-hidden={isLeaving || undefined} aria-label={isLeaving ? undefined : label} aria-pressed={isLeaving ? undefined : isSelected} aria-disabled={isLeaving ? undefined : !free} onFocus={isLeaving ? undefined : () => setFocusId(tile.id)} onClick={isLeaving ? undefined : () => chooseTile(tile)}>
            <span className="mahjong-tile__side" aria-hidden="true" />
            <span className="mahjong-tile__face"><MahjongTileFace tile={tile} labels={state.accessibleLabels} /></span>
            <span className="sr-only">{label}</span>
          </TileElement>
        })}
      </div>
      </div>
    </div>
    <div className="mahjong-feedback" data-kind={hinted.length ? 'hint' : selected ? 'selection' : 'quiet'}>
      {previewTiles.length ? <div className="mahjong-feedback__tiles" aria-hidden="true">{previewTiles.map(tile => <span key={tile.id} className="mahjong-feedback__tile"><MahjongTileFace tile={tile} labels={false} /></span>)}</div> : null}
      <p role="status" aria-live="polite" aria-atomic="true" className="mahjong-announcement">{announcement}</p>
      {selected || hinted.length ? <button type="button" className="mahjong-clear" aria-label={hinted.length ? 'Dismiss hint' : 'Cancel selection'} onClick={clearSelection}>Clear</button> : null}
    </div>
    {!pairs.length && !complete ? <div className="mahjong-no-moves" role="status"><p>No available matches. You can undo a pair or start a new game.</p><button type="button" onClick={undo} disabled={!state.removedPairs.length} className="zen-game-button">Undo</button><button type="button" onClick={startNew} className="zen-game-button">New Game</button></div> : null}
    {showNew ? <GameDialog title="Start a new Mahjong game?" description="Your current board will be replaced." onDismiss={() => setShowNew(false)}><div className="flex gap-3"><button type="button" className="zen-game-button" onClick={() => setShowNew(false)}>Keep current game</button><button type="button" className="zen-game-button" onClick={startNew}>Start new game</button></div></GameDialog> : null}
    {showWin ? <GameDialog completion title="Board cleared" description={`${state.moves} pairs`}><div className="flex gap-3"><button type="button" className="zen-game-button" onClick={startNew}>New Game</button><button type="button" className="zen-game-button" onClick={() => setShowWin(false)}>Close</button></div></GameDialog> : null}
    {showAppearance ? <GameDialog title="Your Mahjong table" onDismiss={() => setShowAppearance(false)}>
      <div className="mahjong-appearance">
        <div className="mahjong-appearance-sample" aria-hidden="true">{state.tiles.slice(0, 3).map(tile => <span className="mahjong-free-tile" key={tile.id}><MahjongTileFace tile={tile} labels={state.accessibleLabels} /></span>)}</div>
        <fieldset><legend>Tile faces</legend><div className="mahjong-appearance-choices mahjong-pack-choices">{mahjongTilePacks.map(pack => <button key={pack.id} type="button" className="zen-appearance-choice" aria-label={pack.label} aria-pressed={(settings.highContrast ? 'contrast' : appearance.pack) === pack.id} disabled={settings.highContrast} onClick={() => {
          const next = { ...appearance, pack: pack.id }; setAppearance(next)
          try { localStorage.setItem('zenplay-mahjong-appearance', JSON.stringify(next)) } catch { /* Play remains available without storage. */ }
        }}><span className="mahjong-pack-preview" data-tile-pack={pack.id} aria-hidden="true"><span className="mahjong-free-tile"><MahjongTileFace tile={state.tiles.find(tile=>tile.family==='dots') ?? state.tiles[0]} labels={false}/></span><span className="mahjong-free-tile"><MahjongTileFace tile={state.tiles.find(tile=>tile.family==='characters') ?? state.tiles[1]} labels={false}/></span></span><span>{pack.label}</span></button>)}</div>{settings.highContrast ? <p>Display preferences keep high contrast on.</p> : null}</fieldset>
        <fieldset><legend>Playing surface</legend><div className="mahjong-appearance-choices mahjong-surface-choices">{mahjongSurfaces.map(surface => <button key={surface.id} type="button" className="zen-appearance-choice" disabled={rewardData.busy} aria-pressed={!equippedReward(rewardData.record,'mahjong-surface') && appearance.surface === surface.id} onClick={async () => {
          if (equippedReward(rewardData.record,'mahjong-surface') && !await rewardData.equip('mahjong-surface',null)) return
          const next = { ...appearance, surface: surface.id }; setAppearance(next)
          try { localStorage.setItem('zenplay-mahjong-appearance', JSON.stringify(next)) } catch { /* Play remains available without storage. */ }
        }}><span className="mahjong-surface-swatch" style={{ backgroundColor: surface.colour }} aria-hidden="true"/><span>{surface.label}</span></button>)}</div></fieldset>
        <label className="mahjong-accessible-toggle"><input type="checkbox" checked={state.accessibleLabels} onChange={event => setState(current => ({ ...current, accessibleLabels: event.target.checked }))} /> Tile labels</label>
        <RewardChoices slots={['mahjong-surface']} />
        <button type="button" className="zen-game-button" onClick={() => setShowAppearance(false)}>Done</button>
      </div>
    </GameDialog> : null}
  </div>
}
