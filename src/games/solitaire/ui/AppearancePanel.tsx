import type { AppSettings } from '../../../lib/settings'
import { defaultSettings } from '../../../lib/settings'
import { CardView } from './CardView'
import { ArtworkContext } from './artworkContext'
import { appearanceStyle, collections, collectionFor, heritageAvailable, heritageUrl } from './collections'
import { RewardChoices } from '../../../components/RewardChoices'
import { useRewards } from '../../../rewards/context'
import { equippedReward } from '../../../rewards/catalogue'

type Props = { settings: AppSettings; onSettingChange: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void }
const tables = [
  {id:'classic-green',label:'Classic green',colour:'#194f3b'},
  {id:'midnight-blue',label:'Midnight blue',colour:'#182d45'},
  {id:'burgundy',label:'Burgundy',colour:'#512938'},
] as const
const classicBacks = [
  {id:'classic-blue',label:'Classic blue',src:'/cards/english-pattern/back.svg'},
  {id:'traditional-red',label:'Traditional red',src:'/cards/english-pattern/back-red.svg'},
  {id:'high-contrast',label:'High contrast',src:'/cards/english-pattern/back-high-contrast.svg'},
] as const
const backs = [...classicBacks,...(heritageAvailable ? [
  {id:'heritage-blue' as const,label:'Heritage blue',src:heritageUrl('back-blue')},
  {id:'heritage-red' as const,label:'Heritage red',src:heritageUrl('back-red')},
] : [])]
const queen = {id:'preview-queen',rank:'Q' as const,suit:'hearts' as const,faceUp:true}
const ten = {id:'preview-ten',rank:'10' as const,suit:'spades' as const,faceUp:true}

export const AppearancePanel = ({settings,onSettingChange}:Props) => {
  const rewardData = useRewards()
  const chooseFree = async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    const slot = key === 'solitaireTableTheme' ? 'solitaire-surface' : 'solitaire-back'
    if (!equippedReward(rewardData.record, slot) || await rewardData.equip(slot, null)) onSettingChange(key, value)
  }
  return <div className="zen-appearance-panel">
  <ArtworkContext.Provider value={collectionFor(settings.solitaireCollection).artwork}>
    <div className="zen-appearance-preview" data-table-theme={settings.solitaireTableTheme} data-card-style={settings.solitaireCardStyle} data-card-back={settings.solitaireCardBack} style={appearanceStyle(settings)} role="img" aria-label="Live preview: Queen of Hearts, 10 of Spades and selected card back">
      <CardView card={queen} cardFaces={settings.solitaireCardFaces}/><CardView card={ten} cardFaces={settings.solitaireCardFaces}/><CardView card={{...queen,faceUp:false}}/>
    </div>
  </ArtworkContext.Provider>
  <fieldset className="zen-decks"><legend>Your cards</legend><div className="zen-deck-choices">
    {collections.map(collection=><button key={collection.id} type="button" className="zen-appearance-choice zen-deck-choice" aria-label={collection.label+' deck'} aria-pressed={collectionFor(settings.solitaireCollection).id===collection.id} onClick={()=>onSettingChange('solitaireCollection',collection.id)}>
      <ArtworkContext.Provider value={collection.artwork}><span className="zen-deck-sample" aria-hidden="true"><CardView card={queen} cardFaces={settings.solitaireCardFaces}/><CardView card={ten} cardFaces={settings.solitaireCardFaces}/></span></ArtworkContext.Provider>
      <span><strong>{collection.label}</strong></span>
    </button>)}
  </div></fieldset>
  <fieldset><legend>Playing surface</legend><div className="zen-appearance-choices zen-surface-choices">{tables.map(table=><button type="button" key={table.id} className="zen-appearance-choice" disabled={rewardData.busy} aria-pressed={!equippedReward(rewardData.record,'solitaire-surface') && settings.solitaireTableTheme===table.id} onClick={()=>void chooseFree('solitaireTableTheme',table.id)}><span className="zen-surface-swatch" style={{backgroundColor:table.colour}} aria-hidden="true"/><span>{table.label}</span></button>)}</div></fieldset>
  <fieldset className="zen-appearance-backs"><legend>Card back</legend><div className="zen-appearance-choices zen-back-choices">{backs.map(back=><button type="button" key={back.id} className="zen-appearance-choice" disabled={rewardData.busy} aria-pressed={!equippedReward(rewardData.record,'solitaire-back') && settings.solitaireCardBack===back.id} onClick={()=>void chooseFree('solitaireCardBack',back.id)}><span className="zen-back-preview" aria-hidden="true"><img src={back.src} alt="" width="48" height="72" draggable="false" decoding="sync"/></span><span>{back.label}</span></button>)}</div></fieldset>
  <RewardChoices slots={['solitaire-back','solitaire-surface']} />
  <fieldset className="zen-appearance-reading"><legend>Make it comfortable</legend>
    <label className="zen-toggle-row"><span>Large-print indices</span><input type="checkbox" checked={settings.solitaireCardStyle==='large-print'} onChange={e=>onSettingChange('solitaireCardStyle',e.target.checked?'large-print':'classic')}/></label>
    <label className="zen-toggle-row"><span>Simplified faces</span><input type="checkbox" checked={settings.solitaireCardFaces==='simplified'} onChange={e=>onSettingChange('solitaireCardFaces',e.target.checked?'simplified':'traditional')}/></label>
    <p className="zen-appearance-note">Simplified faces are recommended for mobile readability. Turn them off for Traditional pips.</p>
    <button type="button" className="zen-game-button" disabled={settings.solitaireCardFaces==='simplified'} onClick={()=>onSettingChange('solitaireCardFaces','simplified')}>Use recommended Simplified faces</button>
    <label className="zen-toggle-row"><span>High contrast</span><input type="checkbox" checked={settings.highContrast} disabled={settings.simpleMode} onChange={e=>onSettingChange('highContrast',e.target.checked)}/></label>
  </fieldset>
  <div className="zen-appearance-footer">{settings.simpleMode ? <p className="zen-appearance-note">Simple Mode keeps high contrast on.</p> : null}<button type="button" className="zen-game-button" disabled={rewardData.busy} onClick={async ()=>{
    if (!await rewardData.clear(['solitaire-back','solitaire-surface'])) return
    onSettingChange('solitaireCollection',defaultSettings.solitaireCollection)
    onSettingChange('solitaireTableTheme',defaultSettings.solitaireTableTheme)
    onSettingChange('solitaireCardBack',defaultSettings.solitaireCardBack)
    onSettingChange('solitaireCardStyle',defaultSettings.solitaireCardStyle)
    onSettingChange('solitaireCardFaces',defaultSettings.solitaireCardFaces)
    onSettingChange('highContrast',defaultSettings.highContrast)
  }}>Restore appearance defaults</button></div>
</div>
}
