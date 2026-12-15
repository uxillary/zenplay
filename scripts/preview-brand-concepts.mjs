// Local vector concepts only. Does not replace any site or game identity asset.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { openBrowser } from '../planning/zenplay-2/tools/browser.mjs'
import { gameCatalogue } from '../src/app/gameCatalogue.ts'

const output = new URL('../planning/zenplay-2/branding-20261214/', import.meta.url)
await mkdir(output, { recursive: true })
const svg = content => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none">${content}</svg>`
const concepts = [
  {
    id: 'a', name: 'The Quiet Z', mood: 'Calm · polished · familiar',
    description: 'A soft-edged Z, like a folded game ribbon. Closest to the current evergreen and ivory site.',
    colours: ['#214f3c', '#fff8e9', '#c4a36a'], font: 'Georgia,serif', ink: '#214f3c',
    mark: svg('<rect x="2" y="2" width="96" height="96" rx="27" fill="#214f3c"/><path d="M30 31H70L31 69H71" stroke="#fff8e9" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>'),
  },
  {
    id: 'b', name: 'The Little Games Club', mood: 'Cosy · tactile · welcoming',
    description: 'Two little game tiles and a leaf. A warmer emblem for a collection of unhurried games.',
    colours: ['#355946', '#fff3dc', '#c59456'], font: 'Georgia,serif', ink: '#355946',
    mark: svg('<rect x="2" y="2" width="96" height="96" rx="30" fill="#355946"/><rect x="21" y="22" width="48" height="57" rx="10" transform="rotate(-15 45 50)" fill="#c59456"/><rect x="31" y="22" width="48" height="57" rx="10" transform="rotate(10 55 50)" fill="#fff3dc"/><path d="M48 62C45 47 51 38 65 37C68 51 62 60 48 62Z" fill="#355946"/><path d="M44 66L59 45" stroke="#355946" stroke-width="4" stroke-linecap="round"/>'),
  },
  {
    id: 'c', name: 'A Little More Play', mood: 'Bright · friendly · modern',
    description: 'A play button nested in colourful puzzle tiles. More energy, with a clean rounded wordmark.',
    colours: ['#16665e', '#f2bb65', '#e5826e'], font: 'Arial,sans-serif', ink: '#16665e',
    mark: svg('<rect x="2" y="2" width="96" height="96" rx="28" fill="#16665e"/><rect x="19" y="21" width="42" height="54" rx="13" transform="rotate(-12 40 48)" fill="#f2bb65"/><rect x="39" y="24" width="42" height="54" rx="13" transform="rotate(10 60 50)" fill="#e5826e"/><path d="M49 40Q46 38 46 42V63Q46 67 50 65L67 55Q71 53 67 51Z" fill="#fff9ed"/>'),
  },
]

for (const concept of concepts) await writeFile(new URL(`concept-${concept.id}.svg`, output), concept.mark)
const games = await Promise.all(gameCatalogue.map(async game => ({ ...game, image: (await readFile(new URL(`../public${game.identity.icons.favicon32}`, import.meta.url))).toString('base64') })))
const logo = concept => `<span class="wordmark" style="font-family:${concept.font};color:${concept.ink};${concept.id === 'c' ? 'font-weight:700;letter-spacing:-1.5px' : ''}">${concept.mark}<span>ZenPlay</span></span>`
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZenPlay brand concepts</title><style>
*{box-sizing:border-box}body{margin:0;background:#ede9df;color:#293e32;font:15px/1.5 Arial,sans-serif}.wrap{max-width:1380px;margin:auto;padding:38px 42px}header{display:flex;justify-content:space-between;align-items:end;margin-bottom:27px}h1{font:40px/1.1 Georgia,serif;margin:7px 0 8px;letter-spacing:-1.4px}header p{margin:0;color:#647064}.eyebrow{font:700 10px/1.5 Arial,sans-serif;letter-spacing:2.3px;text-transform:uppercase;color:#727563}.review{font-size:11px;border:1px solid #c9c4b6;border-radius:20px;padding:7px 13px}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}.concept{border:1px solid #d3ccbc;border-radius:17px;overflow:hidden;background:#fffaf0}.heading{padding:21px 22px 0;display:flex;align-items:center;gap:12px}.letter{width:31px;height:31px;border:1px solid #c9c4b6;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:bold}h2{font:23px/1.2 Georgia,serif;margin:0}.mood{color:#777c6b;font-size:12px;margin:8px 22px 0}.hero{height:245px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:17px}.hero>svg{width:125px;height:125px}.hero .wordmark>svg{display:none}.wordmark{display:inline-flex;align-items:center;gap:10px;font:38px/1 Georgia,serif;letter-spacing:-1.3px}.wordmark>svg{width:35px;height:35px;flex-shrink:0}.examples{padding:0 22px 21px}.label{font-size:9px;text-transform:uppercase;letter-spacing:1.4px;color:#727563;margin:12px 0 8px}.site-header{border:1px solid #d8d1c1;border-radius:8px;padding:12px;background:#f4efe4;display:flex;justify-content:space-between;align-items:center}.site-header .wordmark{font-size:24px;letter-spacing:-.8px}.site-header .wordmark>svg{width:29px;height:29px}.nav{font-size:10px;display:flex;gap:11px}.nav strong{border-bottom:2px solid #b59966;padding-bottom:3px}.tabs{display:flex;gap:5px;padding:9px;background:#e8e7df;border-radius:8px}.tab{height:30px;background:#fffdf8;border-radius:6px;padding:6px 9px;display:flex;align-items:center;gap:6px;font-size:11px;flex:1}.tab svg{width:16px;height:16px}.tab img{width:16px;height:16px}.sizes{display:flex;align-items:center;gap:20px;height:72px}.sizes .small{width:16px;height:16px}.sizes .medium{width:32px;height:32px}.sizes .app{width:56px;height:56px}.sizes .dark{margin-left:auto;display:grid;place-items:center;width:62px;height:62px;background:#192b27;border-radius:11px}.sizes .dark svg{width:40px;height:40px}.palette{display:flex;gap:6px;align-items:center;margin:13px 0}.swatch{width:24px;height:10px;border:1px solid #0001;border-radius:8px}.description{font-size:12px;line-height:1.65;color:#697064;min-height:42px;margin:12px 0 0}.games{margin-top:24px;border-top:1px solid #c9c4b6;padding-top:20px;display:flex;align-items:center;justify-content:space-between;gap:24px}.games-copy{max-width:290px;flex-shrink:0}.games-copy h3{font:23px/1.2 Georgia,serif;margin:5px 0 7px}.games-copy p{font-size:12px;color:#697064;margin:0}.game-row{display:flex;justify-content:space-between;gap:13px;flex:1}.game{display:flex;flex-direction:column;align-items:center;gap:9px;text-align:center;font-size:10px;max-width:75px}.game img{width:32px;height:32px}.footnote{font-size:10px;color:#7d8074;margin-top:18px}@media(max-width:800px){.grid{grid-template-columns:1fr}.wrap{padding:24px}.games{flex-direction:column}.game-row{flex-wrap:wrap}header{align-items:start;gap:12px}.review{display:none}}
</style></head><body><main class="wrap"><header><div><div class="eyebrow">ZenPlay / identity exploration</div><h1>A good place to play.</h1><p>Three logo directions, shown at the sizes that matter.</p></div><span class="review">Local concepts · choose a direction</span></header><div class="grid">${concepts.map(concept => `<section class="concept"><div class="heading"><span class="letter">${concept.id.toUpperCase()}</span><h2>${concept.name}</h2></div><p class="mood">${concept.mood}</p><div class="hero">${concept.mark}${logo(concept)}</div><div class="examples"><div class="label">In the site header</div><div class="site-header">${logo(concept)}<span class="nav"><strong>Games</strong><span>Menu</span></span></div><div class="label">Browser tabs · site and individual game</div><div class="tabs"><span class="tab">${concept.mark}ZenPlay</span><span class="tab"><img alt="" src="data:image/png;base64,${games[0].image}">Solitaire</span></div><div class="label">16px favicon / 32px / app / on dark</div><div class="sizes"><span class="small">${concept.mark}</span><span class="medium">${concept.mark}</span><span class="app">${concept.mark}</span><span class="dark">${concept.mark}</span></div><div class="palette">${concept.colours.map(colour => `<span class="swatch" style="background:${colour}"></span>`).join('')}</div><p class="description">${concept.description}</p></div></section>`).join('')}</div><section class="games"><div class="games-copy"><div class="eyebrow">Their own little identities</div><h3>One favicon for every game.</h3><p>Existing game icons stay individual, whichever ZenPlay logo you choose.</p></div><div class="game-row">${games.map(game => `<div class="game"><img alt="" src="data:image/png;base64,${game.image}"><span>${game.name}</span></div>`).join('')}</div></section><p class="footnote">Original editable SVG concepts. Existing game artwork shown for context. No live site or application assets changed.</p></main></body></html>`
await writeFile(new URL('index.html', output), html)
const server = createServer((_request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  response.end(html)
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const browser = await openBrowser()
try {
  await browser.viewport(1380, 1040, false)
  await browser.navigate(`http://127.0.0.1:${server.address().port}/`)
  await browser.evaluate('document.fonts.ready')
  await browser.screenshot(new URL('brand-concepts.png', output), true)
  console.log(new URL('brand-concepts.png', output).pathname)
} finally { await browser.close(); server.close() }
