// Disposable browser evidence only. Never imported by the product.
import { emptyProgression, applyGameplayEvent } from '../src/progression/model.ts'
import { dailyDefinitions } from '../src/daily/catalogue.ts'
import { generateDailyState } from '../src/daily/generation.ts'
import { createInitialState } from '../src/games/solitaire/model/deal.ts'
import { createSudokuState } from '../src/games/sudoku/model/engine.ts'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

export const visualFixture = () => {
  let record=emptyProgression('zp07e-disposable-player','2026-12-10T10:00:00Z')
  const event=(value,date='2026-12-11T10:00:00Z')=>{record=applyGameplayEvent(record,value,date).record}
  for(const gameId of ['solitaire','sudoku','pairs','word-search','fifteen','mahjong','noughts-crosses','flags'])event({type:'game-started',gameId,sessionId:`opened-${gameId}`,context:{}})
  event({type:'game-completed',gameId:'solitaire',sessionId:'won-hand',outcome:'won',moves:100})
  event({type:'game-completed',gameId:'sudoku',sessionId:'solved-sudoku',outcome:'solved',difficulty:'easy',puzzleId:'easy-1'})
  event({type:'game-completed',gameId:'pairs',sessionId:'matched-pairs',outcome:'won',boardSize:'easy',turns:12})
  event({type:'game-completed',gameId:'mahjong',sessionId:'cleared-mahjong',outcome:'won',layout:'turtle',moves:72})
  event({type:'game-completed',gameId:'fifteen',sessionId:'fifteen-first',outcome:'solved',moves:35},'2026-12-12T10:00:00Z')
  event({type:'game-completed',gameId:'fifteen',sessionId:'fifteen-better',outcome:'solved',moves:25},'2026-12-13T10:00:00Z')
  event({type:'game-completed',gameId:'flags',sessionId:'flags-scored',outcome:'completed',mode:'classic',region:'all',correct:0,questions:10},'2026-12-13T11:00:00Z')
  event({type:'game-completed',gameId:'flags',sessionId:'flags-practice',outcome:'completed',mode:'practice',region:'all',learned:10,additionalAttempts:3},'2026-12-13T12:00:00Z')
  event({type:'game-completed',gameId:'noughts-crosses',sessionId:'computer-round',outcome:'lost',mode:'computer',difficulty:'easy',winner:'O',moves:6},'2026-12-13T13:00:00Z')
  for(const date of ['2026-12-10','2026-12-14'])for(const definition of dailyDefinitions(date).slice(0,date.endsWith('10')?3:2)) {
    const result=definition.gameId==='sudoku'?{gameId:'sudoku',outcome:'solved',difficulty:definition.difficulty,puzzleId:definition.contentId}:definition.gameId==='word-search'?{gameId:'word-search',outcome:'solved',puzzleId:definition.contentId,theme:'Garden',wordsFound:6}:definition.gameId==='pairs'?{gameId:'pairs',outcome:'won',boardSize:definition.difficulty,turns:12}:{gameId:'fifteen',outcome:'solved',moves:30}
    event({type:'game-completed',sessionId:definition.id,...result,challenge:definition},`${date}T14:00:00Z`)
  }
  record.equipment['solitaire-back']={rewardId:'laurel-back',equippedAt:'2026-12-14T11:00:00Z'}
  record.equipment['puzzle-paper']={rewardId:'botanical-paper',equippedAt:'2026-12-14T11:00:00Z'}
  const now='2026-12-14T11:00:00Z'
  const solitaire={schemaVersion:1,gameId:'solitaire',sessionId:'saved-hand',createdAt:now,updatedAt:now,state:{gameState:createInitialState(),drawMode:'one'}}
  const sudoku={schemaVersion:1,gameId:'sudoku',sessionId:'saved-sudoku',createdAt:now,updatedAt:now,state:createSudokuState('hard-1')}
  const definition=dailyDefinitions('2026-12-14')[2]
  const challenge={schemaVersion:1,gameId:definition.gameId,sessionId:'saved-challenge',createdAt:now,updatedAt:now,state:generateDailyState(definition),definition}
  return {record,solitaire,sudoku,challenge,settings:serializeSettings({...defaultSettings,reducedMotion:true,solitaireCollection:'heritage'}),room:{version:1,favourites:['solitaire','mahjong','sudoku'],recent:['sudoku','solitaire','mahjong']}}
}
