import { StarArtwork } from './StarBadge'
import { starPrice } from './model'
import { starPurchasePreview } from './purchasePreview'

export const PurchaseChanges = ({ count, quantity, onSettingPreview }: { count: number; quantity: number; onSettingPreview: (id: string) => void }) => {
  const changes = starPurchasePreview(count, quantity)
  if (!changes) return null
  return <section className="zp-stars-purchase-changes" data-purchase-changes aria-labelledby="star-purchase-changes-title">
    <div><h4 id="star-purchase-changes-title">What changes with this purchase</h4><strong>{quantity} {quantity === 1 ? 'star' : 'stars'} · {starPrice(quantity)} total</strong></div>
    <p>{count} → {changes.after} stars in your collection after verified payment.</p>
    <ul>{changes.forms.map(form => <li key={form.id}><StarArtwork stage={form} /><span><strong>{form.name}</strong><small>New form to wear</small></span></li>)}
      {changes.marksAdded > 0 ? <li className="zp-stars-new-light"><span aria-hidden="true">✦</span><span><strong>{changes.marksAdded} new gold light {changes.marksAdded === 1 ? 'mark' : 'marks'}</strong><small>Your current named form stays the same.</small></span></li> : null}
      {changes.settings.map(setting => <li key={setting.id}><span className="zp-stars-setting-chip" aria-hidden="true" style={{ background: setting.paper, borderColor: setting.trim }} /><span><strong>{setting.name}</strong><small>Included display setting unlocked</small></span><button className="zp-stars-text-button" onClick={() => onSettingPreview(setting.id)}>Preview</button></li>)}
    </ul>
    {changes.countOnly > 0 ? <p className="zp-stars-count-only">{changes.countOnly} {changes.countOnly === 1 ? 'star adds' : 'stars add'} to your count only. All forms, light-mark progress and display settings finish at 100 stars.</p> : null}
    <p className="zp-stars-small">Preview only. Your current look stays yours to choose; nothing is added until payment is verified.</p>
  </section>
}
