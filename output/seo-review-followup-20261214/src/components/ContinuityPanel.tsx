import { useEffect, useState } from 'react'
import { continuity, subscribeContinuity, exportPlayerData, startSeparateWorkspace, cloudSyncEnabled } from '../sync/browser.ts'
import type { Choices, Conflict } from '../sync/contracts.ts'
import { GameIcon } from './GameIcon.tsx'
import { GameDialog } from './GameDialog.tsx'
import { gameCatalogue } from '../app/gameCatalogue.ts'

const statusLabels = { guest: 'On this device', connect: 'Ready to connect', separate: 'Separate progress needed', offline: 'Saved here · waiting for connection', syncing: 'Saving across devices…', saved: 'Up to date', conflict: 'Choose what to continue', retry: 'Saved here · retry needed' }
const gameName = (id: string) => gameCatalogue.find(game => game.id === id)?.name ?? id
const label = (key: string) => key.startsWith('save/') ? `${gameName(key.slice(5))} · ordinary game` : key.startsWith('daily/') ? 'Daily Table attempt' : key.startsWith('stats-base/') ? `${gameName(key.slice(11))} · earlier statistics` : key === 'progress/base' ? 'Earlier playing record' : key.startsWith('progress/') || key.startsWith('stat/') ? 'Game result' : key.startsWith('setting/') ? key.slice(8).replace(/([A-Z])/g, ' $1') : key.startsWith('audio/') ? `Sound · ${key.slice(6)}` : key.startsWith('equipment/') ? 'Equipped accessory' : 'Mahjong appearance'
const describe = (value: unknown) => {
  if (!value) return 'No saved game'
  if (typeof value !== 'object') return String(value)
  const record = value as Record<string, unknown>
  if (record.base && record.events) {
    const baseline = record.base as { gamesCompleted: number }
    const completions = Object.values(record.events as Record<string, { type: string }>).filter(event => event.type === 'completed').length
    return `${baseline.gamesCompleted + completions} completions · earlier record`
  }
  if (record.games && typeof record.games === 'object') {
    const completed = Object.values(record.games as Record<string, { completed: number }>).reduce((sum, game) => sum + game.completed, 0)
    return `${completed} completed games · earlier progress`
  }
  if (record.updatedAt) return `Saved ${new Date(String(record.updatedAt)).toLocaleString()}`
  if (record.gamesCompleted !== undefined) return `${record.gamesCompleted} completions · ${record.gamesStarted} starts`
  return 'Playing progress'
}
export const ContinuityPanel = () => {
  const [state, setState] = useState(continuity.state), [choices, setChoices] = useState<Choices>({}), [error, setError] = useState(''), [separate, setSeparate] = useState(false)
  useEffect(() => subscribeContinuity(next => { setState(next); setChoices({}) }), [])
  const act = (action: () => Promise<unknown>) => { setError(''); void action().catch(() => setError('That could not finish. Your local play is safe; please retry.')) }
  const choose = (conflict: Conflict, side: 'local' | 'remote') => setChoices(current => ({ ...current, [conflict.key]: side }))
  if (!cloudSyncEnabled) return <section className="zen-continuity space-y-3" aria-label="Progress on this device">
    <p className="flex items-center gap-2 font-semibold"><GameIcon name="check" />On this device</p>
    <p>Your games and playing record are saved in this browser. Cloud saves are not available yet.</p>
    <button className="zen-game-button" onClick={() => act(exportPlayerData)}><GameIcon name="download" />Export progress</button>
    {error ? <p role="alert">{error}</p> : null}
  </section>
  return <section className="zen-continuity space-y-3" aria-label="Cross-device progress">
    <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="flex items-center gap-2 font-semibold"><GameIcon name={state.status === 'saved' ? 'check' : 'sync'} />{statusLabels[state.status]}</p>
      {['saved', 'retry', 'offline', 'conflict'].includes(state.status) ? <button className="zen-game-button" onClick={() => act(() => continuity.sync())}><GameIcon name="sync" />{state.status === 'saved' ? 'Sync now' : 'Retry'}</button> : null}</div>
    <p className="text-sm">{state.lastSync ? <>Last saved across devices: <time dateTime={state.lastSync}>{new Date(state.lastSync).toLocaleString()}</time></> : 'No cross-device save yet.'}</p>
    {state.status === 'connect' ? <><p>Bring your games, Daily Table and earned collection with you.</p><button className="zen-game-button zen-game-button--primary" onClick={() => act(() => continuity.connect())}><GameIcon name="sync" />Connect this progress</button></> : null}
    {state.status === 'separate' ? <><p>These local games belong to a different account. Keep them separate before connecting this account.</p><button className="zen-game-button" onClick={() => setSeparate(true)}>Use separate progress</button></> : null}
    {state.message ? <p role="alert">{state.message}</p> : null}
    {state.status === 'conflict' ? <div className="space-y-3"><p>Both versions are kept in your export. Choose which to use. Earned accessories and achievements stay yours.</p>
      {state.conflicts.some(conflict => conflict.key.startsWith('stats-base/')) ? <p>Earlier game totals may overlap. Choose the game record to show; its sessions stay together. The other record remains in your export.</p> : null}
      {state.conflicts.map(conflict => <fieldset className="rounded-xl border border-[var(--zp-border)] p-3" key={conflict.key}><legend className="px-1 font-semibold">{label(conflict.key)}</legend>
        <div className="grid gap-2 sm:grid-cols-2">{(['local', 'remote'] as const).map(side => <button className="zen-game-button zen-sync-choice" aria-pressed={choices[conflict.key] === side} key={side} onClick={() => choose(conflict, side)}><strong>{side === 'local' ? 'This device' : 'Other device'}</strong><span className="text-sm">{describe(conflict[side])}</span></button>)}</div></fieldset>)}
      <button className="zen-game-button zen-game-button--primary" disabled={state.conflicts.some(conflict => !choices[conflict.key])} onClick={() => act(() => continuity.sync(choices))}>Continue with these choices</button>
    </div> : null}
    <details><summary className="cursor-pointer py-3 font-semibold">What travels with you</summary><div className="space-y-2"><p>Saves, Daily Table completions, achievements, earned accessories, favourites, appearance, sound choices and recorded game results.</p><p>Accessibility controls and recent visits stay on this device. Sound still needs a gesture. Conflicting saves wait for your choice. Older totals are never added blindly.</p><p>Private to your account. Earned accessories are gameplay records, never proof of purchase. Offline play and all eight games remain free and ad-free.</p></div></details>
    <button className="zen-game-button" onClick={() => act(exportPlayerData)}><GameIcon name="download" />Export progress</button>
    {error ? <p role="alert">{error}</p> : null}
    {separate ? <GameDialog title="Keep accounts separate?" description="The current progress will be kept in a separate local workspace. This account will open its own progress. Other open tabs must be reloaded before saving." onDismiss={() => setSeparate(false)}><div className="flex flex-wrap gap-3"><button className="zen-game-button" onClick={() => setSeparate(false)}>Cancel</button><button className="zen-game-button zen-game-button--primary" onClick={() => act(startSeparateWorkspace)}>Open separate progress</button></div></GameDialog> : null}
  </section>
}
