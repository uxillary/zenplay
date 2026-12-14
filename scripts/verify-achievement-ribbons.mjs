import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { visualFixture } from './visual-first-fixture.mjs'

const phase = process.argv.includes('--before') ? 'before' : 'after'
const output = new URL(process.env.ZENPLAY_RIBBON_EVIDENCE || '../planning/zenplay-2/evidence/achievement-ribbons-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const { evaluate, navigate, viewport, waitFor } = browser
const checks = []
try {
  await viewport(1440, 1000)
  await navigate(`${origin}/achievements/`)
  await waitFor(`document.querySelector('.zp-personal-count') && !document.querySelector('.zp-personal-count').textContent.includes('Opening')`)
  const fixture = visualFixture()
  await evaluate(`new Promise((done, fail) => { const r = indexedDB.open('zenplay-local'); r.onsuccess = () => { const d = r.result, t = d.transaction('progression', 'readwrite'); t.objectStore('progression').put(${JSON.stringify(fixture.record)}, 'local'); t.oncomplete = () => { d.close(); done(true) }; t.onabort = () => fail(t.error) }; r.onerror = () => fail(r.error) })`)
  await navigate(`${origin}/achievements/`)
  await waitFor(`document.querySelector('.zp-personal-count') && !document.querySelector('.zp-personal-count').textContent.includes('Opening')`)
  await evaluate(`document.fonts.ready`)
  for (const width of [1440, 390]) {
    await viewport(width, 1000)
    assert.ok(await evaluate(`document.documentElement.scrollWidth <= innerWidth + 1`))
    await browser.screenshot(new URL(`${phase}-${width}.png`, output))
  }
  const semantics = await evaluate(`({ count: document.querySelectorAll('.zp-cabinet-emblem').length, earned: document.querySelectorAll('.zp-cabinet-emblem .is-earned').length, discoverable: document.querySelectorAll('.zp-cabinet-emblem .is-discoverable').length, decorative: [...document.querySelectorAll('.zp-emblem')].every(e => e.getAttribute('aria-hidden') === 'true'), ids: [...document.querySelectorAll('.zp-emblem svg [id]')].map(e => e.id) })`)
  assert.equal(semantics.count, 27)
  assert.ok(semantics.earned > 0 && semantics.discoverable > 0, JSON.stringify(semantics))
  assert.ok(semantics.decorative)
  assert.equal(new Set(semantics.ids).size, semantics.ids.length, 'SVG paint references must be unique across the cabinet')
  assert.ok(await evaluate(`Array.from(document.querySelectorAll('.zp-emblem svg')).every(svg => { const b = svg.getBBox(); return b.x >= 0 && b.y >= 0 && b.x + b.width <= 120 && b.y + b.height <= 120 })`), 'Artwork must stay within its square canvas')
  checks.push('All 27 emblems, distinct earned/discoverable states, decorative semantics and unique SVG paint references; desktop/phone fit')
  await browser.click('.zp-cabinet-emblem')
  await waitFor(`!!document.querySelector('dialog[open] .zp-achievement-detail .zp-emblem')`)
  await evaluate(`document.documentElement.classList.add('dark')`)
  await browser.screenshot(new URL(`${phase}-detail-dark.png`, output))
  checks.push('Actual cabinet detail opens with its artwork in dark mode')
  if (process.env.ZENPLAY_RIBBON_STUDY === '1') {
    await browser.click('dialog[open] button')
    await viewport(1100, 790)
    // Reuse actual rendered cabinet nodes for an artwork inspection sheet.
    // This disposable browser scene never alters product routes or saved data.
    await evaluate(`(() => {
      document.documentElement.classList.remove('dark');
      const sheet = document.createElement('main');
      sheet.className = 'zp-personal';
      sheet.style.cssText = 'padding:32px 44px;max-width:1100px;margin:auto';
      const title = document.createElement('h1'); title.textContent = 'Little things, beautifully earned.';
      title.style.cssText = 'font:36px Georgia,serif;margin:0 0 8px;color:var(--zp-brand-ink)'; sheet.append(title);
      const caption = document.createElement('p'); caption.textContent = 'ZENPLAY · ACHIEVEMENT RIBBONS · ARTWORK DETAIL';
      caption.style.cssText = 'font-size:11px;letter-spacing:2px;margin:0 0 24px;color:var(--zp-brand-muted)'; sheet.append(caption);
      const grid = document.createElement('div'); grid.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:22px 10px';
      for (const id of ['first-finish','solitaire-first','mahjong-first','pairs-first','fifteen-first','noughts-round','sudoku-solved','word-search-first','flags-classic','three-games','personal-best-first','daily-first']) {
        const button = document.querySelector('[data-achievement="'+id+'"]');
        button.style.cssText = 'min-height:205px;padding:0;pointer-events:none';
        button.querySelector('.zp-cabinet-caption')?.remove(); button.querySelector('.zp-collected-seal')?.remove();
        grid.append(button);
      }
      sheet.append(grid);
      const sizes = document.createElement('div'); sizes.style.cssText = 'display:flex;align-items:center;gap:22px;padding:22px 0;border-top:1px solid var(--zp-brand-rule);margin-top:20px';
      for (const [id,size] of [['four-finishes',48],['familiar-pleasure',32],['noughts-draw',48]]) {
        const emblem = document.querySelector('[data-achievement="'+id+'"] .zp-emblem'); emblem.style.width=size+'px'; sizes.append(emblem);
      }
      const note = document.createElement('span'); note.textContent='Small details. Quiet discoveries.'; note.style.cssText='font:16px Georgia,serif;color:var(--zp-brand-muted)'; sizes.append(note); sheet.append(sizes);
      document.body.replaceChildren(sheet); window.scrollTo(0,0);
    })()`)
    await browser.screenshot(new URL(`${phase}-artwork-study.png`, output))
  }
  await writeFile(new URL(`${phase}-verification.json`, output), JSON.stringify({ phase, checks, semantics }, null, 2))
  console.log(JSON.stringify({ phase, checks }, null, 2))
} finally {
  await browser.close()
  await server.close()
}
