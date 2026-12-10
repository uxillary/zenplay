import { useEffect, useRef, useState } from 'react'
import { achievements } from '../progression/catalogue'
import { subscribeProgression } from '../progression/service'
import { AchievementEmblem } from './AchievementEmblem'
import { shouldHandleLinkClick } from '../app/navigation'

export const AchievementFeedback = ({ onCabinet }: { onCabinet?: () => void }) => {
  const [queue, setQueue] = useState<string[][]>([])
  const seen = useRef(new Set<string>())
  const [unavailable, setUnavailable] = useState(false)
  const [paused, setPaused] = useState(false)
  const [canShow, setCanShow] = useState(false)
  const current = achievements.find(achievement => achievement.id === queue[0]?.[0])

  useEffect(() => subscribeProgression(notification => {
    if (notification.type === 'reset') { setQueue([]); seen.current.clear(); setUnavailable(false) }
    else if (notification.type === 'unavailable') setUnavailable(true)
    else {
      const ids = notification.ids.filter(id => !seen.current.has(id))
      for (const id of ids) seen.current.add(id)
      if (ids.length) setQueue(previous => [...previous, ids])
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
    if (!current || paused || !canShow) return
    const timer = window.setTimeout(() => setQueue(previous => previous.slice(1)), 8000)
    return () => window.clearTimeout(timer)
  }, [canShow, current, paused])

  return <div className="zp-achievement-layer">
    <div role="status" aria-live="polite" aria-atomic="true">
      {canShow && current ? <section className="zp-achievement" aria-label="Achievement unlocked"
        onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) }}>
        <AchievementEmblem key={current.id} reference={current.artworkRef!} earned />
        <div className="zp-achievement__copy"><p className="zp-achievement__eyebrow">{queue[0].length > 1 ? `${queue[0].length} emblems collected` : 'Achievement unlocked'}</p><p className="zp-achievement__title">{current.title}</p><p>{current.description}</p>{queue[0].length > 1 ? <p className="zp-achievement__additional">And {queue[0].length - 1} more for your collection.</p> : null}<a href="/achievements/" onClick={event => { if (onCabinet && shouldHandleLinkClick(event)) { event.preventDefault(); setQueue([]); onCabinet() } }}>View cabinet</a></div>
        <button type="button" aria-label="Dismiss achievement" onClick={() => { setQueue(previous => previous.slice(1)); setPaused(false) }}>×</button>
      </section> : null}
    </div>
    {canShow && unavailable ? <div className="zp-achievement zp-achievement--notice">
      <p role="status">Achievements couldn’t be saved on this device. You can keep playing.</p>
      <button type="button" aria-label="Dismiss progression notice" onClick={() => setUnavailable(false)}>×</button>
    </div> : null}
  </div>
}
