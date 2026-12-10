import { useEffect, useRef, useState } from 'react'
import { achievements } from '../progression/catalogue'
import { subscribeProgression } from '../progression/service'
import { AchievementEmblem } from './AchievementEmblem'
import { shouldHandleLinkClick } from '../app/navigation'
import { rewards } from '../rewards/catalogue'
import { RewardPreview } from './RewardPreview'

export const AchievementFeedback = ({ onCabinet, onCollections }: { onCabinet?: () => void; onCollections?: () => void }) => {
  const [queue, setQueue] = useState<{ ids: string[]; rewardIds: string[] }[]>([])
  const seen = useRef(new Set<string>())
  const [unavailable, setUnavailable] = useState(false)
  const [paused, setPaused] = useState(false)
  const [canShow, setCanShow] = useState(false)
  const current = achievements.find(achievement => achievement.id === queue[0]?.ids[0])
  const reward = rewards.find(reward => reward.id === queue[0]?.rewardIds[0])

  useEffect(() => subscribeProgression(notification => {
    if (notification.type === 'reset') { setQueue([]); seen.current.clear(); setUnavailable(false) }
    else if (notification.type === 'unavailable') setUnavailable(true)
    else if (notification.type === 'unlocked') {
      const ids = notification.ids.filter(id => !seen.current.has(id))
      for (const id of ids) seen.current.add(id)
      const rewardIds = notification.rewardIds.filter(id => !seen.current.has(`reward/${id}`))
      for (const id of rewardIds) seen.current.add(`reward/${id}`)
      if (ids.length || rewardIds.length) setQueue(previous => [...previous, { ids, rewardIds }])
    }
  }), [])

  useEffect(() => {
    // Never put a notification behind an inert modal or interrupt its focus.
    const update = () => setCanShow(!document.hidden && !document.querySelector('dialog[open]'))
    const observer = new MutationObserver(update)
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] })
    document.addEventListener('visibilitychange', update)
    update()
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update) }
  }, [])

  useEffect(() => {
    if ((!current && !reward) || paused || !canShow) return
    const timer = window.setTimeout(() => setQueue(previous => previous.slice(1)), 8000)
    return () => window.clearTimeout(timer)
  }, [canShow, current, reward, paused])

  return <div className="zp-achievement-layer">
    <div role="status" aria-live="polite" aria-atomic="true">
      {canShow && (current || reward) ? <section className="zp-achievement" aria-label={reward ? 'Accomplishment and collection' : 'Achievement unlocked'}
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
        {current ? <AchievementEmblem key={current.id} reference={current.artworkRef!} earned /> : null}
        <div className="zp-achievement__copy"><p className="zp-achievement__eyebrow">{reward ? 'A new addition to your collection' : 'Achievement unlocked'}</p><p className="zp-achievement__title">{current?.title ?? reward!.name}</p><p>{current?.description ?? 'A little character, earned through your games.'}</p>{queue[0].ids.length > 1 ? <p className="zp-achievement__additional">And {queue[0].ids.length - 1} more emblems.</p> : null}{reward ? <><RewardPreview reward={reward} compact /><p className="zp-achievement__additional">{reward.name}{queue[0].rewardIds.length > 1 ? ` and ${queue[0].rewardIds.length - 1} more accessories` : ''} · yours to equip.</p><a href="/collections/" onClick={event => { if (onCollections && shouldHandleLinkClick(event)) { event.preventDefault(); setQueue([]); setPaused(false); onCollections() } }}>View collections</a></> : null}{current ? <a href="/achievements/" onClick={event => { if (onCabinet && shouldHandleLinkClick(event)) { event.preventDefault(); setQueue([]); setPaused(false); onCabinet() } }}>View cabinet</a> : null}</div>
        <button type="button" aria-label="Dismiss achievement" onClick={() => { setQueue(previous => previous.slice(1)); setPaused(false) }}>×</button>
      </section> : null}
    </div>
    {canShow && unavailable ? <div className="zp-achievement zp-achievement--notice">
      <p role="status">Achievements couldn’t be saved on this device. You can keep playing.</p>
      <button type="button" aria-label="Dismiss progression notice" onClick={() => setUnavailable(false)}>×</button>
    </div> : null}
  </div>
}
