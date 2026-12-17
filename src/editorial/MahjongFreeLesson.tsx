import { useState } from 'react'
import { getMahjongTilePosition, isMahjongTileFree } from '../games/mahjong/model/engine'
import { practiceMahjongTiles } from './logicPractice'
import './logicPractice.css'

export const MahjongFreeLesson = () => {
  const [left, setLeft] = useState(true), [right, setRight] = useState(true), [above, setAbove] = useState(false)
  const tiles = practiceMahjongTiles(left, right, above), free = isMahjongTileFree(tiles[0], tiles)
  return <div className="zp-logic-practice zp-mahjong-practice" role="group" aria-label="Mahjong free-tile practice">
    <p><strong>Can the Target tile move?</strong> Change the neighbours to test the two checks.</p>
    <figure><div className="zp-mahjong-schematic" aria-hidden="true">{tiles.map(tile => {
      const position = getMahjongTilePosition(tile)
      return <span key={tile.id} data-target={tile.id === 'target' ? true : undefined} data-free={tile.id === 'target' && free ? true : undefined} style={{ left: `${position.x / 3.4 * 100}%`, top: `${(position.y + .4) / 1.8 * 100}%`, zIndex: tile.z + 1 }}><strong>{tile.id === 'target' ? 'Target' : tile.id === 'above' ? 'Above' : tile.id === 'left' ? 'Left' : 'Right'}</strong><span>{tile.id === 'target' ? '● ● ●' : tile.id === 'above' ? 'E' : tile.id === 'left' ? '●' : '● ●'}</span></span>
    })}</div><figcaption>Schematic of one tile and its blockers. A raised tile shifts slightly right and overlaps the Target.</figcaption></figure>
    <div className="zp-logic-controls">{([{ label: 'Left neighbour', checked: left, change: setLeft }, { label: 'Right neighbour', checked: right, change: setRight }, { label: 'Tile above', checked: above, change: setAbove }]).map(control => <label key={control.label}><input type="checkbox" checked={control.checked} onChange={event => control.change(event.target.checked)} />{control.label}</label>)}</div>
    <p role="status" aria-live="polite" aria-atomic="true"><strong>{free ? 'Target is free.' : 'Target is blocked.'}</strong> {above ? 'A higher tile covers it. An open side cannot override that cover.' : left && right ? 'Both left and right sides are occupied. Remove either side neighbour in this example.' : 'Nothing covers it and at least one side is open. Its matching partner must also be free.'}</p>
    <button type="button" className="zen-game-button" onClick={() => { setLeft(true); setRight(true); setAbove(false) }}>Reset tile example</button>
    <p>These switches remove or restore schematic blockers for learning. They do not make moves or remove pairs in your saved Mahjong game.</p>
  </div>
}
