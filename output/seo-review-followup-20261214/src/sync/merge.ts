import { canonical, emptyDocument, equal, type Choices, type Conflict, type SyncDocument } from './contracts.ts'
import { parseProgression, applyGameplayEvent } from '../progression/model.ts'
import type { ProgressionRecord, GameplayEvent } from '../progression/types.ts'
import { evaluateAchievements } from '../progression/catalogue.ts'
import { evaluateRewards } from '../rewards/catalogue.ts'

export type EventLedger<T, E> = { base: T; events: Record<string, { event: E; at: string }> }
export type ProgressLedger = EventLedger<ProgressionRecord, GameplayEvent>

// Earned facts are always retained, even when the owner chooses between old totals.
export const retainEarned = (a: ProgressionRecord, b: ProgressionRecord): ProgressionRecord => {
  const result = structuredClone(a)
  result.receipts = { ...b.receipts, ...a.receipts }
  for (const [id, receipt] of Object.entries(b.receipts)) result.receipts[id] = { ...receipt, ...a.receipts[id] }
  result.entitlements = { ...b.entitlements, ...a.entitlements }
  result.challenges = { ...b.challenges, ...a.challenges }
  result.tables = { ...b.tables, ...a.tables }
  for (const [id, achievement] of Object.entries(b.achievements)) {
    const current = result.achievements[id]
    result.achievements[id] = { ...achievement, ...current, progress: Math.max(achievement.progress, current?.progress ?? 0),
      ...(achievement.unlockedAt && !current?.unlockedAt ? { unlockedAt: achievement.unlockedAt } : {}) }
  }
  for (const [id, best] of Object.entries(b.bests)) {
    const current = result.bests[id]
    if (!current || (id.startsWith('flags/') ? best.value > current.value : best.value < current.value)) result.bests[id] = best
  }
  for (const key of ['sudokuDifficulties', 'pairsBoardSizes', 'improvedGames'] as const) {
    // The three arrays have independent, validated element sets.
    Object.assign(result.observations, { [key]: [...new Set([...a.observations[key], ...b.observations[key]])] })
  }
  result.history = [...new Map([...b.history, ...a.history].map(event => [event.id, event])).values()].sort((x, y) => x.occurredAt.localeCompare(y.occurredAt)).slice(-100)
  return result
}

export const replayProgress = (ledger: ProgressLedger): ProgressionRecord => {
  let record = parseProgression(ledger.base)
  for (const { event, at } of Object.values(ledger.events).sort((a, b) => a.at.localeCompare(b.at) || canonical(a.event).localeCompare(canonical(b.event)))) record = applyGameplayEvent(record, event, at).record
  evaluateAchievements(record, record.updatedAt, true)
  evaluateRewards(record, record.updatedAt, true)
  return record
}

export const mergeDocuments = (base: SyncDocument, local: SyncDocument, remote: SyncDocument, choices: Choices = {}) => {
  const result = emptyDocument(), conflicts: Conflict[] = []
  const historicalStatistics = new Map<string, 'local' | 'remote'>()
  result.archive = { ...remote.archive, ...local.archive }
  for (const key of new Set([...Object.keys(base.values), ...Object.keys(local.values), ...Object.keys(remote.values)])) {
    const b = base.values[key], l = local.values[key], r = remote.values[key]
    let value: unknown
    if (key.startsWith('stats-base/') && l && r && !equal(l, r)) {
      const game = key.slice(11), prefix = `stat/${game}/`
      const record = (document: SyncDocument, baseline: unknown) => ({ base: baseline, events: Object.fromEntries(Object.entries(document.values).filter(([id]) => id.startsWith(prefix))) })
      if (!choices[key]) conflicts.push({ key, local: record(local, l), remote: record(remote, r) })
      historicalStatistics.set(game, choices[key] ?? 'local')
      value = choices[key] === 'remote' ? r : l
      for (const alternative of [l, r]) result.archive[canonical([key, alternative])] = { key, value: alternative }
    } else if (equal(l, r) || equal(r, b)) value = l
    else if (equal(l, b)) value = r
    else if (key === 'progress/events') {
      value = { ...(r as object), ...(l as object) }
      // A session/phase ID is immutable. Different payloads require a choice.
      const left = l as Record<string, unknown>, right = r as Record<string, unknown>
      const sameEvent = (a: unknown, b: unknown) => equal((a as { event: unknown }).event, (b as { event: unknown }).event)
      for (const id of Object.keys(left ?? {})) if (right?.[id] && sameEvent(left[id], right[id])) {
        const a = left[id] as { at: string }, b = right[id] as { at: string }
        ;(value as Record<string, unknown>)[id] = a.at < b.at ? a : b
      }
      if (Object.keys(left ?? {}).some(id => right?.[id] && !sameEvent(left[id], right[id]))) {
        if (!choices[key]) conflicts.push({ key, local: l, remote: r })
        value = choices[key] === 'remote' ? { ...left, ...right } : { ...right, ...left }
        for (const alternative of [l, r]) result.archive[canonical([key, alternative])] = { key, value: alternative }
      }
    } else if (key.startsWith('favourite/')) value = b === undefined ? l === true || r === true : l ?? r
    else if (b === undefined && (l === undefined || r === undefined)) value = l ?? r
    else {
      if (!choices[key]) conflicts.push({ key, local: l, remote: r })
      value = choices[key] === 'remote' ? r : l
      // Keep BOTH alternatives. Canonical JSON is an exact stable archive identity.
      for (const alternative of [l, r]) if (alternative !== undefined) result.archive[canonical([key, alternative])] = { key, value: alternative }
    }
    if (key === 'progress/base' && l && r) value = retainEarned(parseProgression(value), retainEarned(parseProgression(l), parseProgression(r)))
    if (value !== undefined) result.values[key] = value
  }
  // Different historical counter baselines have unknown overlap. The explicit
  // choice selects that whole game's record, including its event receipts.
  // Adding the other branch's events could double-count an old completion.
  for (const [game, side] of historicalStatistics) {
    const prefix = `stat/${game}/`, selected = side === 'local' ? local : remote
    for (const document of [local, remote]) for (const [key, value] of Object.entries(document.values)) if (key.startsWith(prefix)) result.archive[canonical([key, value])] = { key, value }
    for (const key of Object.keys(result.values)) if (key.startsWith(prefix)) delete result.values[key]
    for (const [key, value] of Object.entries(selected.values)) if (key.startsWith(prefix)) result.values[key] = value
  }
  return { document: result, conflicts: conflicts.filter(conflict => ![...historicalStatistics.keys()].some(game => conflict.key.startsWith(`stat/${game}/`))) }
}
