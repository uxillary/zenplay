import type { CSSProperties } from 'react'
import type { AppSettings, SolitaireCollection } from '../../../lib/settings'
import heritageManifest from './heritage.generated.json' with { type: 'json' }
import { classicArtwork, type SolitaireArtworkPack } from './artworkPack'

const required = ['clubs','diamonds','hearts','spades'].flatMap(suit => ['jack','queen','king'].map(rank => `${rank}_of_${suit}`)).concat(['back-blue','back-red'])
type Asset = { file: string; bytes: number }
const assets: Record<string, Asset> = heritageManifest.assets
export const heritageAvailable = heritageManifest.selectable && heritageManifest.errors.length === 0 && heritageManifest.cardBytes <= 700000 && required.every(id => assets[id] && assets[id].bytes <= 80000)
export const heritageArtwork: SolitaireArtworkPack = { courtRoot:'/cards/heritage',courtFormat:'webp',available:Object.keys(assets),artOnly:true,revision:heritageManifest.revision }
export const collections: { id: SolitaireCollection; label: string; description: string; artwork: SolitaireArtworkPack }[] = [
  {id:'classic',label:'Classic',description:'Familiar English courts',artwork:classicArtwork},
  ...(heritageAvailable ? [{id:'heritage' as const,label:'Heritage',description:'Original illustrated courts',artwork:heritageArtwork}] : []),
]
export const collectionFor = (id: SolitaireCollection) => collections.find(collection => collection.id === id) ?? collections[0]
export const heritageUrl = (id: string) => `/cards/heritage/${assets[id]?.file ?? `${id}.webp`}?v=${heritageManifest.revision}`
export const appearanceStyle = (settings: AppSettings): CSSProperties => ({
  ...(heritageAvailable && settings.solitaireCardBack.startsWith('heritage-') && !settings.highContrast ? {'--zen-card-back-image':`url("${heritageUrl(settings.solitaireCardBack.replace('heritage-','back-'))}")`} : {}),
  ...(settings.highContrast ? {'--zen-card-back-image':'url("/cards/english-pattern/back-high-contrast.svg")'} : {}),
}) as CSSProperties
