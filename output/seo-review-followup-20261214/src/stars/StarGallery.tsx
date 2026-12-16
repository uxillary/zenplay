import { useRef, useState, type ReactNode } from 'react'
import { StarArtwork } from './StarBadge'
import { StarInspector } from './StarInspector'
import { starChapters } from './collection'
import { galleryForms, type StarGalleryView } from './lookbook'
import { chapterComplete, chapterDescriptions, starSettings } from './presentation'
import { starPrice, starStage, starStages } from './model'
import type { useProfileStars } from './useProfileStars'
import type { Achievement } from '../progression/catalogue'

type Props = { stars: ReturnType<typeof useProfileStars>; expanded: boolean; selected: string; preview: string | null; name?: string; keepsake?: Achievement | null; onToggle: () => void; onPreview: (id: string) => void; onWear: (id: string) => boolean; onClose: () => void; onSignIn: () => void; feedback:ReactNode;feedbackAnchor:string|null }
export const StarGallery = ({ stars, expanded, selected, preview, name, keepsake, onToggle, onPreview, onWear, onClose, onSignIn,feedback,feedbackAnchor }: Props) => {
  const [chapter, setChapter] = useState<number | null>(null), [view, setView] = useState<StarGalleryView>('all')
  const [wasExpanded, setWasExpanded] = useState(expanded)
  const container = useRef<HTMLDivElement>(null)
  if (wasExpanded !== expanded) { setWasExpanded(expanded); setChapter(null); setView('all') }
  const ownedStage = starStage(stars.count)
  const start = Math.floor((ownedStage ? starStages.indexOf(ownedStage) : 0) / 5) * 5
  const displayed = expanded ? galleryForms(stars.count,chapter,view,stars.favourites.map(form => form.id)) : starStages.slice(start,start + 5)
  const inspected = displayed.find(form => form.id === preview)
  const feedbackForm = displayed.find(form=>form.id===feedbackAnchor)
  const feedbackChapter = feedbackForm ? Math.floor(starStages.indexOf(feedbackForm)/5) : -1
  const focusCard = (id: string) => requestAnimationFrame(() => (container.current?.querySelector<HTMLButtonElement>(`[data-star-stage="${id}"]`) ?? container.current?.querySelector<HTMLSelectElement>('[data-gallery-view]'))?.focus({preventScroll:true}))
  const inspect = (id: string, direction?: 'previous' | 'next') => {
    onPreview(id)
    requestAnimationFrame(() => {
      const inspector = container.current?.querySelector<HTMLElement>('[data-gallery-inspector]')
      const control = direction ? inspector?.querySelector<HTMLButtonElement>(`[data-inspector-${direction}]`) : null
      ;(control && !control.disabled ? control : inspector?.querySelector<HTMLElement>('h4'))?.focus({preventScroll:true})
      inspector?.scrollIntoView({block:'nearest'})
    })
  }
  return <div className="zp-stars-evolution" ref={container}>
    <div className="zp-stars-gallery-heading"><div><p className="zp-stars-eyebrow">{expanded ? 'The full constellation' : 'Your next little discoveries'}</p><span className="zp-stars-gallery-caption">20 gemstone forms to discover</span></div><button type="button" className="zp-stars-text-button" aria-expanded={expanded} aria-controls="star-stage-gallery" onClick={onToggle}>{expanded ? 'Show fewer' : 'See all 20 stars'}</button></div>
    {expanded ? <div className="zp-stars-gallery-controls" data-gallery-controls><div role="group" aria-label="Choose a collection chapter"><button type="button" aria-pressed={chapter === null} data-gallery-chapter="all" onClick={() => setChapter(null)}>All chapters</button>{starChapters.map((chapterName,index) => <button type="button" key={chapterName} aria-pressed={chapter === index} data-gallery-chapter={index} onClick={() => setChapter(index)}>{chapterName}</button>)}</div><label>Show forms<select data-gallery-view value={view} onChange={event => setView(event.target.value as StarGalleryView)}><option value="all">All forms</option><option value="unlocked">Unlocked forms</option><option value="favourites">My favourites</option></select></label><p>{displayed.length} {displayed.length === 1 ? 'form' : 'forms'} shown{stars.checked ? ' · '+starStages.filter(form=>form.minimum<=stars.count).length+' of 20 unlocked' : ' · Sign in online to check unlocked forms'}</p></div> : null}
    {!displayed.length ? <div className="zp-stars-gallery-empty" role="status"><p>{view === 'favourites' ? 'No favourite jewels in this selection.' : 'No verified unlocked forms in this selection.'}</p><button type="button" className="zp-stars-text-button" onClick={() => {setChapter(null);setView('all')}}>Show all forms</button></div> : null}
    <div id="star-stage-gallery" className="zp-stars-trays" role="group" aria-label="Preview star appearances">{starChapters.map((chapterName,index) => {
      const forms=displayed.filter(form=>Math.floor(starStages.indexOf(form)/5)===index)
      if (!forms.length) return null
      const reached=starStages.slice(index*5,index*5+5).filter(form=>stars.checked&&form.minimum<=stars.count).length
      return <section className="zp-stars-tray" data-star-chapter={index} data-complete={chapterComplete(stars.count,index)} key={chapterName} aria-label={chapterName}><header><h3>{chapterName}</h3><span>{reached} / 5 forms</span></header><p className="zp-stars-tray-story">{chapterDescriptions[index]}</p><div className="zp-stars-stages zp-stars-stages--chapter">{forms.map(form=><button type="button" key={form.id} data-star-stage={form.id} aria-pressed={selected===form.id} onClick={()=>inspect(form.id)}><StarArtwork stage={form}/><strong>{form.name}</strong><span>{form.minimum} {form.minimum===1?'star':'stars'}</span><span className="zp-stars-stage-price">{starPrice(form.minimum)} total</span><span className="zp-stars-stage-state">{stars.checked&&stars.count>=form.minimum?stars.visible&&stars.worn?.id===form.id?'Wearing':'Unlocked':stars.preferences.goal===form.id?'Pinned goal':'Preview'}</span></button>)}</div>
        {inspected && forms.some(form=>form.id===inspected.id) ? <StarInspector stage={inspected} forms={displayed} stars={stars} name={name} keepsake={keepsake} onInspect={inspect} onWear={onWear} onSignIn={onSignIn} onClose={worn=>{onClose();if(worn)requestAnimationFrame(()=>{const status=container.current?.querySelector<HTMLElement>('[data-appearance-feedback] p');status?.focus({preventScroll:true});status?.scrollIntoView({block:'nearest'})});else focusCard(inspected.id)}} onFavourite={()=>{const ids=stars.favourites.map(form=>form.id);stars.savePreferences({favourites:ids.includes(inspected.id)?ids.filter(id=>id!==inspected.id):[...ids,inspected.id]});focusCard(inspected.id)}}/> : null}
        {feedbackChapter===index ? feedback : null}
        <p className="zp-stars-tray-benefit">{chapterComplete(stars.count,index)?'Complete · '+starSettings[index+1].name+' display unlocked':'Complete this tray to unlock the '+starSettings[index+1].name+' display.'}</p></section>
    })}</div>
    {feedbackChapter===-1 ? feedback : null}
    <p className="zp-stars-small">£2 per star · tap a form to inspect it here</p>
  </div>
}
