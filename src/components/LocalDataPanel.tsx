import { useState } from 'react'
import { clearAllActiveSaves } from '../persistence/gameSave'
import { clearAllStatistics } from '../persistence/statistics'
import { resetProgression } from '../progression/service'
import { challengeDatabase } from '../persistence/database'
import { waitForChallengeWrites } from '../persistence/pendingWrites'
import { GameDialog } from './GameDialog'
import { RoomIcon } from './RoomIcon'

type Action = 'saves' | 'statistics' | 'preferences' | 'progression' | 'challenges'
const actionLabels: Record<Action, { label: string; note: string }> = {
  saves: { label: 'Free-play saves', note: 'Unfinished ordinary games on this device.' },
  statistics: { label: 'Game statistics', note: 'Game totals and personal bests.' },
  preferences: { label: 'Your preferences', note: 'Display, sound and equipped accessories.' },
  progression: { label: 'Progression & collections', note: 'Earned achievements, accessories and history.' },
  challenges: { label: 'Daily & journey saves', note: 'Unfinished Daily Table and weekly journey attempts.' },
}

type Props = {
  onSavedGamesCleared: () => void
  onPreferencesReset: () => boolean | Promise<boolean>
}

const actionContent: Record<Action, { title: string; description: string; confirm: string; success: string; failure: string }> = {
  saves: {
    title: 'Clear saved games?',
    description: 'Your free-play resumable games will be removed. Daily Table and weekly journey attempts, statistics, achievements and settings will stay.',
    confirm: 'Clear saved games',
    success: 'Saved games cleared.',
    failure: 'Saved games could not be cleared. Please try again.',
  },
  statistics: {
    title: 'Clear statistics?',
    description: 'Game totals and best results will be reset. Saved games, achievements and settings will stay.',
    confirm: 'Clear statistics',
    success: 'Statistics cleared.',
    failure: 'Statistics could not be cleared. Please try again.',
  },
  preferences: {
    title: 'Reset preferences?',
    description: 'Display and game preferences and collectible equipment will return to their defaults. Saved games, statistics, achievements and ownership of collected accessories will stay.',
    confirm: 'Reset preferences',
    success: 'Preferences reset to their defaults.',
    failure: 'Preferences could not be reset. Please try again.',
  },
  progression: {
    title: 'Reset progression?',
    description: 'Achievements, progression history, challenge results, journey keepsakes, earned accessories and equipped collectibles will be reset. Your existing free appearance choices return. Existing session IDs are retained to prevent the same games earning credit again. Saves, game statistics and free artwork stay. Clearing browser site data removes all local ownership and session IDs.',
    confirm: 'Reset progression',
    success: 'Progression reset. New sessions can earn achievements again.',
    failure: 'Progression could not be reset. Please try again.',
  },
  challenges: {
    title: 'Clear Daily & journey saves?',
    description: 'Unfinished Daily Table and weekly journey attempts will be removed. Completed challenges, journey keepsakes, achievements, ordinary saves and settings will stay.',
    confirm: 'Clear Daily & journey saves',
    success: 'Daily Table and journey saves cleared.',
    failure: 'Daily Table and journey saves could not be cleared. Please try again.',
  },
}

export const LocalDataPanel = ({ onSavedGamesCleared, onPreferencesReset }: Props) => {
  const [action, setAction] = useState<Action | null>(null)
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  const confirm = async () => {
    if (!action || busy) return
    setBusy(true)
    setMessage(null)
    const succeeded = action === 'saves'
      ? await clearAllActiveSaves()
      : action === 'statistics'
        ? await clearAllStatistics()
        : action === 'progression' ? await resetProgression() : action === 'challenges'
          ? await (async () => { try { await waitForChallengeWrites(); await challengeDatabase.clear(); return true } catch { return false } })()
          : await onPreferencesReset()
    setBusy(false)
    setMessage({ text: succeeded ? actionContent[action].success : actionContent[action].failure, failed: !succeeded })
    if (succeeded) {
      if (action === 'saves') onSavedGamesCleared()
      setAction(null)
    }
  }

  return (
    <section aria-labelledby="local-data-title" className="zp-local-data">
      <h2 id="local-data-title"><RoomIcon name="data" />Your data</h2>
      <p className="zp-settings-description">Manage what is stored on this device. Each action asks you to confirm. Offline app files stay available.</p>
      <div className="zp-data-actions">
        {(Object.keys(actionContent) as Action[]).map((key) => (
          <div className="zp-data-action" key={key}><div><strong>{actionLabels[key].label}</strong><p>{actionLabels[key].note}</p></div>
          <button key={key} type="button" onClick={() => { setMessage(null); setAction(key) }} className="zen-game-button">
            {actionContent[key].confirm}
          </button>
          </div>
        ))}
      </div>
      {message && !action ? <p role={message.failed ? 'alert' : 'status'} aria-live={message.failed ? 'assertive' : 'polite'} className="text-base">{message.text}</p> : null}
      {action ? <GameDialog alert title={actionContent[action].title} description={actionContent[action].description} onDismiss={() => { if (!busy) setAction(null) }}>
        {message?.failed ? <p role="alert">{message.text}</p> : null}
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => setAction(null)} className="zen-game-button">Keep data</button>
          <button type="button" disabled={busy} onClick={() => void confirm()} className="zen-game-button">{busy ? 'Please wait' : actionContent[action].confirm}</button>
        </div>
      </GameDialog> : null}
    </section>
  )
}
