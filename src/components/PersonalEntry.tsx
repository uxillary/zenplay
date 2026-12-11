import { shouldHandleLinkClick, type AppScreen } from '../app/navigation'
import { collectionSummary } from '../progression/journal'
import { usePersonalProgress } from '../progression/usePersonalProgress'
import { AchievementEmblem } from './AchievementEmblem'
import { rewards, equippedReward } from '../rewards/catalogue'
import { RewardPreview } from './RewardPreview'

export const PersonalEntry = ({ onOpen }: { onOpen: (screen: AppScreen) => void }) => {
  const data = usePersonalProgress()
  const summary = collectionSummary(data.record)
  const favourite = equippedReward(data.record, 'solitaire-back') ?? rewards.find(reward => data.record?.entitlements[reward.id]) ?? rewards[0]
  const link = (screen: AppScreen) => (event: React.MouseEvent<HTMLAnchorElement>) => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpen(screen) } }
  return <nav className="zp-personal-entry" aria-label="Your personal collection">
    <a href="/achievements/" onClick={link('achievements')}><AchievementEmblem reference="achievement/first-finish" earned={summary.earned > 0} /><span><strong>Cabinet</strong><small>{data.status === 'available' ? `${summary.earned} of ${summary.total} collected` : 'Your emblems'}</small></span><span aria-hidden="true">↗</span></a>
    <a href="/journal/" onClick={link('journal')}><svg className="zp-journal-book" aria-hidden="true" viewBox="0 0 100 100"><path d="M18 16h60l6 8v63H23l-5-8Z" fill="var(--zp-brand-accent)" /><path d="M26 16v63h58v8H23l-5-8V16m13 10h44M37 40h30M37 49h30M37 58h18" fill="none" stroke="var(--zp-brand-gold)" strokeWidth="2" /><path d="M68 67v29l-7-5-7 5V67" fill="var(--zp-brand-gold)" /></svg><span><strong>Journal</strong><small>{data.status === 'available' && summary.completedGames ? `${summary.completedGames} recorded finishes` : 'Your playing story'}</small></span><span aria-hidden="true">↗</span></a>
    <a href="/collections/" onClick={link('collections')}><RewardPreview reward={favourite} compact /><span><strong>Collections</strong><small>{data.status === 'available' ? `${rewards.filter(reward => data.record?.entitlements[reward.id]).length} of ${rewards.length} collected` : 'Your accessories'}</small></span><span aria-hidden="true">↗</span></a>
  </nav>
}
