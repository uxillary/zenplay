import { useId, useState } from 'react'
import { artworkUrl, emblemFor, type EmblemMotif } from '../progression/artwork'

const Motif = ({ motif }: { motif: EmblemMotif }) => {
  switch (motif) {
    case 'card': return <g transform="rotate(-12 58 52)"><rect x="39" y="29" width="37" height="51" rx="4" fill="var(--emblem-brass-dark)" stroke="none" opacity=".4" /><rect x="39" y="27" width="37" height="51" rx="4" fill="currentColor" stroke="var(--emblem-brass-light)" /><path d="M58 39c-4 6-13 10-13 16a6 6 0 0 0 11 4l-3 9h10l-3-9a6 6 0 0 0 11-4c0-6-9-10-13-16Z" fill="var(--emblem-enamel)" stroke="none" /><path d="M44 35h3m21 35h3" stroke="var(--emblem-enamel)" /><path d="M43 30h27" stroke="var(--emblem-ink)" strokeWidth="1" opacity=".7" /></g>
    case 'tiles': return <><rect x="29" y="34" width="29" height="41" rx="4" fill="currentColor" opacity=".55" /><rect x="57" y="26" width="32" height="45" rx="4" fill="currentColor" /><path d="M36 44h14m-14 8h14m-7-14v25m22-25 15 20m0-20L65 58" stroke="var(--emblem-enamel)" strokeWidth="3" /><path d="M61 75h25" stroke="var(--emblem-brass-light)" /></>
    case 'numbers': return <><rect x="33" y="27" width="54" height="51" rx="5" fill="currentColor" /><path d="M51 27v51m18-51v51M33 44h54M33 61h54" stroke="var(--emblem-enamel)" strokeWidth="2" /><path d="m56 52 4 4 6-8" stroke="var(--emblem-enamel)" strokeWidth="3.5" /><path d="m40 34 3-2v8m-3 0h6m29 28h6l-4 4h4" stroke="var(--emblem-enamel)" strokeWidth="1.8" /></>
    case 'words': return <><path d="M32 30h49v43H32z" fill="currentColor" opacity=".35" /><rect x="37" y="26" width="49" height="44" rx="3" fill="currentColor" /><path d="M45 36h31M45 46h31M45 56h18" stroke="var(--emblem-enamel)" /><path d="m39 72 40-41 5 5-40 41-8 3Z" fill="var(--emblem-brass-light)" stroke="var(--emblem-brass-dark)" strokeWidth="1.5" /></>
    case 'pairs': return <><path d="M44 71C10 49 31 28 44 42c13-14 34 7 0 29Z" fill="currentColor" opacity=".65" /><path d="M76 63C42 41 63 20 76 34c13-14 34 7 0 29Z" fill="currentColor" /><path d="M63 37q3-7 8-4m-40 12q3-7 8-4" stroke="var(--emblem-brass-light)" strokeWidth="2" /></>
    case 'fifteen': return <><rect x="31" y="25" width="58" height="54" rx="5" fill="currentColor" opacity=".22" strokeWidth="1.5" /><g fill="currentColor" stroke="none"><rect x="35" y="29" width="14" height="13" rx="2" /><rect x="53" y="29" width="14" height="13" rx="2" /><rect x="71" y="29" width="14" height="13" rx="2" /><rect x="35" y="46" width="14" height="13" rx="2" /><rect x="53" y="46" width="14" height="13" rx="2" /><rect x="71" y="46" width="14" height="13" rx="2" /><rect x="35" y="63" width="14" height="12" rx="2" /><rect x="53" y="63" width="14" height="12" rx="2" /></g><path d="m40 33 3-1v6m14-5q6-3 5 1l-5 4h6m12-6h6l-4 3q5 0 3 3h-5" stroke="var(--emblem-enamel)" strokeWidth="1.5" /></>
    case 'noughts': return <><rect x="31" y="25" width="58" height="54" rx="5" fill="currentColor" opacity=".12" strokeWidth="1.5" /><path d="M50 29v46m20-46v46M35 43h50M35 61h50" strokeWidth="1.7" opacity=".65" /><path d="m38 31 8 8m0-8-8 8m28 36-11-10m0 10 11-10" strokeWidth="4" /><circle cx="60" cy="52" r="5.5" strokeWidth="3.5" /><circle cx="79" cy="35" r="4" strokeWidth="3" /></>
    case 'globe': return <><path d="M43 27c-25 21-6 55 24 48m-9-1v7m-10 0h25" stroke="var(--emblem-brass-light)" strokeWidth="3" /><g transform="rotate(-16 62 48)"><circle cx="62" cy="48" r="24" fill="currentColor" fillOpacity=".15" /><ellipse cx="62" cy="48" rx="10" ry="24" strokeWidth="1.8" /><path d="M38 48h48M42 35q20 12 40 0M42 61q20-12 40 0" strokeWidth="1.8" /><path d="M46 34q7-8 17-7" stroke="var(--emblem-brass-light)" strokeWidth="2" /></g></>
    case 'compass': return <><circle cx="60" cy="51" r="26" strokeWidth="1.5" /><path d="m60 22 7 22 22 7-22 7-7 22-7-22-22-7 22-7Z" fill="currentColor" opacity=".4" stroke="none" /><path d="m74 30-10 25-19 17 10-26Z" fill="currentColor" /><path d="m60 51 14-21-10 25Z" fill="var(--emblem-brass-light)" stroke="none" /><circle cx="60" cy="51" r="3" fill="var(--emblem-enamel)" stroke="none" /></>
    case 'best': return <><path d="M60 24 82 32v20c0 12-10 22-22 28-12-6-22-16-22-28V32Z" fill="currentColor" opacity=".3" /><path d="M60 68V35m-13 14 13-14 13 14" strokeWidth="5" /><path d="m32 45-4 4 4 4m56-8 4 4-4 4" stroke="var(--emblem-brass-light)" /></>
    case 'table': return <><path d="m37 51 5 25m41-25-5 25M51 58l-2 18m20-18 2 18" strokeWidth="3.5" /><ellipse cx="60" cy="46" rx="29" ry="14" fill="currentColor" /><ellipse cx="60" cy="44" rx="23" ry="9" stroke="var(--emblem-enamel)" strokeWidth="1.5" /><path d="m60 20 2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1Z" fill="var(--emblem-brass-light)" stroke="none" /></>
    default: return <><path d="m60 23 8 18 20 2-15 14 4 21-17-10-18 10 4-21-15-14 21-2Z" fill="currentColor" stroke="var(--emblem-brass-light)" strokeWidth="1.5" /><path d="m60 23 0 31-29-11 21-2Z" fill="var(--emblem-brass-light)" stroke="none" opacity=".7" /><path d="m60 54 17 24-4-21 15-14Z" fill="var(--emblem-brass-dark)" stroke="none" opacity=".22" /></>
  }
}

// A shallow, pleated edge keeps the silhouette recognisable at profile size.
const rosette = Array.from({ length: 64 }, (_, i) => {
  const angle = i * Math.PI / 32 - Math.PI / 2
  const radius = i % 4 === 0 || i % 4 === 3 ? 45 : 43
  return `${i ? 'L' : 'M'}${(60 + Math.cos(angle) * radius).toFixed(2)} ${(48 + Math.sin(angle) * radius).toFixed(2)}`
}).join(' ') + 'Z'
const pleats = Array.from({ length: 16 }, (_, i) => {
  const angle = i * Math.PI / 8 - Math.PI / 2
  const point = (radius: number, offset = 0) => `${(60 + Math.cos(angle + offset) * radius).toFixed(2)} ${(48 + Math.sin(angle + offset) * radius).toFixed(2)}`
  return `M${point(44.6, -.06)}L${point(40)}L${point(43.6, .07)}Z`
}).join(' ')

export const AchievementEmblem = ({ reference, earned = false, className = '' }: { reference: string; earned?: boolean; className?: string }) => {
  const identity = useId().replaceAll(':', '')
  const url = artworkUrl(reference)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const emblem = emblemFor(reference)
  return <span aria-hidden="true" className={`zp-emblem ${earned ? 'is-earned' : 'is-discoverable'} zp-emblem--${emblem.enamel} ${className}`}>
    {url && url !== failedUrl ? <img src={url} alt="" width="256" height="256" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} /> : <svg viewBox="0 0 120 120" focusable="false">
      <defs>
        <linearGradient id={`${identity}-rim`} x1="0%" y1="0%" x2="85%" y2="100%"><stop stopColor="var(--emblem-brass-dark)" /><stop offset=".23" stopColor="var(--emblem-brass-light)" /><stop offset=".48" stopColor="var(--emblem-brass)" /><stop offset=".72" stopColor="var(--emblem-brass-light)" /><stop offset="1" stopColor="var(--emblem-brass-dark)" /></linearGradient>
        <radialGradient id={`${identity}-enamel`} cx="35%" cy="22%" r="85%"><stop stopColor="var(--emblem-enamel-light)" /><stop offset="1" stopColor="var(--emblem-enamel)" /></radialGradient>
        <linearGradient id={`${identity}-silk`} x1="0%" y1="0%" x2="100%" y2="12%"><stop stopColor="var(--emblem-ribbon-dark)" /><stop offset=".28" stopColor="var(--emblem-ribbon)" /><stop offset=".5" stopColor="var(--emblem-ribbon-light)" /><stop offset=".73" stopColor="var(--emblem-ribbon)" /><stop offset="1" stopColor="var(--emblem-ribbon-dark)" /></linearGradient>
        <linearGradient id={`${identity}-sash`} x1="0%" y1="0%" x2="0%" y2="100%"><stop stopColor="var(--emblem-ribbon-light)" /><stop offset=".35" stopColor="var(--emblem-ribbon)" /><stop offset="1" stopColor="var(--emblem-ribbon-dark)" /></linearGradient>
        <radialGradient id={`${identity}-glaze`} cx="32%" cy="15%" r="80%"><stop stopColor="var(--emblem-ink)" stopOpacity=".12" /><stop offset=".65" stopColor="var(--emblem-ink)" stopOpacity="0" /></radialGradient>
      </defs>
      <g className="zp-emblem-ribbon" fill={`url(#${identity}-silk)`} stroke="var(--emblem-ribbon-dark)" strokeWidth=".7" strokeLinejoin="round">
        <path d="m37 70-13 42 16-8 10 11 13-38Z" />
        <path d="m83 70 13 42-16-8-10 11-13-38Z" />
        <path d="m40 78-10 29 10-6 8 9 9-30m23-2 10 29-10-6-8 9-9-30" fill="none" stroke="var(--emblem-brass-light)" strokeWidth=".8" opacity=".85" />
        <path d="m44 82-7 21m39-21 7 21" fill="none" stroke="var(--emblem-ribbon-light)" strokeWidth="1.8" opacity=".6" />
        <path d="m49 84-6 18m28-18 6 18" fill="none" stroke="var(--emblem-ribbon-dark)" strokeWidth="1" opacity=".7" />
      </g>
      <path d={rosette} fill={`url(#${identity}-rim)`} stroke="var(--emblem-brass-dark)" strokeWidth=".7" />
      <path d={pleats} fill="var(--emblem-brass-light)" opacity=".65" />
      <circle cx="60" cy="48" r="40.5" fill={`url(#${identity}-rim)`} stroke="var(--emblem-brass-light)" strokeWidth=".8" />
      <circle cx="60" cy="48" r="37.3" fill="var(--emblem-brass-dark)" />
      <circle cx="60" cy="48" r="35.7" className="zp-emblem-enamel" fill={`url(#${identity}-enamel)`} stroke="var(--emblem-brass-light)" strokeWidth=".8" />
      <path d="M27 50a33 33 0 0 0 56 22" fill="none" stroke="var(--emblem-brass-dark)" strokeWidth="1.4" opacity=".4" />
      <circle cx="60" cy="48" r="32.5" fill="none" stroke="var(--emblem-brass-light)" strokeWidth=".65" opacity=".55" />
      <path d="M29 43a32 32 0 0 1 48-22" fill="none" stroke="var(--emblem-ink)" strokeWidth="1.3" strokeLinecap="round" opacity=".35" />
      <g className="zp-emblem-motif" transform="translate(10.8 4.3) scale(.82)" stroke="currentColor" fill="none" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><Motif motif={emblem.motif} /></g>
      <circle cx="60" cy="48" r="35" fill={`url(#${identity}-glaze)`} />
      <path d="m32 79 8-7v17l-8-4Zm56 0-8-7v17l8-4Z" fill="var(--emblem-ribbon-dark)" stroke="var(--emblem-brass-dark)" strokeWidth=".6" />
      <path d="M38 77q22 9 44 0v17q-22 9-44 0Z" fill="var(--emblem-ribbon-dark)" opacity=".4" />
      <path d="M38 75q22 9 44 0v17q-22 9-44 0Z" fill={`url(#${identity}-sash)`} stroke="var(--emblem-brass-light)" strokeWidth=".8" />
      <path d="M40 78q20 7 40 0m-40 11q20 7 40 0" fill="none" stroke="var(--emblem-brass-light)" strokeWidth=".6" opacity=".7" />
      <path d="M40 80v6m40-6v6" fill="none" stroke="var(--emblem-brass-light)" strokeWidth=".7" opacity=".65" />
      <text x="60" y="89" textAnchor="middle" fontFamily="Georgia,serif" fontSize="9" fontWeight="bold" fill="var(--emblem-ink)">{emblem.mark ?? '✦'}</text>
    </svg>}
  </span>
}
