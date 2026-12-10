import { shouldHandleLinkClick, type AppScreen } from '../app/navigation'
import { collectionSummary } from '../progression/journal'
import { usePersonalProgress } from '../progression/usePersonalProgress'
import { AchievementEmblem } from './AchievementEmblem'
import { rewards } from '../rewards/catalogue'

export const PersonalEntry = ({ onOpen }: { onOpen: (screen: AppScreen) => void }) => {
  const data = usePersonalProgress()
  const summary = collectionSummary(data.record)
  return <div className="zp-personal-entry"><AchievementEmblem reference="achievement/first-finish" earned={summary.earned > 0} />
    <div><a href="/achievements/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpen('achievements') } }}>Your Achievement Cabinet <span aria-hidden="true">→</span></a><p>{data.status === 'available' ? `${summary.earned} of ${summary.total} collected` : 'Your own collection, on this device'}</p></div>
    <div><a href="/journal/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpen('journal') } }}>Open your Playing Journal <span aria-hidden="true">→</span></a><p>{data.status === 'available' && summary.completedGames ? `${summary.completedGames} recorded finishes · ${summary.completedTables} completed Daily Tables` : 'A place for your games and small accomplishments'}</p></div>
    <div><a href="/collections/" onClick={event => { if (shouldHandleLinkClick(event)) { event.preventDefault(); onOpen('collections') } }}>Your personal collections <span aria-hidden="true">→</span></a><p>{data.status === 'available' ? `${rewards.filter(reward => data.record?.entitlements[reward.id]).length} of ${rewards.length} accessories collected` : 'Fine accessories for your games'}</p></div>
  </div>
}
