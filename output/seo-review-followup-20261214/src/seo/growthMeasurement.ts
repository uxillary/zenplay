import type { GameId } from '../app/gameCatalogue.ts'
import type { Language } from '../i18n/languages.ts'

// Port for a future OWNER-APPROVED aggregate service. Not installed by the app.
// No URLs, search queries, player identifiers, timestamps or gameplay payloads.
export type PublicGrowthEvent =
  | { kind: 'game-launch'; game: GameId; source: 'library' | 'guide' | 'direct'; language: Language }
  | { kind: 'guide-to-game'; game: GameId; language: Language }
  | { kind: 'language-choice'; language: Language }
export type GrowthMeasurement = { record: (event: PublicGrowthEvent) => void }
export const disabledGrowthMeasurement: GrowthMeasurement = { record: () => {} }
