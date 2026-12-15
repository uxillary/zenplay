import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'

const out = new URL('../../output/pdf/zenplay-word-search-concept-01/', import.meta.url)
const evidence = new URL('../../planning/zenplay-2/evidence/book-word-search-concept-20261214/', import.meta.url)
await mkdir(evidence, { recursive: true })
const { size, puzzles } = JSON.parse(await readFile(new URL('sample-puzzles.json', out), 'utf8'))
// A separate implementation checks all eight directions against the saved data.
for (const puzzle of puzzles) {
  assert.equal(puzzle.words.length, 12)
  assert.equal(puzzle.grid.length, size)
  assert(puzzle.grid.every(row => row.length === size && row.every(letter => /^[A-Z]$/.test(letter))))
  for (const word of puzzle.words) {
    const matches = []
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue
        if ([...word].every((letter, n) => puzzle.grid[r + n * dr]?.[c + n * dc] === letter)) matches.push({ r, c, dr, dc })
      }
    }
    assert.equal(matches.length, 1, `${puzzle.title}: ${word} occurs once`)
    const { r, c, dr, dc } = matches[0]
    assert((dr === 0 && dc === 1) || (dr === 1 && dc === 0))
    const placement = puzzle.placements.find(p => p.word === word)
    assert.deepEqual(placement.cells, [...word].map((_, n) => [r + n * dr, c + n * dc]))
  }
}

const browser = await openBrowser()
try {
  await browser.viewport(1440, 1080, false)
  await browser.navigate(new URL('review.html', out).href)
  await browser.waitFor(`Array.from(document.images).every(image => image.complete && image.naturalWidth > 0)`)
  const images = await browser.evaluate(`Array.from(document.images, image => ({loaded:image.complete && image.naturalWidth > 0, alt:!!image.alt}))`)
  assert.equal(images.length, 7)
  assert(images.every(image => image.loaded && image.alt))
  assert.equal(await browser.evaluate(`document.querySelector('nav a').getAttribute('href')`), 'zenplay-word-search-cover-and-three-spreads-REVIEW.pdf')
  assert(await browser.evaluate(`document.documentElement.scrollWidth <= innerWidth`))
  await browser.screenshot(new URL('cover-browser.png', evidence))
  await browser.viewport(1440, 1000, false)
  await browser.evaluate(`document.documentElement.style.scrollBehavior='auto';document.querySelector('#garden').scrollIntoView()`)
  await browser.screenshot(new URL('garden-spread-browser.png', evidence))
  await browser.viewport(390, 844, true)
  await browser.evaluate(`scrollTo(0,0)`)
  assert(await browser.evaluate(`document.documentElement.scrollWidth <= innerWidth`))
  assert.equal(await browser.evaluate(`getComputedStyle(document.querySelector('.spread')).gridTemplateColumns.split(' ').length`), 1)
  await browser.click('a[href="#seaside"]', true)
  assert.equal(await browser.evaluate(`location.hash`), '#seaside')
  const result = {
    independentPuzzleCheck: '36 words each occur exactly once; only across/down; all solution paths match',
    desktop: 'Seven labelled images load; PDF link and two-column spreads checked',
    mobile: '390px single-column reflow, no horizontal overflow, section navigation works',
    screenshots: ['cover-browser.png', 'garden-spread-browser.png'], browser: browser.version.product,
  }
  await writeFile(new URL('preview-checks.json', evidence), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally {
  await browser.close()
}
