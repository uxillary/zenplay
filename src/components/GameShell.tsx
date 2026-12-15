import { useRef, useState, type ReactNode } from 'react'
import { shouldHandleLinkClick } from '../app/navigation'
import { GameHelpContext } from './gameHelpContext'
import { GameDialog } from './GameDialog'
import { GameIcon } from './GameIcon'

export const GameShell = ({ title, onBack, children, help, onPreferences, backLabel = 'Back to Games', backHref = '/' }: {
  title: string; onBack?: () => void; children: ReactNode; help: ReactNode; onPreferences?: () => void; backLabel?: string; backHref?: string
}) => {
  const details = useRef<HTMLDetailsElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [target, setTarget] = useState<HTMLDivElement | null>(null)
  const closeHelp = () => {
    if (details.current) {
      details.current.open = false
      details.current.querySelector('summary')?.focus()
    }
  }
  const preferencesIcon = <GameIcon name="settings" />
  const helpContent = <>
    {help}
    <div ref={setTarget} />
    {onBack ? <button type="button" onClick={closeHelp} className="zen-game-button">Close Help</button> : null}
  </>
  return <GameHelpContext.Provider value={{ isOpen, target }}>
  <section className="zen-game-shell">
    <header className="zen-game-shell__header">
      <a href={backHref} onClick={onBack ? (event) => {
        if (shouldHandleLinkClick(event)) { event.preventDefault(); onBack() }
      } : undefined} className="zen-game-button zen-game-button--back" aria-label={backLabel} title={backLabel}><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg><span>{backLabel === 'Back to Games' ? 'Games' : backLabel === 'Back to journey' ? 'Journey' : 'Daily Table'}</span></a>
      <h1 data-screen-heading tabIndex={-1} className="zen-game-title">{title}</h1>
      <details ref={details} className="zen-game-help" onToggle={event => { if (event.target === event.currentTarget) setIsOpen(event.currentTarget.open) }} onKeyDown={event => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); closeHelp() }
      }}>
        <summary className="zen-game-button" aria-label="Help & rules"><span aria-hidden="true" className="zen-help-icon">?</span><span>Help<span className="zen-workspace-label"> &amp; rules</span></span></summary>
        <div className="zen-game-help__content" id="how-to-play">
        {isOpen ? <GameDialog id="game-help-dialog" title="Help & rules" onDismiss={closeHelp} returnFocusSelector=".zen-game-help summary" focusHeading>{helpContent}</GameDialog> : helpContent}
        </div>
      </details>
      {onPreferences ? <button type="button" className="zen-game-button zen-workspace-preferences" aria-label="Display and accessibility preferences" title="Accessibility preferences" aria-haspopup="dialog" onClick={onPreferences}>{preferencesIcon}<span className="zen-workspace-label">Display</span></button>
        : <a href="/settings/" className="zen-game-button zen-workspace-preferences" aria-label="Display and accessibility preferences" title="Accessibility preferences">{preferencesIcon}<span className="zen-workspace-label">Display</span></a>}
    </header>
    {children}
  </section>
  </GameHelpContext.Provider>
}
