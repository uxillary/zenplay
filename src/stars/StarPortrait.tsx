import type { CSSProperties } from 'react'
import { StarArtwork } from './StarBadge'
import { starAccent } from './collection'
import type { StarStage } from './model'

// Display lighting belongs to the portrait, never the tiny profile badge.
export const StarPortrait = ({stage,small=false}: {stage:StarStage;small?:boolean}) => <span className={'zp-star-portrait'+(small?' zp-star-portrait--small':'')} data-star-portrait={stage.id} aria-hidden="true" style={{'--gem-light':starAccent(stage)} as CSSProperties}><StarArtwork stage={stage}/></span>
