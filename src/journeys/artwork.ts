import type { ProgressionRecord } from '../progression/types.ts'
import { journeyProgress, sceneForWeek, validWeek, weekLabel, type JourneyTrail } from './catalogue.ts'
import { expandedJourneyArtwork } from './expandedArtwork.ts'

// Original, self-contained vector scenes. Only validated ISO weeks and static copy
// enter the SVG; exports contain no name, account or other private profile data.
const escape = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const journeyArtwork = (week: string, keepsake = false, trail: JourneyTrail = 'classic'): string => {
  if (!validWeek(week)) throw new Error('Unknown journey edition')
  const scene = sceneForWeek(week, trail)
  if (trail !== 'classic') return expandedJourneyArtwork(scene, weekLabel(week), keepsake)
  const colours = scene.id === 'shore' ? ['#dbe6df','#719d9c','#3e7777','#f4e1ba'] : scene.id === 'woodland' ? ['#d5dfc4','#839774','#3f624d','#f2dbad'] : ['#e2e7cc','#93aa85','#456f54','#f4dfb3']
  const flowers = [[90,230],[510,180],[540,280],[130,135],[445,110]].map(([x,y],i) => scene.id === 'shore'
    ? `<path d="M${x-15} ${y}q15-27 30 0l-15 17Z" fill="${i%2 ? '#e7d2b0' : '#fff0ce'}" stroke="#b79e73" stroke-width="2"/>`
    : `<g transform="translate(${x} ${y})"><path d="M0 27V-10m0 22q-25-24-23-3 5 16 23 10m0-17q24-21 22-1-4 11-22 9" stroke="${colours[2]}" stroke-width="4" fill="${colours[1]}"/><g fill="${i%2 ? '#fff7d5' : '#d4a473'}"><ellipse rx="7" ry="15" cy="-15"/><ellipse rx="15" ry="7" cy="-15"/></g><circle cy="-15" r="5" fill="#94753f"/></g>`).join('')
  const trees = scene.id === 'woodland' ? `<g stroke="#5c6744" stroke-width="9"><path d="M80 270V75m475 190V55"/></g><g fill="#739073"><circle cx="80" cy="85" r="56"/><circle cx="555" cy="76" r="61"/><circle cx="35" cy="112" r="39"/><circle cx="603" cy="110" r="35"/></g>` : ''
  const waves = scene.id === 'shore' ? `<path d="M0 170Q160 105 320 160T640 130V0H0Z" fill="#b5ceca"/><path d="M0 180q160-65 320-10t320-25" stroke="#f5f3d9" stroke-width="9" fill="none"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 640 400"><title>${escape(scene.name)} · ${escape(weekLabel(week))}</title><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${colours[0]}"/><stop offset="1" stop-color="#f3ead5"/></linearGradient></defs><rect width="640" height="400" rx="22" fill="url(#sky)"/><circle cx="460" cy="75" r="32" fill="#fff2c9"/><path d="M0 190Q160 100 330 175T640 160V350H0Z" fill="${colours[1]}"/><path d="M0 235Q200 155 360 225T640 200V350H0Z" fill="${colours[2]}"/>${waves}${trees}<path d="M287 335C202 273 421 259 335 213S238 147 318 115" stroke="${colours[3]}" stroke-width="38" stroke-linecap="round" fill="none"/>${flowers}<g fill="#fff8de" stroke="#8e774d" stroke-width="2">${[[290,307],[332,250],[318,195],[298,132]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y+4}" text-anchor="middle" stroke="none" fill="#37563f" font-family="Arial,sans-serif" font-size="12">${i+1}</text>`).join('')}</g><path d="M30 347h580" stroke="#bcb092"/><text x="32" y="373" fill="#294637" font-family="Georgia,serif" font-size="20">${escape(keepsake ? scene.keepsake : scene.name)}</text><text x="608" y="372" text-anchor="end" fill="#4e6652" font-family="Arial,sans-serif" font-size="12">${escape(weekLabel(week))}</text></svg>`
}
export const keepsakeSvg = (record: ProgressionRecord | null, week: string, trail: JourneyTrail = 'classic'): string => {
  if (!journeyProgress(record, week, trail).finished) throw new Error('Finish all four journey stops to collect this keepsake.')
  return journeyArtwork(week, true, trail)
}
