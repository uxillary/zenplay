import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { AudioControls } from './AudioControls'
import { getEffectiveSettings, type AppSettings } from '../lib/settings'
import { RewardChoices } from './RewardChoices'
import { RoomIcon } from './RoomIcon'
import { audio } from '../audio/service'
import { atmospheres } from '../audio/atmospheres'
import { useRewards } from '../rewards/context'
import { equippedReward } from '../rewards/catalogue'
import { ControlExample, DisplayExample, DrawExample, SettingsPuzzle } from './SettingsArtwork'
import './settings-concise.css'

type Props = { settings: AppSettings; onChange: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void; embedded?: boolean; dataControls?: ReactNode }
const topics = [
  ['display', 'Display', 'display'], ['sound', 'Sound', 'sound'], ['interaction', 'Controls', 'hand'],
  ['simplicity', 'Simple Mode', 'leaf'], ['solitaire', 'Solitaire', 'cards'], ['accessories', 'Accessories', 'star'],
  ['data', 'Your data', 'data'], ['about', 'About', 'info'],
] as const
type Topic = typeof topics[number][0]
const ChoiceGroup = <T extends string>({ label, value, options, onSelect, preview, disabled = false }: {
  label: string; value: T; options: readonly { value: T; label: string }[]; onSelect: (value: T) => void; preview?: 'text' | 'theme'; disabled?: boolean
}) => <fieldset className="zp-setting-choice-group"><legend>{label}</legend><div className="zp-setting-choices">{options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value} disabled={disabled} onClick={() => onSelect(option.value)} className={`zen-choice-button ${value === option.value ? 'is-selected' : ''}`}>
  {preview ? <span aria-hidden="true" className={`zp-choice-preview zp-choice-preview--${preview} zp-choice-preview--${option.value}`}>{preview === 'theme' ? <span /> : null}</span> : null}
  <span>{option.label}</span><span className="zp-choice-check" aria-hidden="true">{value === option.value ? <RoomIcon name="check" /> : null}</span>
</button>)}</div></fieldset>
const ToggleRow = ({ label, checked, onChange, disabled = false }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) => <label className="zen-toggle-row"><span>{label}</span><span className="zp-toggle-state" data-state={checked ? 'On' : 'Off'} aria-hidden="true" /><input type="checkbox" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} /></label>

export const SettingsPanel = ({ settings, onChange, embedded = false, dataControls }: Props) => {
  const [topic, setTopic] = useState<Topic | null>(null)
  const root = useRef<HTMLElement>(null), focusTopic = useRef(false), previousTopic = useRef<Topic | null>(null)
  const sound = useSyncExternalStore(audio.subscribe, audio.getSnapshot, audio.getSnapshot)
  const rewards = useRewards(), paper = equippedReward(rewards.record, 'puzzle-paper')
  const effective = getEffectiveSettings(settings)
  const hasData = Boolean(dataControls)
  const availableTopics = topics.filter(([id]) => id !== 'data' || dataControls)
  const selected = availableTopics.find(([id]) => id === topic)
  const choose = (next: Topic | null) => { previousTopic.current = topic; focusTopic.current = true; setTopic(next) }
  useEffect(() => {
    if (embedded) return
    const readHash = () => {
      const id = window.location.hash.replace('#settings-', '')
      if (topics.some(([value]) => value === id && (value !== 'data' || hasData))) { focusTopic.current = true; setTopic(id as Topic) }
    }
    readHash(); window.addEventListener('hashchange', readHash)
    return () => window.removeEventListener('hashchange', readHash)
  }, [embedded, hasData])
  useEffect(() => {
    if (!focusTopic.current) return
    focusTopic.current = false
    const target = topic ? root.current?.querySelector<HTMLElement>(`#settings-${topic}`) : root.current?.querySelector<HTMLElement>(`[data-settings-topic="${previousTopic.current}"]`)
    target?.focus({ preventScroll: true })
    if (embedded) target?.scrollIntoView({ block: 'nearest' })
    else root.current?.scrollIntoView({ block: 'start' })
  }, [topic, embedded])
  const summary = (id: Topic) => ({
    display: `${effective.uiScale === 'normal' ? 'Normal' : effective.uiScale === 'large' ? 'Large' : 'Extra Large'} · ${settings.theme === 'system' ? 'Device' : settings.theme === 'dark' ? 'Dark' : 'Light'}`,
    sound: !sound.enabled || sound.muted ? 'Off' : sound.atmosphere === 'off' ? 'Sound on' : atmospheres.find(item => item.id === sound.atmosphere)?.name ?? 'Sound on',
    interaction: `${settings.handedness === 'right' ? 'Right' : 'Left'} handed${effective.reducedMotion ? ' · less motion' : ''}`,
    simplicity: settings.simpleMode ? 'On' : 'Off', solitaire: `Draw ${settings.drawMode === 'one' ? 'one' : 'three'}`,
    accessories: rewards.status === 'available' ? paper?.name ?? 'Standard paper' : 'Your collection', data: 'On this device', about: 'Free · ad-free',
  })[id]
  return <section ref={root} className={`zen-settings-panel zp-settings zp-settings--concise${embedded ? ' zp-settings--embedded' : ''}`}>
    <header className="zp-settings-heading"><div>{topic ? <button type="button" className="zp-settings-back" onClick={() => choose(null)}><RoomIcon name="back" />All settings</button> : null}
      {embedded ? <h3>{selected?.[1] ?? 'Settings'}</h3> : <h1 data-screen-heading tabIndex={-1}>{selected?.[1] ?? 'Settings'}</h1>}
    </div><span className="zp-settings-device"><RoomIcon name="shield" />On this device</span></header>
    {!topic ? <div className="zp-settings-overview">{availableTopics.map(([id, label, icon]) => <button type="button" key={id} data-settings-topic={id} className="zp-settings-topic-card" onClick={() => choose(id)}>
      <span className="zp-settings-topic-art" aria-hidden="true">{id === 'display' ? <span>Aa</span> : id === 'solitaire' ? <span className="zp-settings-mini-stock"><i /><i /><i /></span> : <RoomIcon name={icon} />}</span>
      <span className="zp-settings-topic-copy"><strong>{label}</strong><small>{summary(id)}</small></span><RoomIcon name="arrow" />
    </button>)}</div> : <div className="zp-settings-layout">
      {!embedded ? <nav className="zp-settings-topics" aria-label="Settings topics">{availableTopics.map(([id, label, icon]) => <button type="button" key={id} aria-current={topic === id ? 'page' : undefined} onClick={() => choose(id)}><RoomIcon name={icon} />{label}</button>)}</nav> : null}
      <div className="zp-settings-content">
      {topic === 'display' ? <section id="settings-display" tabIndex={-1} aria-label="Display settings" className="zp-settings-card"><DisplayExample settings={effective} />
        {settings.simpleMode ? <div className="zp-settings-callout"><RoomIcon name="leaf" /><span>Simple Mode is on.</span><button type="button" onClick={() => onChange('simpleMode', false)}>Turn off</button></div> : null}
        <ChoiceGroup preview="text" label="Text and interface size" value={effective.uiScale} disabled={settings.simpleMode} onSelect={value => onChange('uiScale', value)} options={[{ value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }, { value: 'extra-large', label: 'Extra Large' }]} />
        <ChoiceGroup label="Game piece size" value={effective.gamePieceScale} disabled={settings.simpleMode} onSelect={value => onChange('gamePieceScale', value)} options={[{ value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }]} />
        <ChoiceGroup preview="theme" label="Colour theme" value={settings.theme} onSelect={value => onChange('theme', value)} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Device' }]} />
        <ToggleRow label="High contrast" checked={effective.highContrast} disabled={settings.simpleMode} onChange={value => onChange('highContrast', value)} />
      </section> : null}
      {topic === 'sound' ? <section id="settings-sound" tabIndex={-1} className="zp-settings-card" aria-label="Sound settings"><AudioControls illustrated /></section> : null}
      {topic === 'interaction' ? <section id="settings-interaction" tabIndex={-1} aria-label="Control settings" className="zp-settings-card"><ControlExample left={settings.handedness === 'left'} />
        <ChoiceGroup label="Control position" value={settings.handedness} onSelect={value => onChange('handedness', value)} options={[{ value: 'left', label: 'Left handed' }, { value: 'right', label: 'Right handed' }]} />
        <ToggleRow label="Reduce movement and animation" checked={effective.reducedMotion} disabled={settings.simpleMode} onChange={value => onChange('reducedMotion', value)} />
        {settings.simpleMode ? <p className="zp-settings-description">Simple Mode keeps movement reduced.</p> : null}
      </section> : null}
      {topic === 'simplicity' ? <section id="settings-simplicity" tabIndex={-1} aria-label="Simple Mode settings" className="zp-settings-card"><div className="zp-settings-simple-example" aria-hidden="true"><span>Aa</span><SettingsPuzzle large contrast /><RoomIcon name="leaf" /></div>
        <ToggleRow label="Simple Mode" checked={settings.simpleMode} onChange={value => onChange('simpleMode', value)} />
        <div className="zp-settings-benefits">{[['Extra Large text', 'display'], ['Large pieces', 'cards'], ['High contrast', 'shield'], ['Less motion', 'leaf']].map(([label, icon]) => <span key={label}><RoomIcon name={icon as 'display' | 'cards' | 'shield' | 'leaf'} />{label}</span>)}</div>
        <p className="zp-settings-description">Hides move and time counts. Turn off to restore your individual choices.</p>
      </section> : null}
      {topic === 'solitaire' ? <section id="settings-solitaire" tabIndex={-1} aria-label="Solitaire settings" className="zp-settings-card"><DrawExample mode={settings.drawMode} />
        <ChoiceGroup label="Cards drawn from stock" value={settings.drawMode} onSelect={value => onChange('drawMode', value)} options={[{ value: 'one', label: 'Draw one' }, { value: 'three', label: 'Draw three' }]} />
        <p className="zp-settings-description">New games only. Resumed games keep their draw mode.</p>
        <ToggleRow label="Show timer" checked={settings.timer} onChange={value => onChange('timer', value)} />
        <ToggleRow label="Hide move and time counts" checked={effective.calmStats} disabled={settings.simpleMode} onChange={value => onChange('calmStats', value)} />
      </section> : null}
      {topic === 'accessories' ? <section id="settings-accessories" tabIndex={-1} className="zp-settings-card" aria-label="Game accessories"><RewardChoices slots={['puzzle-paper']} expanded /></section> : null}
      {topic === 'data' && dataControls ? <section id="settings-data" tabIndex={-1} className="zp-settings-card" aria-label="Your data settings">{dataControls}</section> : null}
      {topic === 'about' ? <section id="settings-about" tabIndex={-1} aria-label="About ZenPlay" className="zp-settings-card"><div className="zp-settings-about"><img src="/icons/brand-mark.svg" alt="" width="64" height="64" /><h2>ZenPlay</h2><span>Free · ad-free · no account needed</span></div>
        <p className="zp-settings-description">Games and preferences are saved on this device.</p><div className="zp-settings-about-links">{[['Privacy notice', '/privacy/'], ['Profile & account', '/profile/'], ['Install & offline', '/install/']].map(([label, href]) => <a key={href} href={href}><span>{label}</span><RoomIcon name="arrow" /></a>)}</div>
      </section> : null}
      </div>
    </div>}
  </section>
}
