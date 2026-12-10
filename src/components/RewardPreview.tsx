import type { Reward } from '../rewards/catalogue'
import { rewardPreviewStyle } from '../rewards/artwork'

export const RewardPreview = ({ reward, compact = false }: { reward: Reward; compact?: boolean }) => <div aria-hidden="true" className={`zp-reward-preview zp-reward-preview--${reward.slot} ${compact ? 'is-compact' : ''}`} data-reward-id={reward.id} style={rewardPreviewStyle(reward)}>
  {reward.slot === 'solitaire-back' ? <span className="zp-reward-card-back" /> : reward.slot === 'solitaire-surface' ? <><span className="zp-reward-sample-card">A<span>♠</span></span><span className="zp-reward-sample-card">Q<span>♥</span></span><span className="zp-reward-cloth-edge" /></> : reward.slot === 'mahjong-surface' ? <><span className="zp-reward-tile">竹</span><span className="zp-reward-tile">●<br />●</span><span className="zp-reward-tile">中</span></> : <span className="zp-reward-paper"><span>1</span><span /><span>3</span><span /><span>5</span><span /><span>7</span><span /><span>9</span></span>}
</div>
