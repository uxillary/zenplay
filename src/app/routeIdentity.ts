import { gameCatalogue } from './gameCatalogue.ts'
import { rootIdentity } from './applicationIdentity.ts'

export const identityForNavigation = (navigation: { screen: string; gameId: string | null }) =>
  (navigation.screen === 'game' ? gameCatalogue.find(game => game.id === navigation.gameId)?.identity : null) ?? rootIdentity
