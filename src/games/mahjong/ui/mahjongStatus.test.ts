import test from 'node:test'
import assert from 'node:assert/strict'
import { getMahjongAvailableMatchLabel, getMahjongHintMessage, getMahjongPairCountLabel, getMahjongSelectionMessage } from './mahjongStatus.ts'
import type { MahjongTile } from '../model/types.ts'

test('Mahjong matched-pair count uses clear singular and plural wording', () => {
  assert.equal(getMahjongPairCountLabel(0), '0 pairs matched')
  assert.equal(getMahjongPairCountLabel(1), '1 pair matched')
  assert.equal(getMahjongPairCountLabel(2), '2 pairs matched')
  assert.equal(getMahjongAvailableMatchLabel(1), '1 available match')
  assert.equal(getMahjongAvailableMatchLabel(2), '2 available matches')
})

const tile = (id: string, x: number, extra: Partial<MahjongTile> = {}): MahjongTile => ({ id,x,y:0,z:0,family:'dots',value:1,matchKey:'dots-1',removed:false,...extra })
test('Mahjong selection distinguishes a free partner from removed or covered partners', () => {
  const first=tile('a',0),other=tile('b',3)
  assert.match(getMahjongSelectionMessage(first,[first,other]), /Choose a matching free tile/)
  assert.match(getMahjongSelectionMessage(first,[first,{...other,removed:true}]), /No matching tile is free yet/)
  assert.match(getMahjongSelectionMessage(first,[first,other,tile('cover',3,{z:1,matchKey:'dots-2'})]), /No matching tile is free yet/)
})
test('Mahjong bonus-family feedback explains unlike flowers and seasons without changing matching', () => {
  for(const family of ['flowers','seasons'] as const) {
    const first=tile('a',0,{family,matchKey:family,value:family==='flowers'?'plum':'spring'})
    const other=tile('b',3,{family,matchKey:family,value:family==='flowers'?'orchid':'summer'})
    assert.match(getMahjongSelectionMessage(first,[first,other]),/Any other free/)
    assert.match(getMahjongHintMessage([first,other]), / and .* make a pair/)
  }
  assert.equal(getMahjongHintMessage([tile('a',0),tile('b',3)]),'Hint: match the two highlighted One Circle tiles.')
})
