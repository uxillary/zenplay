import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'
const out = new URL('../../output/books/zenplay-sudoku-batch-01/', import.meta.url)
const evidence = new URL('../../planning/zenplay-2/evidence/book-puzzles-20261212/', import.meta.url)
const b = await openBrowser()
try {
  await b.viewport(1440, 1080, false)
  await b.navigate(new URL('review.html', out).href)
  const counts = await b.evaluate(`Array.from(document.querySelectorAll('select'),s=>s.options.length)`)
  assert.deepEqual(counts, [40, 40, 20])
  assert.equal(await b.evaluate(`document.querySelectorAll('svg').length`), 3)
  await b.click('[data-level="Challenging"] .answer')
  assert.equal(await b.evaluate(`document.querySelector('[data-level="Challenging"] svg').querySelectorAll('text').length`), 81)
  assert.equal(await b.evaluate(`document.querySelector('[data-level="Challenging"] .answer').getAttribute('aria-pressed')`), 'true')
  await b.click('[data-level="Challenging"] .next')
  assert.equal(await b.evaluate(`document.querySelector('[data-level="Challenging"] select').value`), '1')
  assert.equal(await b.evaluate(`document.querySelector('[data-level="Challenging"] .answer').getAttribute('aria-pressed')`), 'false')
  await b.click('[data-level="Challenging"] .previous')
  await b.screenshot(new URL('browser-review-1440.png', evidence))
  await b.viewport(390, 844, true)
  assert(await b.evaluate(`document.documentElement.scrollWidth <= innerWidth`))
  assert.equal(await b.evaluate(`getComputedStyle(document.querySelector('.cards')).gridTemplateColumns.split(' ').length`), 1)
  const result = { browser: b.version.product, counts, solutionToggleAndReset: 'passed', previousAndNext: 'passed', mobile390: 'one column, no horizontal overflow', screenshot: 'browser-review-1440.png' }
  await writeFile(new URL('review-validation.json', evidence), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally { await b.close() }
