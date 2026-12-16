import { createContext, useContext } from 'react'

export const GameHelpContext = createContext<{ isOpen: boolean; target: HTMLDivElement | null }>({ isOpen: false, target: null })

export const useGameHelp = () => useContext(GameHelpContext)
