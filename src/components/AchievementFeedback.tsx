import { useEffect, useState } from 'react'
import { achievements } from '../progression/catalogue'
import { subscribeProgression } from '../progression/service'

export const AchievementFeedback = () => {
  const [queue, setQueue] = useState<string[]>([])
  const [unavailable, setUnavailable] = useState(false)
  const [paused, setPaused] = useState(false)
  const [canShow, setCanShow] = useState(false)
  const current = achievements.find(achievement => achievement.id === queue[0])

  useEffect(() => subscribeProgression(notification => {
    if (notification.type === 'reset') { setQueue([]); setUnavailable(false) }
    else if (notification.type === 'unavailable') setUnavailable(true)
    else setQueue(previous => [...new Set([...previous, ...notification.ids])])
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
        <span className="zp-achievement__mark" aria-hidden="true">✓</span>
        <div className="zp-achievement__copy"><p className="zp-achievement__eyebrow">Achievement unlocked</p><p className="zp-achievement__title">{current.title}</p><p>{current.description}</p></div>
        <button type="button" aria-label="Dismiss achievement" onClick={() => { setQueue(previous => previous.slice(1)); setPaused(false) }}>×</button>
      </section> : null}
    </div>
    {canShow && unavailable ? <div className="zp-achievement zp-achievement--notice">
      <p role="status">Achievements couldn’t be saved on this device. You can keep playing.</p>
      <button type="button" aria-label="Dismiss progression notice" onClick={() => setUnavailable(false)}>×</button>
    </div> : null}
  </div>
}
