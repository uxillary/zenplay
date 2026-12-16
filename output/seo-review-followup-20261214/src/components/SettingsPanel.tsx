import { AudioControls } from './AudioControls'
import type { AppSettings } from '../lib/settings'
import { RewardChoices } from './RewardChoices'
import type { ReactNode } from 'react'
import { RoomIcon } from './RoomIcon'

type Props = {
  settings: AppSettings
  onChange: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void
  embedded?: boolean
  dataControls?: ReactNode
}

const ChoiceGroup = <T extends string>({
  label,
  value,
  options,
  onSelect,
  preview,
}: {
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onSelect: (value: T) => void
  preview?: 'text' | 'pieces' | 'theme'
}) => (
  <fieldset className="zp-setting-choice-group">
    <legend className="mb-2 font-semibold">{label}</legend>
    <div className="zp-setting-choices">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onSelect(option.value)}
          className={`zen-choice-button ${value === option.value ? 'is-selected' : ''}`}
        >
          {preview ? <span aria-hidden="true" className={`zp-choice-preview zp-choice-preview--${preview} zp-choice-preview--${option.value}`}>{preview !== 'text' ? <span /> : null}</span> : null}
          <span>{option.label}</span><span className="zp-choice-check" aria-hidden="true">{value === option.value ? <RoomIcon name="check" /> : null}</span>
        </button>
      ))}
    </div>
  </fieldset>
)

const ToggleRow = ({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (value: boolean) => void
}) => (
  <label className="zen-toggle-row">
    <span>{label}</span>
    <span className="zp-toggle-state" data-state={checked ? 'On' : 'Off'} aria-hidden="true" />
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
  </label>
)

const topics = [
  ['display', 'Display', 'display'], ['sound', 'Sound', 'sound'], ['interaction', 'Interaction', 'hand'],
  ['simplicity', 'Simple Mode', 'leaf'], ['solitaire', 'Solitaire', 'cards'], ['accessories', 'Accessories', 'star'],
  ['data', 'Your data', 'data'], ['about', 'About', 'info'],
] as const

export const SettingsPanel = ({ settings, onChange, embedded = false, dataControls }: Props) => (
  <section className={`zen-settings-panel zp-settings${embedded ? ' zp-settings--embedded' : ''}`}>
    {!embedded ? <header className="zp-settings-heading"><div><p className="zp-eyebrow">Your comfort comes first</p><h1 data-screen-heading tabIndex={-1}>Settings</h1><p>Make a little room for the way you play.</p></div><div className="zp-settings-heading-art" aria-hidden="true"><span>Aa</span><RoomIcon name="settings" /></div></header> : null}
    <div className="zp-settings-layout">
    {!embedded ? <nav className="zp-settings-topics" aria-label="Settings sections">{topics.filter(([id]) => id !== 'data' || dataControls).map(([id, label, icon]) => <a key={id} href={`#settings-${id}`}><RoomIcon name={icon} />{label}</a>)}</nav> : null}
    <div className="zp-settings-content">

    <section id="settings-display" tabIndex={-1} aria-labelledby="display-heading" className="zp-settings-card">
      <h2 id="display-heading"><RoomIcon name="display" />Display</h2>
      <p className="zp-settings-description">A comfortable size. A clearer view.</p>
      {settings.simpleMode ? <p className="zp-settings-description zp-settings-callout"><a href="#settings-simplicity">Simple Mode is on.</a> Extra Large text, Large pieces, high contrast and reduced motion take priority. Your choices below are kept for when you turn it off.</p> : null}
      <ChoiceGroup preview="text" label="Text and interface size" value={settings.uiScale} onSelect={(value) => onChange('uiScale', value)} options={[
        { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }, { value: 'extra-large', label: 'Extra Large' },
      ]} />
      <ChoiceGroup preview="pieces" label="Game piece size" value={settings.gamePieceScale} onSelect={(value) => onChange('gamePieceScale', value)} options={[
        { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' },
      ]} />
      <ChoiceGroup preview="theme" label="Colour theme" value={settings.theme} onSelect={(value) => onChange('theme', value)} options={[
        { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Use device setting' },
      ]} />
      <ToggleRow label="High contrast" checked={settings.highContrast} onChange={(value) => onChange('highContrast', value)} />
    </section>

    <div id="settings-sound" tabIndex={-1} className="zp-settings-card"><AudioControls illustrated /></div>

    <section id="settings-interaction" tabIndex={-1} aria-labelledby="interaction-heading" className="zp-settings-card">
      <h2 id="interaction-heading"><RoomIcon name="hand" />Interaction</h2>
      <ToggleRow label="Reduce movement and animation" checked={settings.reducedMotion} onChange={(value) => onChange('reducedMotion', value)} />
      <ChoiceGroup label="Control position" value={settings.handedness} onSelect={(value) => onChange('handedness', value)} options={[
        { value: 'left', label: 'Left handed' }, { value: 'right', label: 'Right handed' },
      ]} />
    </section>

    <section id="settings-simplicity" tabIndex={-1} aria-labelledby="simplicity-heading" className="zp-settings-card zp-settings-card--simple">
      <h2 id="simplicity-heading"><RoomIcon name="leaf" />Simplicity</h2>
      <ToggleRow label="Simple Mode" checked={settings.simpleMode} onChange={(value) => onChange('simpleMode', value)} />
      <p className="zp-settings-description">Extra Large text, Large pieces, high contrast and less motion. Move counts and Rules statistics are hidden. Turn it off to return to your individual choices.</p>
    </section>

    <section id="settings-solitaire" tabIndex={-1} aria-labelledby="solitaire-heading" className="zp-settings-card">
      <h2 id="solitaire-heading"><RoomIcon name="cards" />Solitaire</h2>
      <ToggleRow label="Show timer" checked={settings.timer} onChange={(value) => onChange('timer', value)} />
      <ToggleRow label="Hide move and time counts" checked={settings.calmStats} onChange={(value) => onChange('calmStats', value)} />
      <ChoiceGroup label="Cards drawn from stock" value={settings.drawMode} onSelect={value => onChange('drawMode', value)} options={[{ value: 'one', label: 'Draw one' }, { value: 'three', label: 'Draw three' }]} />
      <p className="zp-settings-description">Applies to new games. Resumed games keep their original draw mode.</p>
    </section>

    <section id="settings-accessories" tabIndex={-1} className="zp-settings-card" aria-label="Game accessories"><RewardChoices slots={['puzzle-paper']} /></section>
    {dataControls ? <div id="settings-data" tabIndex={-1} className="zp-settings-card">{dataControls}</div> : null}
    <section id="settings-about" tabIndex={-1} aria-labelledby="about-heading" className="zp-settings-card">
      <h2 id="about-heading"><RoomIcon name="info" />About ZenPlay</h2>
      <p className="zp-settings-description">Familiar games. No adverts or tracking. Every game and accessibility option is free.</p>
      <p className="zp-settings-description">Play without an account. Your games are saved on this device; optional account and continuity controls are in <a href="/profile/">Profile</a>.</p>
      <a className="zp-settings-text-link" href="/privacy/">Privacy notice <RoomIcon name="arrow" /></a>
    </section>
    </div></div>
  </section>
)
