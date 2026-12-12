import assert from 'node:assert/strict'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'
import { countSolutions, isCompleteSolution, isValidPuzzle } from '../../src/games/sudoku/model/rules.ts'

const kdp = process.argv.includes('--kdp')
const out = new URL(`../../output/pdf/zenplay-sudoku-${kdp ? 'kdp' : 'concept'}/`, import.meta.url)
const evidence = new URL(`../../planning/zenplay-2/evidence/book-${kdp ? 'kdp-settings' : 'concept'}-20261212/`, import.meta.url)
await mkdir(evidence, { recursive: true })
const { puzzles } = JSON.parse(await readFile(new URL('../../output/pdf/zenplay-sudoku-concept/sample-puzzles.json', import.meta.url), 'utf8'))
for (const p of puzzles) {
  assert(isValidPuzzle(p.givens, p.solution))
  assert(isCompleteSolution(p.solution))
  assert.equal(countSolutions(p.givens, 2), 1)
}
const browser = await openBrowser()
try {
  await browser.viewport(1440, 1000, false)
  await browser.navigate(new URL('review.html', out).href)
  const images = await browser.evaluate(`Array.from(document.images, img => ({loaded:img.complete && img.naturalWidth>0, alt:!!img.alt}))`)
  assert.equal(images.length, kdp ? 9 : 7)
  assert(images.every(i => i.loaded && i.alt))
  assert(await browser.evaluate(`document.querySelector('a').getAttribute('href') === '${kdp ? 'zenplay-sudoku-interior-SAMPLE.pdf' : 'zenplay-sudoku-concept.pdf'}'`))
  await browser.viewport(390, 844, true)
  assert(await browser.evaluate(`document.documentElement.scrollWidth <= innerWidth`))
  const narrowColumns = await browser.evaluate(`getComputedStyle(document.querySelector('${kdp ? '.pages' : '.spread'}')).gridTemplateColumns.split(' ').length`)
  assert.equal(narrowColumns, 1)
  await browser.viewport(1440, 1450, false)
  await browser.evaluate(`document.body.innerHTML='<main style="max-width:1320px;padding:0"><img src="${kdp ? 'kdp-overview' : 'concept-board'}.png" alt="Book cover and sample pages"></main>'`)
  await browser.waitFor(`document.images[0].complete && document.images[0].naturalWidth > 0`)
  await browser.screenshot(new URL('browser-overview.png', evidence))
  const result = { independentSudokuValidation: '3 puzzles passed existing application rules and unique-solution counter', desktopReview: `${images.length} images loaded with alt text and PDF link`, mobileReview: '390px, single column, no horizontal overflow', screenshot: 'browser-overview.png', browser: browser.version.product }
  await writeFile(new URL('preview-checks.json', evidence), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
