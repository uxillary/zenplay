import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { GameIcon } from './GameIcon'

type Props = {
  title: string
  description?: string
  alert?: boolean
  onDismiss?: () => void
  focusHeading?: boolean
  open?: boolean
  completion?: boolean
  id?: string
  returnFocusSelector?: string
  children: ReactNode
}

// Native modal isolation covers pointer, touch, keyboard and assistive technology.
// Keep the board mounted and return focus to the actual invoking control.
export const GameDialog = ({ title, description, alert = false, onDismiss, focusHeading = false, open = true, completion = false, id = 'game-dialog', returnFocusSelector, children }: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Stable across the prerender shell and the lazy client boundary.
  const titleId = `${id}-title`
  const descriptionId = `${id}-description`

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !open) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    dialog.showModal()
    dialog.querySelector<HTMLElement>(focusHeading ? '[data-game-dialog-heading]' : 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled])')?.focus()
    return () => {
      dialog.close()
      const target = returnFocusSelector ? document.querySelector<HTMLElement>(returnFocusSelector) : previous
      if (target?.isConnected) target.focus()
    }
  }, [focusHeading, open, returnFocusSelector])

  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    event.stopPropagation()
    if (event.key === 'Escape' && onDismiss) {
      event.preventDefault(); onDismiss(); return
    }
    if (event.key !== 'Tab') return
    const controls = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter(control => control.getClientRects().length > 0)
    const first = controls[0], last = controls.at(-1)
    if (!first || !last) return
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current?.querySelector('[data-game-dialog-heading]'))) {
      event.preventDefault(); last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault(); first.focus()
    }
  }

  return <dialog ref={dialogRef} role={open ? (alert ? 'alertdialog' : 'dialog') : undefined} aria-modal="true"
    aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
    className={`zen-dialog space-y-4 ${completion ? 'zen-dialog--completion' : ''}`}
    onKeyDown={handleKeyDown} onCancel={event => { event.preventDefault(); onDismiss?.() }}>
    {completion ? <div className="zen-completion-mark" aria-hidden="true"><GameIcon name="check" /></div> : null}
    <h2 id={titleId} data-game-dialog-heading tabIndex={-1}>{title}</h2>
    {description ? <p id={descriptionId} className="zen-dialog-description">{description}</p> : null}
    {children}
  </dialog>
}
