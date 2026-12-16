import { createContext } from 'react'
import { classicArtwork } from './artworkPack'

// Presentation context only: independent of card identity, preferences and saved hands.
export const ArtworkContext = createContext(classicArtwork)
