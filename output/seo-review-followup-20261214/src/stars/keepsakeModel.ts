import { achievements } from '../progression/catalogue.ts'
import type { ProgressionRecord } from '../progression/types.ts'

export const earnedProfileEmblems = (record: Pick<ProgressionRecord, 'achievements'> | null) => achievements.filter(item => record?.achievements[item.id]?.unlockedAt || record?.achievements[item.id]?.recognizedAt)
export const profileEmblem = (record: Pick<ProgressionRecord, 'achievements'> | null, preferred: string | null) => earnedProfileEmblems(record).find(item => item.id === preferred) ?? null
