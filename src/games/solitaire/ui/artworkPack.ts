// Presentation-only contract. A pack never supplies card IDs, moves or save data.
export type SolitaireArtworkPack = {
  courtRoot: string
  courtFormat: 'svg' | 'webp' | 'png'
  // An explicit list makes partially delivered packs safe. Omit for the complete Classic pack.
  available?: readonly string[]
  artOnly?: boolean
  revision?: string
}

export const classicArtwork: SolitaireArtworkPack = {
  courtRoot: '/cards/english-pattern',
  courtFormat: 'svg',
}
