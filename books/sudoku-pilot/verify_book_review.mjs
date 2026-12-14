import assert from 'node:assert/strict'
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'
const authorEdition = process.argv.includes('--confirmed-author')
const out = new URL(`../../output/pdf/zenplay-sudoku-book-${authorEdition ? '02' : '01'}/`, import.meta.url)
const evidence = new URL(`../../planning/zenplay-2/evidence/${authorEdition ? 'book-author-20261214' : 'book-interior-20261212'}/`, import.meta.url)
await mkdir(evidence, { recursive: true })
const printed = JSON.parse(await readFile(new URL('printed-content-validation.json', out)))
for (const [name, hash] of [['zenplay-sudoku-interior-156p-REVIEW.pdf', printed.interior_sha256], ['zenplay-sudoku-cover-DRAFT-156p.pdf', printed.cover_sha256]]) {
  assert.equal(createHash('sha256').update(await readFile(new URL(name, out))).digest('hex'), hash)
}
await Promise.all(Array.from({ length: 156 }, (_, i) => access(new URL(`page-${String(i+1).padStart(3, '0')}.png`, out))))
const b = await openBrowser()
try {
  await b.viewport(1440, 1060, false)
  await b.navigate(new URL('review.html', out).href)
  assert.equal(await b.evaluate(`document.querySelector('select').options.length`), 156)
  assert.equal(await b.evaluate(`document.querySelectorAll('a[href$=".pdf"]').length`), 2)
  async function choose(number) {
    await b.evaluate(`(()=>{const select=document.querySelector('select');select.value='${number}';select.dispatchEvent(new Event('change',{bubbles:true}));})()`)
    await b.waitFor(`document.querySelector('#chosen-page').complete && document.querySelector('#chosen-page').naturalWidth>0 && document.querySelector('#next-page').complete && document.querySelector('#next-page').naturalWidth>0`)
    assert.equal(await b.evaluate(`document.querySelector('#chosen-page').getAttribute('src')`), `page-${String(number).padStart(3,'0')}.png`)
  }
  await choose(105)
  assert.equal(await b.evaluate(`document.querySelector('#next-page').getAttribute('src')`), 'page-106.png')
  await choose(155)
  assert.equal(await b.evaluate(`document.querySelector('#next-page').getAttribute('src')`), 'page-156.png')
  await choose(5)
  await b.evaluate(`document.querySelector('#chosen-page').scrollIntoView({block:'start'})`)
  await b.screenshot(new URL('browser-pages-005-006.png', evidence))
  await b.viewport(390, 844, true)
  assert(await b.evaluate(`document.documentElement.scrollWidth <= innerWidth`))
  assert.equal(await b.evaluate(`getComputedStyle(document.querySelector('.spread')).gridTemplateColumns.split(' ').length`), 1)
  const result = { browser: b.version.product, pageChoices: 156, renderedPageFiles: 156, pdfLinks: 2, selectedPagesChecked: [5,105,155], closingPair: [155,156], mobile390: 'single column, no horizontal overflow', screenshot: 'browser-pages-005-006.png' }
  await writeFile(new URL('browser-review.json', evidence), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally { await b.close() }
