// A teaching upper bound, not a solver or a claim that the destination is legal.
export const freecellMoveCapacity = (emptyCells: number, emptyColumns: number, emptyDestination: boolean) => {
  if (!Number.isInteger(emptyCells) || emptyCells < 0 || emptyCells > 4
    || !Number.isInteger(emptyColumns) || emptyColumns < 0 || emptyColumns > 7
    || emptyDestination && emptyColumns === 0
    || !emptyDestination && emptyColumns === 7) throw new RangeError('Choose valid empty spaces and a destination.')
  const spareColumns = emptyColumns - (emptyDestination ? 1 : 0)
  const spaceLimit = (emptyCells + 1) * 2 ** spareColumns
  return { spareColumns, spaceLimit, runLimit: Math.min(13, spaceLimit) }
}
