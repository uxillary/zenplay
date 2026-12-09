import type { AppSettings } from '../../../lib/settings'
import { defaultSettings } from '../../../lib/settings'
import { CardView } from './CardView'

type Props = {
  settings: AppSettings
  onSettingChange: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void
}

const tables = [
  { id: 'classic-green', label: 'Classic green', colour: '#19633f' },
  { id: 'midnight-blue', label: 'Midnight blue', colour: '#203d60' },
  { id: 'burgundy', label: 'Burgundy', colour: '#673347' },
] as const
const backs = [
  { id: 'classic-blue', label: 'Classic blue', file: 'back.svg' },
  { id: 'traditional-red', label: 'Traditional red', file: 'back-red.svg' },
  { id: 'high-contrast', label: 'High contrast', file: 'back-high-contrast.svg' },
] as const

export const AppearancePanel = ({ settings, onSettingChange }: Props) => (
  <div className="zen-appearance-panel">
    <div className="zen-appearance-preview" data-table-theme={settings.solitaireTableTheme} data-card-style={settings.solitaireCardStyle} data-card-back={settings.solitaireCardBack} role="img" aria-label="Live preview: Queen of Hearts, 10 of Spades and selected card back">
      <CardView card={{ id: 'preview-queen', rank: 'Q', suit: 'hearts', faceUp: true }} cardFaces={settings.solitaireCardFaces} />
      <CardView card={{ id: 'preview-ten', rank: '10', suit: 'spades', faceUp: true }} cardFaces={settings.solitaireCardFaces} />
      <CardView card={{ id: 'preview-back', rank: 'A', suit: 'clubs', faceUp: false }} />
    </div>
    <fieldset>
      <legend>Playing surface</legend>
      <div className="zen-appearance-choices">
        {tables.map(table => <button type="button" key={table.id} className="zen-appearance-choice" aria-pressed={settings.solitaireTableTheme === table.id} onClick={() => onSettingChange('solitaireTableTheme', table.id)}>
          <span className="zen-surface-swatch" style={{ backgroundColor: table.colour }} aria-hidden="true" /><span>{table.label}</span>
        </button>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>Card back</legend>
      <div className="zen-appearance-choices">
        {backs.map(back => <button type="button" key={back.id} className="zen-appearance-choice" aria-pressed={settings.solitaireCardBack === back.id} onClick={() => onSettingChange('solitaireCardBack', back.id)}>
          <img src={`/cards/english-pattern/${back.file}`} alt="" draggable="false" /><span>{back.label}</span>
        </button>)}
      </div>
    </fieldset>
    <fieldset>
      <legend>Deck</legend>
      <button type="button" className="zen-appearance-choice zen-deck-choice" aria-pressed="true" aria-label="Classic deck, selected">
        <img src="/cards/english-pattern/king_of_spades.svg" alt="" /><span><strong>Classic</strong><small>Traditional English courts · clear vector pips</small></span>
      </button>
    </fieldset>
    <fieldset className="zen-appearance-reading">
      <legend>Make it comfortable</legend>
      <label className="zen-toggle-row"><span>Large-print indices</span><input type="checkbox" checked={settings.solitaireCardStyle === 'large-print'} onChange={event => onSettingChange('solitaireCardStyle', event.target.checked ? 'large-print' : 'classic')} /></label>
      <label className="zen-toggle-row"><span>Simplified faces</span><input type="checkbox" checked={settings.solitaireCardFaces === 'simplified'} onChange={event => onSettingChange('solitaireCardFaces', event.target.checked ? 'simplified' : 'traditional')} /></label>
      <label className="zen-toggle-row"><span>High contrast</span><input type="checkbox" checked={settings.highContrast} onChange={event => onSettingChange('highContrast', event.target.checked)} /></label>
    </fieldset>
    <p className="zen-appearance-note">Changes apply immediately and are saved on this device.</p>
    <button type="button" className="zen-game-button" onClick={() => {
      onSettingChange('solitaireTableTheme', defaultSettings.solitaireTableTheme)
      onSettingChange('solitaireCardBack', defaultSettings.solitaireCardBack)
      onSettingChange('solitaireCardStyle', defaultSettings.solitaireCardStyle)
      onSettingChange('solitaireCardFaces', defaultSettings.solitaireCardFaces)
      onSettingChange('highContrast', defaultSettings.highContrast)
    }}>Restore appearance defaults</button>
  </div>
)
