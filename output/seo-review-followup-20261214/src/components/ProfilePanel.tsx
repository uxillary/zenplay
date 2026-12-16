import { shouldHandleLinkClick } from '../app/navigation'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { GameDefinition } from '../app/gameRegistry'
import { readStatistics } from '../persistence/statistics'
import {
  createLocalProfile,
  deleteLocalProfile,
  editLocalProfile,
  loadLocalProfile,
  ProfileValidationError,
  type LocalProfile,
} from '../lib/localProfile'
import { GameDialog } from './GameDialog'
import { AccountPanel } from './AccountPanel'
import { ProfileAppearance } from './ProfileAppearance'
import { ProfileKeepsakes } from '../stars/ProfileKeepsakes'
import { starPilot } from '../stars/useProfileStars'
import './profile-page.css'
import { CollectionHub } from '../profile/CollectionHub'
import { ShowcaseControls } from '../profile/ShowcaseControls'
import { useProfileInventory } from '../profile/useProfileInventory'
import '../profile/profile-hub.css'

type Props = { games: readonly GameDefinition[]; onOpenSupport: () => void }

export const ProfilePanel = ({ games, onOpenSupport }: Props) => {
  const inventory = useProfileInventory()
  const [profile, setProfile] = useState<LocalProfile | null>(() => loadLocalProfile())
  const [gameCompletions, setGameCompletions] = useState<Record<string, number> | null>(null)
  const [editing, setEditing] = useState(false)
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '')
  const [favouriteGameId, setFavouriteGameId] = useState(profile?.favouriteGameId ?? '')
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const createButtonRef = useRef<HTMLButtonElement>(null)
  const summaryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    void Promise.all(games.map(async (game) => [game.id, (await readStatistics(game.id)).gamesCompleted] as const))
      .then((entries) => { if (active) setGameCompletions(Object.fromEntries(entries)) })
    return () => { active = false }
  }, [games])

  const focusWhenReady = (target: 'create' | 'summary') => {
    window.requestAnimationFrame(() => {
      const element = target === 'summary' ? document.querySelector<HTMLElement>('.zp-hub-identity') : target === 'create' ? createButtonRef.current : summaryRef.current
      element?.focus()
    })
  }

  const startEditing = () => {
    setDisplayName(profile?.displayName ?? '')
    setFavouriteGameId(profile?.favouriteGameId ?? '')
    setError('')
    setStatus('')
    setEditing(true)
    window.requestAnimationFrame(() => document.getElementById('profile-display-name')?.focus())
  }

  const cancelEditing = () => {
    setError('')
    setEditing(false)
    focusWhenReady(profile ? 'summary' : 'create')
  }

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setStatus('')
    try {
      const input = { displayName, favouriteGameId: favouriteGameId || null }
      const saved = profile ? editLocalProfile(profile, input) : createLocalProfile(input)
      if (!saved) {
        setError('Your profile could not be saved on this device. Check your device storage and try again.')
        return
      }
      setProfile(saved)
      setEditing(false)
      setStatus(profile ? 'Profile updated.' : 'Profile created on this device.')
      focusWhenReady('summary')
    } catch (cause) {
      setError(cause instanceof ProfileValidationError ? cause.message : 'Your profile could not be saved. Please try again.')
    }
  }

  const removeProfile = () => {
    if (!deleteLocalProfile()) {
      setError('Your profile could not be removed from this device. Please try again.')
      setConfirmDelete(false)
      return
    }
    setProfile(null)
    setEditing(false)
    setDisplayName('')
    setFavouriteGameId('')
    setError('')
    setStatus('Local profile removed. Your game saves and settings are unchanged.')
    setConfirmDelete(false)
    focusWhenReady('create')
  }

  const favouriteGame = games.find((game) => game.id === profile?.favouriteGameId)

  return (
    <section className="zp-profile-page zp-profile-page--stars zp-profile-page--hub" aria-labelledby="profile-title">
      <header className="zp-profile-page-heading"><div><p>Your quiet corner</p><h1 id="profile-title" data-screen-heading tabIndex={-1}>Profile</h1><span>A home for everything you collect.</span></div><a href="#profile-showcase">Preview your showcase →</a></header>
      {import.meta.env.DEV && import.meta.env.VITE_PROFILE_HUB_PREVIEW === 'true' && ['127.0.0.1', 'localhost'].includes(location.hostname) ? <p className="zp-hub-demo-label">Local collection demo · simulated purchases · no real money. Public links work only while this local demo runs.</p> : null}
      <div className="zp-profile-layout">
      <div className="zp-profile-primary"><CollectionHub name={profile?.displayName} onEdit={startEditing} inventory={inventory} /><ShowcaseControls name={profile?.displayName} inventory={inventory} /><div id="profile-star-studio"><ProfileAppearance hideIdentity name={profile?.displayName} favouriteGame={favouriteGame?.name} completions={gameCompletions ? Object.values(gameCompletions).reduce((sum, count) => sum + count, 0) : null} onEditProfile={startEditing} /></div><ProfileKeepsakes /></div>
      <aside id="profile-private" tabIndex={-1} className="zp-profile-tools" aria-label="Private profile and account settings">
      {!editing ? <div className="zp-profile-account-card"><AccountPanel localProfile={profile} games={games} /></div> : null}

      {status ? <p role="status" aria-live="polite">{status}</p> : null}
      {error ? <p id="profile-error" role="alert" className="rounded-lg border border-amber-700 p-3">{error}</p> : null}

      {!profile && !editing ? (
        <div className="space-y-4">
          <button ref={createButtonRef} type="button" onClick={startEditing} className="zen-game-button">Add a local name</button>
        </div>
      ) : null}

      {profile && !editing ? (
        <div ref={summaryRef} tabIndex={-1} className="zp-profile-local-card space-y-4 rounded-xl border border-zinc-400/70 p-4">
          <h2 className="text-xl font-semibold">{starPilot ? 'Your local details' : profile.displayName}</h2>
          <details><summary className="cursor-pointer py-3 font-semibold">Local profile details</summary><dl className="space-y-2">
            <div><dt className="font-semibold">Favourite game</dt><dd>{profile.favouriteGameId ? favouriteGame?.name ?? 'A game that is no longer available' : 'Not set'}</dd></div>
            <div><dt className="font-semibold">Profile visibility</dt><dd>Private on this device</dd></div>
            <div><dt className="font-semibold">Profile created on this device</dt><dd><time dateTime={profile.createdAt}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'long' }).format(new Date(profile.createdAt))}</time></dd></div>
          </dl></details>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={startEditing} className="zen-game-button">Edit profile</button>
            <button type="button" onClick={() => { setError(''); setConfirmDelete(true) }} className="zen-game-button border border-red-700">Remove local profile</button>
          </div>
        </div>
      ) : null}

      {profile && !editing ? (
        <details className="space-y-3 rounded-xl border border-[var(--zp-border)] p-4">
          <summary className="cursor-pointer py-2 font-semibold">Game records on this device</summary>
          <p>These are completions recorded in this device’s game statistics.</p>
          {gameCompletions === null ? <p role="status">Loading local statistics…</p> : (() => {
            const completedGames = games.filter((game) => (gameCompletions[game.id] ?? 0) > 0)
            const total = Object.values(gameCompletions).reduce((sum, count) => sum + count, 0)
            return total > 0 ? (
              <>
                <p className="font-semibold">{total.toLocaleString()} game {total === 1 ? 'completion' : 'completions'} recorded on this device</p>
                <ul className="list-disc space-y-1 pl-6">
                  {completedGames.map((game) => <li key={game.id}>{gameCompletions[game.id].toLocaleString()} {game.name} {gameCompletions[game.id] === 1 ? 'completion' : 'completions'}</li>)}
                </ul>
              </>
            ) : <p>No local completions recorded yet.</p>
          })()}
        </details>
      ) : null}


      {!editing ? <details className="space-y-3 border-t border-[var(--zp-border)] pt-4">
        <summary className="cursor-pointer py-3 font-semibold">Optional support</summary>
        <p>ZenPlay is free and ad-free. Preview optional one-time support; live payments are not available.</p>
        <a href="/support/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpenSupport() } }} className="zen-game-button">See the support experience preview</a>
      </details> : null}

      {editing ? (
        <form className="space-y-4" onSubmit={saveProfile} aria-describedby={error ? 'profile-error' : undefined}>
          <div className="space-y-2">
            <label htmlFor="profile-display-name" className="block font-semibold">Display name</label>
            <input
              id="profile-display-name"
              name="displayName"
              autoComplete="nickname"
              required
              minLength={2}
              maxLength={32}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className="w-full rounded-lg border border-current bg-transparent p-3"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'profile-error profile-name-help' : 'profile-name-help'}
            />
            <p id="profile-name-help" className="text-sm">Use 2 to 32 characters. This name is only stored on this device.</p>
          </div>
          <div className="space-y-2">
            <label htmlFor="profile-favourite-game" className="block font-semibold">Favourite game (optional)</label>
            <select
              id="profile-favourite-game"
              name="favouriteGameId"
              value={favouriteGameId}
              onChange={(event) => setFavouriteGameId(event.target.value)}
              className="w-full rounded-lg border border-current bg-transparent p-3"
            >
              <option value="">No favourite selected</option>
              {favouriteGameId && !games.some((game) => game.id === favouriteGameId) ? <option value={favouriteGameId}>Unavailable game</option> : null}
              {games.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
            </select>
          </div>
          <p className="text-base">Your profile is private and stored locally. It does not affect game saves or settings.</p>
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="zen-game-button zen-game-button--primary">Save profile</button>
            <button type="button" onClick={cancelEditing} className="zen-game-button">Cancel</button>
          </div>
        </form>
      ) : null}

      </aside>
      </div>
      {confirmDelete ? <GameDialog
        alert
        title="Remove local profile?"
        description="This removes only the profile stored on this device. Your game saves, statistics, settings and any separate online account profile are unchanged."
        onDismiss={() => setConfirmDelete(false)}
      >
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={removeProfile} className="zen-game-button border border-red-700">Remove profile</button>
          <button type="button" onClick={() => setConfirmDelete(false)} className="zen-game-button">Keep profile</button>
        </div>
      </GameDialog> : null}
    </section>
  )
}
