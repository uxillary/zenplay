import type { StarStage } from './model'
import { StarArtwork } from './StarBadge'
import { reorderFavourite } from './purchasePreview'

export const FavouriteShelf = ({ stages, onChange, onPreview }: { stages: readonly StarStage[]; onChange: (ids: string[]) => void; onPreview: (id: string) => void }) => {
  if (!stages.length) return <p className="zp-stars-small">Choose a favourite unlocked form above to begin your shelf.</p>
  const ids = stages.map(stage => stage.id)
  return <ol className="zp-stars-shelf-editor" aria-label="Arrange your favourite jewels">
    {stages.map((stage, index) => <li key={stage.id} data-shelf-form={stage.id}>
      <button className="zp-stars-shelf-preview" aria-label={`Preview ${stage.name}`} onClick={() => onPreview(stage.id)}><StarArtwork stage={stage} /><span>{stage.name}</span></button>
      <div><button disabled={index === 0} aria-label={`Move ${stage.name} left`} onClick={() => onChange(reorderFavourite(ids, stage.id, -1))}>←</button><button disabled={index === stages.length - 1} aria-label={`Move ${stage.name} right`} onClick={() => onChange(reorderFavourite(ids, stage.id, 1))}>→</button><button aria-label={`Remove ${stage.name} from shelf`} onClick={() => onChange(ids.filter(id => id !== stage.id))}>×</button></div>
    </li>)}
  </ol>
}
