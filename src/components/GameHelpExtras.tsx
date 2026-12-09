import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useGameHelp } from './gameHelpContext'

// Keep game-owned statistics in the shared Help without moving the game itself.
export const GameHelpExtras = ({ children }: { children: ReactNode }) => {
  const { isOpen, target } = useGameHelp()
  return isOpen && target ? createPortal(<div className="space-y-3">{children}</div>, target) : null
}
