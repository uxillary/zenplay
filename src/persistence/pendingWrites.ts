// Keep queued snapshots alive across in-document screen changes. This changes
// read ordering only; game IDs, serializers and stored envelopes are unchanged.
const pendingWrites = new Map<string, Promise<void>>()

export const trackGameWrites = (gameId: string, writes: Promise<void>): void => {
  pendingWrites.set(gameId, writes.catch(() => undefined))
}

export const waitForGameWrites = async (gameId: string): Promise<void> => { await pendingWrites.get(gameId) }
export const waitForChallengeWrites = async (): Promise<void> => { await Promise.all([...pendingWrites].filter(([key]) => key.startsWith('challenge:')).map(([, writes]) => writes)) }
export const waitForAllGameWrites = async (): Promise<void> => { await Promise.all(pendingWrites.values()) }
