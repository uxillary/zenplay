import { StarPortrait } from './StarPortrait'
import { ProfileLook } from './ProfileLook'
import { starPrice, starStages, type StarStage } from './model'
import { starStories } from './presentation'
import type { useProfileStars } from './useProfileStars'
import type { Achievement } from '../progression/catalogue'

type Props = {
  stage: StarStage; forms: readonly StarStage[]; stars: ReturnType<typeof useProfileStars>; name?: string; keepsake?: Achievement | null
  onInspect: (id: string, direction?: 'previous' | 'next') => void; onWear: (id: string) => boolean; onClose: (worn?:boolean) => void; onSignIn: () => void; onFavourite: () => void
}
export const StarInspector = ({ stage, forms, stars, name, keepsake, onInspect, onWear, onClose, onSignIn, onFavourite }: Props) => {
  const index = forms.findIndex(form => form.id === stage.id)
  const owned = stars.checked && stars.count >= stage.minimum
  const favourite = stars.favourites.some(form => form.id === stage.id)
  const remaining = Math.max(0, stage.minimum - stars.count)
  return <section className="zp-stars-inspector" data-gallery-inspector={stage.id} aria-labelledby="star-inspector-title" onKeyDown={event => {if (event.key === 'Escape') {event.stopPropagation(); onClose()}}}>
    <header><div><p className="zp-stars-eyebrow">A closer look · Form {starStages.indexOf(stage) + 1} of 20</p><h4 id="star-inspector-title" tabIndex={-1}>{stage.name}</h4></div><button type="button" data-close-star-inspector aria-label="Close star preview" onClick={()=>onClose()}>×</button></header>
    <div className="zp-stars-inspector-lead"><StarPortrait key={stage.id} stage={stage} small/><div><p>{starStories[stage.id]}</p><p className="zp-stars-small">{owned ? 'Unlocked. Wear it with your current display setting.' : stars.checked ? `${remaining} more ${remaining === 1 ? 'star' : 'stars'} · ${starPrice(remaining)} to reach this form.` : `Collection milestone: ${stage.minimum} ${stage.minimum === 1 ? 'star' : 'stars'} · ${starPrice(stage.minimum)} total. Sign in to check your remaining cost.`}</p></div></div>
    <ProfileLook name={name} stage={stage} setting={stars.setting} keepsake={keepsake} count={stars.checked ? Math.max(stars.count,stage.minimum) : stage.minimum} label="Try it beside your name" preview />
    <div className="zp-stars-inspector-actions">{owned ? <><button type="button" className="zp-stars-buy" data-gallery-wear onClick={() => { if (onWear(stage.id)) onClose(true) }}>Wear this form</button><button type="button" className="zp-stars-text-button" data-gallery-favourite disabled={!favourite && stars.favourites.length >= 3} onClick={onFavourite}>{favourite ? 'Remove favourite' : 'Favourite this form'}</button></> : stars.checked && stars.account ? <button type="button" className="zp-stars-buy" data-gallery-pin disabled={stars.preferences.goal === stage.id} onClick={() => stars.savePreferences({goal:stage.id})}>{stars.preferences.goal === stage.id ? 'Pinned as your goal' : 'Pin as my goal'}</button> : <button type="button" className="zp-stars-text-button" data-inspector-signin onClick={onSignIn}>Sign in to check my collection</button>}</div>
    {owned && !favourite && stars.favourites.length >= 3 ? <p className="zp-stars-small">Your shelf has three favourites. Remove one to make room for another.</p> : null}
    <nav className="zp-stars-inspector-navigation" aria-label="Browse the selected forms"><button type="button" data-inspector-previous disabled={index <= 0} onClick={() => onInspect(forms[index - 1].id, 'previous')}>← Previous</button><span>{index + 1} of {forms.length} shown</span><button type="button" data-inspector-next disabled={index >= forms.length - 1} onClick={() => onInspect(forms[index + 1].id, 'next')}>Next →</button></nav>
  </section>
}
