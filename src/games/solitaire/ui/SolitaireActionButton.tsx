import { useRef, type ButtonHTMLAttributes } from 'react'
import { crossedDragThreshold } from './dragGesture'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & { onClick: () => void }

// Touch actions fire on a completed tap, independent of a browser's delayed or
// suppressed compatibility mouse click after card dragging. Keyboard stays native.
export const SolitaireActionButton = ({ onClick, children, ...props }: Props) => {
  const start = useRef<{ x: number; y: number } | null>(null)
  const handledTouch = useRef(-Infinity)
  return <button {...props} type="button"
    onPointerDown={event => {
      if (event.pointerType === 'touch') start.current = { x: event.clientX, y: event.clientY }
      else handledTouch.current = -Infinity
    }}
    onPointerCancel={() => { start.current = null }}
    onTouchEnd={event => event.preventDefault()}
    onPointerUp={event => {
      const point = start.current
      start.current = null
      if (event.pointerType !== 'touch' || !point || crossedDragThreshold(point.x, point.y, event.clientX, event.clientY)) return
      event.preventDefault()
      handledTouch.current = performance.now()
      event.currentTarget.focus()
      onClick()
    }}
    onClick={event => {
      if (event.detail && performance.now() - handledTouch.current < 500) return
      onClick()
    }}
  >{children}</button>
}
