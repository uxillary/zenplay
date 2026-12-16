import { gameCatalogue, type GameId } from '../app/gameCatalogue'

export const GameStamp = ({ gameId }: { gameId: GameId }) => <span className="zp-game-stamp" aria-hidden="true"><img src={gameCatalogue.find(game => game.id === gameId)!.identity.icons.apple} alt="" width="64" height="64" loading="lazy" /></span>
