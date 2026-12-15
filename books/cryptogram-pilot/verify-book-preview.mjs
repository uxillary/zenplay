import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'

const out = new URL('../../output/pdf/zenplay-cryptogram-book-01/', import.meta.url)
const evidence = new URL('../../planning/zenplay-2/evidence/book-cryptogram-full-20261215/', import.meta.url)
await mkdir(evidence, { recursive: true })
const validation = JSON.parse(await readFile(new URL('printed-content-validation.json', out), 'utf8'))
const { puzzles } = JSON.parse(await readFile(new URL('puzzles.json', out), 'utf8'))
assert.equal(validation.printed_puzzles_checked, 100)
assert.equal(validation.printed_answers_checked, 100)
assert.equal(validation.printed_hints_checked, 300)
assert.equal(createHash('sha256').update(await readFile(new URL('zenplay-cryptograms-interior-242p-REVIEW.pdf', out))).digest('hex'), validation.interior_sha256)
// Second language implementation validates the saved substitution data as well.
for (const p of puzzles) {
  const reverse = Object.fromEntries(Object.entries(p.plain_to_cipher).map(([a,b])=>[b,a]))
  assert.equal(Object.keys(reverse).length,26)
  assert(Object.entries(p.plain_to_cipher).every(([a,b])=>a!==b))
  const decode = value => [...value].map(ch=>reverse[ch]??ch).join('')
  assert.equal(decode(p.ciphertext),p.plaintext)
  for (const h of p.hints) assert.equal(decode(h.code),h.plain)
}
const browser = await openBrowser()
const imageCheck = 'Array.from(document.images).every(img=>img.complete&&img.naturalWidth>0&&!!img.alt)'
const choose = async number => {
  const p = puzzles[number-1]
  await browser.evaluate(`document.querySelector('#puzzle').value='${number}';document.querySelector('#puzzle').dispatchEvent(new Event('change'))`)
  await browser.waitFor(imageCheck)
  for (const [id,page] of [['puzzle-image',p.puzzle_page],['answer-image',p.answer_page],['hint-image',p.hints_page]]) {
    assert.equal(await browser.evaluate(`document.querySelector('#${id}').getAttribute('src')`), `page-${String(page).padStart(3,'0')}.png`)
  }
  assert.equal(await browser.evaluate('document.querySelector("#page-label").textContent'), `Puzzle page ${p.puzzle_page} / Hints ${p.hints_page} / Answer ${p.answer_page}`)
  assert.equal(await browser.evaluate('document.querySelector("#answer").open'), false)
  assert.equal(await browser.evaluate('document.querySelectorAll("#puzzles details[open]").length'),0)
}
try {
  await browser.viewport(1440,1080,false)
  await browser.navigate(new URL('review.html',out).href)
  await browser.waitFor(imageCheck)
  await browser.evaluate('document.documentElement.style.scrollBehavior="auto"')
  assert.equal(await browser.evaluate('document.querySelectorAll("#puzzle option").length'),100)
  assert.equal(await browser.evaluate('document.querySelector("nav a").getAttribute("href")'),'zenplay-cryptograms-interior-242p-REVIEW.pdf')
  assert.equal(await browser.evaluate('document.querySelectorAll("nav a")[1].getAttribute("href")'),'zenplay-cryptograms-cover-242p-DRAFT.pdf')
  assert(await browser.evaluate('document.querySelector("#previous").disabled'))
  assert(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  await browser.screenshot(new URL('book-review-desktop.png',evidence))
  for (const n of [1,11,21,38,50,72,89,100]) await choose(n)
  assert(await browser.evaluate('document.querySelector("#next").disabled'))
  await browser.click('.hints details summary')
  assert(await browser.evaluate('document.querySelector(".hints details").open'))
  assert.equal(await browser.evaluate('document.querySelector("#hint-1").textContent'),`The letter ${puzzles[99].hints[0].code} means I.`)
  assert.equal(await browser.evaluate('document.querySelector("#answer").open'),false)
  await browser.click('#answer summary')
  await browser.evaluate('document.querySelector("#puzzles").scrollIntoView()')
  await browser.screenshot(new URL('puzzle-100-answer-browser.png',evidence))
  await browser.viewport(390,844,true)
  assert(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".spread")).gridTemplateColumns.split(" ").length'),1)
  await browser.click('#previous',true)
  await browser.waitFor(imageCheck)
  assert.equal(await browser.evaluate('document.querySelector("#puzzle").value'),'99')
  assert.equal(await browser.evaluate('document.querySelector("#answer").open'),false)
  await browser.click('#next',true)
  await browser.waitFor(imageCheck)
  assert.equal(await browser.evaluate('document.querySelector("#puzzle").value'),'100')
  await browser.click('.hints details summary',true)
  assert(await browser.evaluate('document.querySelector(".hints details").open'))
  await choose(1)
  assert(await browser.evaluate('document.querySelector("#previous").disabled'))
  const result={browser:browser.version.product,
    content:'Independent JavaScript decryption and all 300 hints match',
    desktop:'100 choices; eight representative puzzle/hint/answer page sets; accurate references; hidden help resets; PDF links pass',
    mobile:'390px, single-column reflow, no overflow, touch Previous/Next and hint reveal, first/last boundaries pass',
    screenshots:['book-review-desktop.png','puzzle-100-answer-browser.png'],
    interior_sha256:validation.interior_sha256}
  await writeFile(new URL('preview-checks.json',evidence),JSON.stringify(result,null,2))
  console.log(JSON.stringify(result,null,2))
} finally { await browser.close() }
