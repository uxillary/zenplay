import { emblemName } from '../progression/presentation'
import { AchievementEmblem } from '../components/AchievementEmblem'
import { useProfileKeepsake } from './useProfileKeepsake'

export const ProfileKeepsakes = () => {
  const { earned, selected, choose, message, status } = useProfileKeepsake()
  return <section className="zp-profile-keepsakes" aria-labelledby="profile-keepsakes-title">
    <p className="zp-stars-eyebrow">Made by playing</p><h2 id="profile-keepsakes-title">Your own little story.</h2>
    <p>Earned emblems and memories from your games. Always free, separate from your star collection.</p>
    {status === 'loading' ? <p>Opening your keepsakes…</p> : status === 'unavailable' ? <p>Your keepsakes could not be read. Your collection has not been changed.</p> : earned.length ? <><label className="zp-stars-emblem-choice">Show an earned emblem on my profile<select data-profile-keepsake value={selected?.id ?? ''} onChange={event => choose(event.target.value || null)}><option value="">No emblem</option>{earned.map(item => <option key={item.id} value={item.id}>{emblemName(item.id, item.title)}</option>)}</select></label><div className="zp-profile-keepsake-tray">{(selected ? [selected, ...earned.filter(item => item.id !== selected.id)] : earned).slice(0, 3).map(item => <button type="button" aria-pressed={selected?.id === item.id} key={item.id} onClick={() => choose(selected?.id === item.id ? null : item.id)}><AchievementEmblem reference={item.artworkRef ?? `achievement/${item.id}`} earned /><span>{emblemName(item.id, item.title)}</span><small>{selected?.id === item.id ? 'On your profile' : 'Choose emblem'}</small></button>)}</div></> : <p>Your first finished game begins the story. There is no daily streak to protect.</p>}
    {message ? <p role="status">{message}</p> : null}
    <div className="zp-stars-account-actions"><a href="/achievements/">Your Achievement Cabinet →</a><a href="/journal/">Your Playing Journal →</a></div>
  </section>
}
