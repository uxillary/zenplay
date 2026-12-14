import { starSettings, type StarSetting } from './presentation'

export const StarSettingChoices = ({ count, selected, preview, onPreview, onUse }: { count: number; selected: StarSetting; preview: StarSetting | null; onPreview: (id: string) => void; onUse: (id: string) => void }) => {
  const shown = preview ?? selected
  return <div className="zp-stars-setting-choices">
    <p>Complete a tray to unlock its display setting. Included with your stars, with no separate charge. You can preview every setting.</p>
    <div role="group" aria-label="Preview display settings">{starSettings.map(setting => <button type="button" key={setting.id} data-star-setting={setting.id} aria-pressed={shown.id === setting.id} onClick={() => onPreview(setting.id)}>
      <span aria-hidden="true" style={{ background: setting.paper, borderColor: setting.trim }} /><strong>{setting.name}</strong><small>{count >= setting.minimum ? selected.id === setting.id ? 'In use' : 'Unlocked' : `${setting.minimum} stars to unlock`}</small>
    </button>)}</div>
    <button type="button" className="zp-stars-text-button" data-use-star-setting disabled={count < shown.minimum || selected.id === shown.id} onClick={() => onUse(shown.id)}>Use {shown.name}</button>
    {count < shown.minimum ? <p role="status">{shown.name} is a preview. It unlocks at {shown.minimum} stars; your current setting stays in use.</p> : null}
  </div>
}
