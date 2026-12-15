import { useState } from 'react'
import { freecellMoveCapacity } from './freecellMoveCapacity'
import './capacityLesson.css'

export const FreeCellCapacityLesson = () => {
  // One lesson per article; stable IDs also match the two SSR entry trees.
  const id = 'freecell-capacity'
  const [cells, setCells] = useState(2)
  const [columns, setColumns] = useState(1)
  const [emptyDestination, setEmptyDestination] = useState(false)
  const { spareColumns, spaceLimit, runLimit } = freecellMoveCapacity(cells, columns, emptyDestination)
  return <div className="zp-capacity-lesson" role="group" aria-label="FreeCell move-limit example">
    <div className="zp-capacity-controls">
      <label htmlFor={`${id}-cells`}>Empty free cells<select id={`${id}-cells`} value={cells} onChange={event => setCells(Number(event.target.value))}>{[0,1,2,3,4].map(value => <option key={value} value={value}>{value} of 4</option>)}</select></label>
      <label htmlFor={`${id}-columns`}>Empty columns, including destination<select id={`${id}-columns`} value={columns} onChange={event => { const value = Number(event.target.value); setColumns(value); if (value === 0) setEmptyDestination(false); if (value === 7) setEmptyDestination(true) }}>{[0,1,2,3,4,5,6,7].map(value => <option key={value} value={value}>{value}</option>)}</select></label>
      <label htmlFor={`${id}-destination`}>Move the run onto<select id={`${id}-destination`} value={emptyDestination ? 'empty' : 'card'} onChange={event => setEmptyDestination(event.target.value === 'empty')}><option value="card" disabled={columns === 7}>A card in another column</option><option value="empty" disabled={columns === 0}>An empty column</option></select></label>
    </div>
    <div className="zp-capacity-spaces" aria-hidden="true">{[0,1,2,3].map(index => <span key={index} data-empty={index < cells}>{index < cells ? 'Free' : 'In use'}</span>)}</div>
    <output aria-live="polite" aria-atomic="true" className="zp-capacity-result">Space permits a run of up to <strong>{runLimit}</strong> {runLimit === 1 ? 'card' : 'cards'}.</output>
    <p>({cells} + 1) × 2<sup>{spareColumns}</sup> = {spaceLimit}. {emptyDestination ? 'The destination is excluded from spare columns.' : 'The empty columns remain available as temporary space.'}{spaceLimit > 13 ? ' A descending run cannot exceed thirteen cards.' : ''}</p>
    <p>The run must still descend in alternating colours and fit its destination. This calculates temporary space; it does not solve a deal.</p>
    <button type="button" className="zen-game-button" onClick={() => { setCells(2); setColumns(1); setEmptyDestination(false) }}>Reset example</button>
  </div>
}
