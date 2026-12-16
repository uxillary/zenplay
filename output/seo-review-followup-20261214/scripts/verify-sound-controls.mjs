// Focused production-build regression for the changed sound control names/states.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'

const output = new URL(process.env.ZENPLAY_SOUND_EVIDENCE || '../planning/zenplay-2/evidence/free-release-final-20261212/sound-controls/', import.meta.url)
await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } }), browser = await openBrowser()
const origin = `http://127.0.0.1:${server.httpServer.address().port}`, checks = []
try {
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `window.__soundCheck={created:0,starts:0};const Audio=window.AudioContext;window.AudioContext=class extends Audio{constructor(...args){super(...args);__soundCheck.created++;__soundCheck.context=this}createBufferSource(){const source=super.createBufferSource(),start=source.start.bind(source);source.start=(...args)=>{__soundCheck.starts++;return start(...args)};return source}}` })
  await browser.viewport(390, 900); await browser.navigate(origin + '/settings/')
  await browser.waitFor(`!!document.querySelector('button[aria-label="Sound off: Enable sound"]')`)
  assert.equal(await browser.evaluate('__soundCheck.starts'), 0)
  await browser.click('button[aria-label="Sound off: Enable sound"]')
  await browser.waitFor(`document.querySelector('button[aria-label="Sound on: Mute sound"]')?.getAttribute('aria-pressed')==='true' && __soundCheck.starts>0`)
  checks.push('Visible Sound off/on matches the accessible name; a trusted tap enables real Web Audio')
  await browser.click('button[aria-label="Sound on: Mute sound"]')
  await browser.waitFor(`document.querySelector('button[aria-label="Sound off: Enable sound"]')?.getAttribute('aria-pressed')==='false' && __soundCheck.context.state==='suspended'`)
  assert.equal(await browser.evaluate(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Preview sound').disabled`), true)
  checks.push('Mute returns to the named off state, suspends audio and disables preview')
  await browser.navigate(origin + '/settings/')
  await browser.waitFor(`!!document.querySelector('button[aria-label="Sound off: Enable sound"]')`)
  assert.equal(await browser.evaluate('__soundCheck.starts'), 0)
  checks.push('Muted preference persists after reload with no automatic playback')
  await browser.evaluate(`new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))`)
  await browser.evaluate(`document.querySelector('button[aria-label="Sound off: Enable sound"]').focus()`)
  assert.equal(await browser.evaluate(`document.activeElement.getAttribute('aria-label')`), 'Sound off: Enable sound')
  await browser.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r', unmodifiedText: '\r' })
  await browser.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 })
  await browser.waitFor(`!!document.querySelector('button[aria-label="Sound on: Mute sound"]') && __soundCheck.starts>0`)
  await browser.click('button[aria-label="Sound on: Mute sound"]')
  assert.deepEqual(browser.events.filter(e => e.method === 'Runtime.exceptionThrown'), [])
  checks.push('Keyboard activation works and the control returns to off without runtime errors')
  await writeFile(new URL('checks.json', output), JSON.stringify({ at: new Date().toISOString(), checks, passed: true, testProfile: browser.profile, screenshots: 0, systemVolumeChanged: false, infrastructure: 'Isolated Edge, actual production build and Web Audio activation; not subjective listening acceptance' }, null, 2) + '\n')
  console.log(`PASS production sound controls: ${checks.length} checks; tap/keyboard, mute/reload, real Web Audio; no captures`)
} finally { await browser.close(); await new Promise(done => server.httpServer.close(done)) }
