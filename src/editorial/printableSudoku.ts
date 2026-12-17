import type { SudokuPuzzle } from '../games/sudoku/model/types.ts'

// Fixed print editions from the first-party game catalogue, independent of saves.
export const printableSudoku: readonly SudokuPuzzle[] = [
  {
    id: 'print-easy-2', difficulty: 'easy',
    givens: [...'534961872002530904007800030390070000006000521081000090123645789459783216678219453'].map(Number),
    solution: [...'534961872812537964967824135395172648746398521281456397123645789459783216678219453'].map(Number),
  },
  {
    id: 'print-medium-1', difficulty: 'medium',
    givens: [...'234756891561894327080321000005100080003600105008900040410080000007000632092000010'].map(Number),
    solution: [...'234756891561894327789321564645172983923648175178935246416283759857419632392567418'].map(Number),
  },
]
