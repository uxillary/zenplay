import assert from 'node:assert/strict'
import test from 'node:test'
import { printableWordSearches } from './printableWordSearches.ts'
import { validateWordSearchPuzzle, WORD_SEARCH_PUZZLES } from '../games/wordSearch/model/puzzles.ts'

test('print editions have valid answer paths and differ from ordinary bundled games', () => {
  assert.deepEqual(printableWordSearches.map(puzzle => puzzle.theme), ['Garden', 'Animals'])
  for (const puzzle of printableWordSearches) {
    assert.equal(validateWordSearchPuzzle(puzzle), true)
    assert.equal(puzzle.words.length, 6)
    assert.ok(!WORD_SEARCH_PUZZLES.some(game => game.id === puzzle.id || JSON.stringify(game.grid) === JSON.stringify(puzzle.grid)))
  }
})

test('each listed word occurs exactly once, and its independent scan agrees with the answer key', () => {
  const directions = [-1,0,1].flatMap(dr => [-1,0,1].filter(dc => dr !== 0 || dc !== 0).map(dc => [dr, dc]))
  for (const puzzle of printableWordSearches) for (const answer of puzzle.words) {
    const matches = []
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) for (const [dr, dc] of directions) {
      if ([...answer.word].every((letter, index) => puzzle.grid[row + index * dr]?.[col + index * dc] === letter)) matches.push([...answer.word].map((_, index) => ({ row: row + index * dr, column: col + index * dc })))
    }
    assert.deepEqual(matches, [answer.cells], `${puzzle.theme}: ${answer.word}`)
  }
})
