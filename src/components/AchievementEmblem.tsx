import { useId, useState } from 'react'
import { artworkUrl, emblemFor, type EmblemMotif } from '../progression/artwork'

const Motif = ({ motif }: { motif: EmblemMotif }) => {
  switch (motif) {
    case 'card': return <><rect x="38" y="27" width="36" height="49" rx="4" transform="rotate(-12 56 52)" /><path d="M58 35c-5 8-16 13-16 20a8 8 0 0 0 14 5l-3 9h10l-3-9a8 8 0 0 0 14-5c0-7-11-12-16-20Z" fill="currentColor" stroke="none" /></>
    case 'tiles': return <><rect x="30" y="30" width="29" height="43" rx="4" /><rect x="62" y="25" width="29" height="43" rx="4" /><path d="M39 40h11m-11 8h11m-7-12v25m26-25 14 17m0-17L69 53" /></>
    case 'numbers': return <><rect x="31" y="26" width="58" height="51" rx="3" /><path d="M50 26v51m20-51v51M31 43h58M31 60h58" /><path d="M37 34h7m-5-4v9m18 10 5 7m-5 0 5-7m14 18h7" /></>
    case 'words': return <><rect x="29" y="26" width="62" height="51" rx="3" /><path d="M39 39h42M39 51h42M39 63h26" /><path d="m36 66 44-31" strokeWidth="8" opacity=".35" /></>
    case 'pairs': return <><path d="M39 68c-24-18-14-36 0-24 14-12 24 6 0 24Zm42-10c-24-18-14-36 0-24 14-12 24 6 0 24Z" /><path d="M48 35 70 29m-19 45 19-6" opacity=".6" /></>
    case 'fifteen': return <><rect x="30" y="25" width="60" height="54" rx="4" /><path d="M50 25v54m20-54v54M30 43h60M30 61h60" /><path d="M76 67h9v7h-9Z" fill="currentColor" stroke="none" /><path d="m36 34 3-3v7m17 10h7l-7 7h7m12-24h8l-8 7h8" /></>
    case 'noughts': return <><path d="M49 25v53m23-53v53M28 43h65M28 61h65m-56-30 7 7m0-7-7 7m40 30 8 7m0-7-8 7" /><circle cx="60" cy="52" r="6" /><circle cx="37" cy="69" r="5" /></>
    case 'globe': return <><circle cx="60" cy="51" r="27" /><ellipse cx="60" cy="51" rx="12" ry="27" /><path d="M33 51h54M39 35c15 8 27 8 42 0M39 67c15-8 27-8 42 0" /></>
    case 'compass': return <><circle cx="60" cy="51" r="27" /><path d="m74 29-7 29-23 15 8-29Z" /><path d="m60 23 1 9m26 19h-9M60 78v-9M33 51h9" /><circle cx="60" cy="51" r="4" /></>
    case 'best': return <><path d="M44 76h33M60 74V30m-17 17 17-18 17 18M36 61l-5 7 7 4m44-11 5 7-7 4" /><path d="m40 31 3-7m36 7-3-7M53 20h14" /></>
    case 'table': return <><path d="M30 44c0-23 60-23 60 0s-60 23-60 0Zm3 2 7 30m47-30-7 30M49 57l-2 19m24-19 2 19" /><path d="m51 30 7-9 8 9m-17 9h24" /></>
    default: return <><path d="m60 23 8 18 20 2-15 14 4 21-17-10-18 10 4-21-15-14 21-2Z" /><path d="M29 68c-5-12-6-23-1-35m63 35c5-12 6-23 1-35" /></>
  }
}

export const AchievementEmblem = ({ reference, earned = false, className = '' }: { reference: string; earned?: boolean; className?: string }) => {
  const identity = useId().replaceAll(':', '')
  const url = artworkUrl(reference)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const emblem = emblemFor(reference)
  return <span aria-hidden="true" className={`zp-emblem ${earned ? 'is-earned' : 'is-discoverable'} zp-emblem--${emblem.enamel} ${className}`}>
    {url && url !== failedUrl ? <img src={url} alt="" width="256" height="256" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} /> : <svg viewBox="0 0 120 120" focusable="false">
      <defs><linearGradient id={`${identity}-rim`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="var(--emblem-brass-light)" /><stop offset=".5" stopColor="var(--emblem-brass)" /><stop offset="1" stopColor="var(--emblem-brass-dark)" /></linearGradient><linearGradient id={`${identity}-enamel`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="var(--emblem-enamel-light)" /><stop offset="1" stopColor="var(--emblem-enamel)" /></linearGradient></defs>
      <path className="zp-emblem-ribbon" d="m34 77-9 30 20-7 12 12 4-34m25-1 9 30-20-7-12 12-4-34" />
      <circle cx="60" cy="52" r="44" fill={`url(#${identity}-rim)`} stroke="var(--emblem-brass-dark)" strokeWidth="1.5" />
      <circle cx="60" cy="52" r="39" className="zp-emblem-enamel" fill={`url(#${identity}-enamel)`} stroke="var(--emblem-brass-light)" strokeWidth="1.5" />
      <circle cx="60" cy="52" r="35.5" fill="none" stroke="var(--emblem-ink)" strokeWidth=".8" opacity=".4" strokeDasharray="1 5" />
      <g className="zp-emblem-motif" stroke="currentColor" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><Motif motif={emblem.motif} /></g>
      <path d="m41 83 19-5 19 5-2 17H43Z" fill={`url(#${identity}-rim)`} stroke="var(--emblem-brass-dark)" />
      <text x="60" y="94" textAnchor="middle" fontFamily="Georgia,serif" fontSize="10" fill="var(--emblem-letter)">{emblem.mark ?? '✦'}</text>
    </svg>}
  </span>
}
