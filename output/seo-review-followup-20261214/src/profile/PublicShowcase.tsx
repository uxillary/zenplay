import { useEffect, useState } from 'react'
import { starStages } from '../stars/model'
import { StarArtwork } from '../stars/StarBadge'
import { bonusCollections, validShowcaseSlug, type PublicShowcase as Showcase } from './collection'
import { readPublicShowcase } from './showcaseBrowser'
import { CollectionArtwork } from './CollectionArtwork'
import { RoomIcon } from '../components/RoomIcon'

export const ShowcaseCard = ({ showcase, preview = false }: { showcase: Showcase; preview?: boolean }) => {
  const star = starStages.find(stage => stage.id === showcase.starForm)
  const items = bonusCollections.filter(item => showcase.collectionIds.includes(item.id))
  return <article className="zp-showcase-card" aria-label={preview ? 'Public showcase preview' : 'Public collection'}>
    <header><p>{preview ? 'Visitor preview · only visible to you' : 'A ZenPlay collection'}</p><span className="zp-showcase-avatar" aria-hidden="true">{showcase.displayName.slice(0, 1).toUpperCase()}</span><h2>{showcase.displayName}</h2><span>A little collection. A little more me.</span></header>
    {star ? <section className="zp-showcase-signature"><StarArtwork stage={star} /><div><p>Signature star</p><h3>{star.name}</h3></div></section> : null}
    {items.length ? <section className="zp-showcase-collections"><h3>On the collection shelf</h3><div>{items.map(item => <article key={item.id}><CollectionArtwork kind={item.kind} /><h4>{item.name}</h4><p>{item.detail}</p></article>)}</div></section> : <p className="zp-showcase-empty">A quiet corner for favourite things.</p>}
    <footer><RoomIcon name="leaf" /><span>Familiar games. Always ad-free.</span><a href="/privacy/">Privacy &amp; contact</a><a href="/">Play at ZenPlay <RoomIcon name="arrow" /></a></footer>
  </article>
}

export const PublicShowcasePage = ({ slug }: { slug?: string }) => {
  const [state, setState] = useState<{ slug?: string; data: Showcase | null; error: boolean }>({ data: null, error: false })
  useEffect(() => {
    let active = true
    if (validShowcaseSlug(slug)) void readPublicShowcase(slug).then(data => { if (active) setState({ slug, data, error: false }) }).catch(() => { if (active) setState({ slug, data: null, error: true }) })
    return () => { active = false }
  }, [slug])
  const data = state.slug === slug ? state.data : null
  return <section className="zp-public-showcase-page"><a className="zp-utility-back" href="/"><RoomIcon name="back" />ZenPlay games</a>{import.meta.env.DEV && import.meta.env.VITE_PROFILE_HUB_PREVIEW === 'true' && ['127.0.0.1', 'localhost'].includes(location.hostname) ? <p className="zp-hub-demo-label">Local showcase demo · simulated purchases · no real money.</p> : null}<h1 data-screen-heading tabIndex={-1}>Player collection</h1>
    {data ? <ShowcaseCard showcase={data} /> : !validShowcaseSlug(slug) || state.slug === slug && state.error ? <div className="zp-hub-empty"><RoomIcon name="shield" /><div><h2>This collection isn’t available.</h2><p>The player may have made it private, or sharing may be unavailable. You can still enjoy every free game.</p><a href="/">Find a game →</a></div></div> : <p role="status">Opening this collection…</p>}
  </section>
}
