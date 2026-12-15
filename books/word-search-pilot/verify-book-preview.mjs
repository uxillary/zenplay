import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'

const out = new URL('../../output/pdf/zenplay-word-search-book-01/', import.meta.url)
const evidence = new URL('../../planning/zenplay-2/evidence/book-word-search-full-20261214/', import.meta.url)
await mkdir(evidence, { recursive: true })
const validation = JSON.parse(await readFile(new URL('printed-content-validation.json', out), 'utf8'))
assert.equal(validation.printed_puzzles_checked, 100)
assert.equal(validation.printed_answer_outlines_checked, 1200)
assert.equal(createHash('sha256').update(await readFile(new URL('zenplay-word-search-interior-206p-REVIEW.pdf', out))).digest('hex'), validation.interior_sha256)
const browser = await openBrowser()
const imageCheck = `Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0&&!!img.alt)`
const choose = async number => {
  await browser.evaluate(`document.querySelector('#puzzle').value='${number}';document.querySelector('#puzzle').dispatchEvent(new Event('change'))`)
  await browser.waitFor(imageCheck)
  assert.equal(await browser.evaluate(`document.querySelector('#puzzle-image').getAttribute('src')`), `page-${String(4 + number).padStart(3, '0')}.png`)
  assert.equal(await browser.evaluate(`document.querySelector('#answer-image').getAttribute('src')`), `page-${String(105 + number).padStart(3, '0')}.png`)
  assert.equal(await browser.evaluate(`document.querySelector('#page-label').textContent`), `Puzzle page ${4 + number} / answer page ${105 + number}`)
}
try {
  await browser.viewport(1440, 1050, false)
  await browser.navigate(new URL('review.html', out).href)
  await browser.waitFor(imageCheck)
  assert.equal(await browser.evaluate(`document.querySelectorAll('#puzzle option').length`), 100)
  assert.equal(await browser.evaluate(`document.querySelector('nav a').getAttribute('href')`), 'zenplay-word-search-interior-206p-REVIEW.pdf')
  assert(await browser.evaluate(`document.querySelector('#previous').disabled`))
  assert(await browser.evaluate(`document.documentElement.scrollWidth<=innerWidth`))
  await browser.screenshot(new URL('book-review-desktop.png', evidence))
  for (const number of [1, 21, 35, 41, 50, 63, 65, 100]) await choose(number)
  assert(await browser.evaluate(`document.querySelector('#next').disabled`))
  await browser.evaluate(`document.querySelector('#puzzles').scrollIntoView()`)
  await browser.screenshot(new URL('puzzle-100-answer-browser.png', evidence))
  await browser.viewport(390, 844, true)
  assert(await browser.evaluate(`document.documentElement.scrollWidth<=innerWidth`))
  assert.equal(await browser.evaluate(`getComputedStyle(document.querySelector('.spread')).gridTemplateColumns.split(' ').length`), 1)
  await browser.click('#previous', true)
  await browser.waitFor(imageCheck)
  assert.equal(await browser.evaluate(`document.querySelector('#puzzle').value`), '99')
  await browser.click('#next', true)
  await browser.waitFor(imageCheck)
  assert.equal(await browser.evaluate(`document.querySelector('#puzzle').value`), '100')
  const result = { browser: browser.version.product,
    desktop: '100 choices; eight representative puzzle/answer pairs load with matching labels and references; PDF link works',
    mobile: '390px; single-column reflow; no overflow; Previous/Next touch controls and end boundaries pass',
    screenshots: ['book-review-desktop.png', 'puzzle-100-answer-browser.png'],
    printed_validation_sha256: createHash('sha256').update(await readFile(new URL('printed-content-validation.json', out))).digest('hex') }
  await writeFile(new URL('preview-checks.json', evidence), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
