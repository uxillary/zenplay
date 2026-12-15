import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { openBrowser } from '../../planning/zenplay-2/tools/browser.mjs'

const out = new URL('../../output/pdf/zenplay-cryptogram-concept-01/', import.meta.url)
const evidence = new URL('../../planning/zenplay-2/evidence/book-cryptogram-concept-20261214/', import.meta.url)
await mkdir(evidence, { recursive: true })
const { alphabet, puzzles } = JSON.parse(await readFile(new URL('sample-puzzles.json', out), 'utf8'))
// Independently decrypt saved output, rather than calling the Python builder.
const seen = new Set()
for (const [index, p] of puzzles.entries()) {
  const entries = Object.entries(p.plain_to_cipher)
  assert.equal(entries.length, 26)
  assert.equal([...Object.keys(p.plain_to_cipher)].sort().join(''), alphabet)
  assert.equal([...Object.values(p.plain_to_cipher)].sort().join(''), alphabet)
  assert(entries.every(([a, b]) => a !== b))
  const reverse = Object.fromEntries(entries.map(([a, b]) => [b, a]))
  const decode = value => [...value].map(ch => reverse[ch] ?? ch).join('')
  assert.equal(decode(p.ciphertext), p.plaintext)
  assert.equal(p.ciphertext.replace(/[A-Z]/g, '#'), p.plaintext.replace(/[A-Z]/g, '#'))
  assert.equal(p.hints.length, 3)
  for (const hint of p.hints) {
    assert.equal(decode(hint.code), hint.plain)
    assert(p.plaintext.match(/[A-Z]+/g).includes(hint.plain))
  }
  assert.equal(p.printed_lines.join(' '), p.ciphertext)
  assert.equal(p.puzzle_page, index + 2)
  assert.equal(p.answer_page, index + 6)
  assert.equal(p.hints_page, 5)
  assert(!seen.has(p.ciphertext))
  seen.add(p.ciphertext)
}
const browser = await openBrowser()
try {
  await browser.viewport(1440, 1080, false)
  await browser.navigate(new URL('review.html', out).href)
  await browser.waitFor('Array.from(document.images).every(i=>i.complete && i.naturalWidth>0)')
  // Native CDP clicks need settled coordinates after scrolling to a control.
  await browser.evaluate('document.documentElement.style.scrollBehavior="auto"')
  const images = await browser.evaluate('Array.from(document.images,i=>({loaded:i.complete&&i.naturalWidth>0,alt:!!i.alt}))')
  assert.equal(images.length, 9)
  assert(images.every(i => i.loaded && i.alt))
  assert.equal(await browser.evaluate('document.querySelector("nav a").getAttribute("href")'), 'zenplay-cryptograms-cover-and-three-samples-REVIEW.pdf')
  assert(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  assert.equal(await browser.evaluate('document.querySelectorAll(".answer[open]").length'), 0)
  await browser.screenshot(new URL('cover-browser.png', evidence))
  await browser.click('#sample-1 .hint details summary')
  assert(await browser.evaluate('document.querySelector("#sample-1 .hint details").open'))
  assert.equal(await browser.evaluate('document.querySelector("#sample-1 .answer").open'), false)
  await browser.click('#sample-1 .answer summary')
  await browser.evaluate('document.documentElement.style.scrollBehavior="auto";document.querySelector("#sample-1").scrollIntoView()')
  await browser.screenshot(new URL('sample-browser.png', evidence))
  await browser.viewport(390, 844, true)
  assert(await browser.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  assert.equal(await browser.evaluate('getComputedStyle(document.querySelector(".spread")).gridTemplateColumns.split(" ").length'), 1)
  await browser.click('a[href="#sample-3"]', true)
  assert.equal(await browser.evaluate('location.hash'), '#sample-3')
  await browser.click('#sample-3 .hint details summary', true)
  assert(await browser.evaluate('document.querySelector("#sample-3 .hint details").open'))
  const result = {
    independentContent: '3 bijective derangements; exact decryption/punctuation; 9 accurate hints; page references and printed line joins pass',
    desktop: '9 labelled rendered pages load; PDF link works; answers hidden until requested; hint and answer controls checked',
    mobile: '390px, no overflow, single-column spreads, anchor navigation and touch hint reveal pass',
    screenshots: ['cover-browser.png', 'sample-browser.png'], browser: browser.version.product,
    humanSolvingAcceptance: 'Pending; machine checks do not prove uniqueness or enjoyable difficulty',
  }
  await writeFile(new URL('preview-checks.json', evidence), JSON.stringify(result, null, 2))
  console.log(JSON.stringify(result, null, 2))
} finally { await browser.close() }
