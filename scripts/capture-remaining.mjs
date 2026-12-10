// Genuine ZP05C browser captures. Run before editing, then after production build.
import { mkdir, writeFile } from 'node:fs/promises'
import { preview } from 'vite'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { defaultSettings, serializeSettings } from '../src/lib/settings.ts'

const phase = process.argv[2]
if (!['before', 'after'].includes(phase)) throw Error('Choose before or after')
const output = new URL('../planning/zenplay-2/evidence/zp05c/', import.meta.url)
await mkdir(output, { recursive: true })
const server = process.env.ZENPLAY_CAPTURE_ORIGIN ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } })
const origin = process.env.ZENPLAY_CAPTURE_ORIGIN || `http://127.0.0.1:${server.httpServer.address().port}`
const browser = await openBrowser()
const captures = []
try {
  // Equal seeded opening boards across disposable before/after browser profiles.
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: `(()=>{let seed=507;Math.random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}})()` })
  await browser.navigate(origin)
  for (const game of ['pairs', 'fifteen', 'noughts-crosses', 'flags']) {
    const views=[['desktop',1280,900,'light'],['mobile',390,844,'dark']]
    if(phase==='after') views.push(['landscape',844,390,'dark'])
    for (const [view, width, height, theme] of views) {
      await browser.viewport(width,height)
      await browser.evaluate(`localStorage.setItem('zenplay-settings',${JSON.stringify(serializeSettings({...defaultSettings,theme}))})`)
      await browser.navigate(`${origin}/games/${game}/`)
      await browser.waitFor(`!!document.querySelector('.${game==='noughts-crosses'?'noughts':game}-screen')`)
      if (game==='flags') { await browser.clickText('Start game'); await browser.waitFor(`!!document.querySelector('.flags-flag-card')`) }
      await browser.evaluate('scrollTo(0,0);new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))')
      const name = `${game}-${view}-${phase}.png`
      await browser.screenshot(new URL(name,output))
      captures.push({name,game,width,height,theme,url:`/games/${game}/`})
    }
  }
  await writeFile(new URL(`captures-${phase}.json`,output),JSON.stringify({phase,origin,capturedAt:new Date().toISOString(),browser:browser.version,captures},null,2))
  console.log(`Captured ${captures.length} actual ${phase} views`)
} finally { browser.close(); if(server) await server.close() }
