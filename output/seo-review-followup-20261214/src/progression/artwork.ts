import manifest from './achievement-artwork.generated.json' with { type: 'json' }

export type EmblemMotif = 'star' | 'compass' | 'card' | 'tiles' | 'numbers' | 'words' | 'pairs' | 'fifteen' | 'noughts' | 'globe' | 'best' | 'table'
type Emblem = { motif: EmblemMotif; mark?: string; enamel: 'green' | 'red' | 'blue' }
const entries: Record<string, Emblem> = {
  'first-finish': { motif: 'star', enamel: 'green' }, 'three-games': { motif: 'compass', enamel: 'blue', mark: 'III' },
  'sudoku-solved': { motif: 'numbers', enamel: 'blue', mark: 'I' }, 'fifteen-three': { motif: 'fifteen', enamel: 'red', mark: 'III' },
  'flags-practice': { motif: 'globe', enamel: 'green', mark: 'I' }, 'daily-first': { motif: 'table', enamel: 'green', mark: 'I' },
  'daily-table-first': { motif: 'table', enamel: 'blue', mark: 'III' }, 'daily-table-ten': { motif: 'table', enamel: 'red', mark: 'X' },
  'solitaire-first': { motif: 'card', enamel: 'green' }, 'mahjong-first': { motif: 'tiles', enamel: 'blue' },
  'pairs-first': { motif: 'pairs', enamel: 'red', mark: 'I' }, 'word-search-first': { motif: 'words', enamel: 'green' },
  'fifteen-first': { motif: 'fifteen', enamel: 'red', mark: 'I' }, 'noughts-round': { motif: 'noughts', enamel: 'blue', mark: 'I' },
  'noughts-computer': { motif: 'noughts', enamel: 'red', mark: 'II' }, 'noughts-draw': { motif: 'noughts', enamel: 'green', mark: '=' },
  'flags-classic': { motif: 'globe', enamel: 'blue', mark: 'II' }, 'flags-reverse': { motif: 'globe', enamel: 'red', mark: 'III' },
  'all-games': { motif: 'compass', enamel: 'green', mark: 'VIII' }, 'four-finishes': { motif: 'star', enamel: 'blue', mark: 'IV' },
  'familiar-pleasure': { motif: 'card', enamel: 'red', mark: 'V' }, 'sudoku-spectrum': { motif: 'numbers', enamel: 'green', mark: 'III' },
  'pairs-collection': { motif: 'pairs', enamel: 'green', mark: 'III' }, 'personal-best-first': { motif: 'best', enamel: 'red', mark: 'I' },
  'personal-best-two': { motif: 'best', enamel: 'blue', mark: 'II' }, 'daily-four-games': { motif: 'table', enamel: 'green', mark: 'IV' },
  'daily-five-dates': { motif: 'table', enamel: 'red', mark: 'V' },
}

export const emblemFor = (reference: string): Emblem => entries[reference.replace(/^achievement\//, '')] ?? { motif: 'star', enamel: 'green' }
type DeliveredArtwork = { file: string; outputHash: string; bytes: number; approved: boolean }
export const artworkUrl = (reference: string): string | null => {
  const asset = (manifest.assets as Record<string, DeliveredArtwork>)[reference]
  return asset?.approved && /^[a-z0-9-]+\.webp$/.test(asset.file) && /^[a-f0-9]{64}$/.test(asset.outputHash) && asset.bytes <= 45000
    ? `/achievements/${asset.file}?v=${asset.outputHash.slice(0, 12)}` : null
}
