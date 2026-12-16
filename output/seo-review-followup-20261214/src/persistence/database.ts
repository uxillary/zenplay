import type { GameStatistics } from './types.ts'

export const DATABASE_NAME = 'zenplay-local'
export const DATABASE_VERSION = 4
let workspaceEpoch: number | undefined

export interface PersistenceDatabase {
  getSave(gameId: string): Promise<unknown>
  putSave(save: unknown): Promise<void>
  deleteSave(gameId: string): Promise<void>
  clearGameSaves(): Promise<void>
  getStatistics(gameId: string): Promise<unknown>
  putStatistics(statistics: GameStatistics): Promise<void>
  clearStatistics(): Promise<void>
  updateStatistics(gameId: string, update: (current: unknown) => GameStatistics): Promise<GameStatistics>
}

let databasePromise: Promise<IDBDatabase> | undefined

const openDatabase = (): Promise<IDBDatabase> => {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('IndexedDB is unavailable'))
  if (databasePromise) return databasePromise

  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains('gameSaves')) database.createObjectStore('gameSaves', { keyPath: 'gameId' })
      if (!database.objectStoreNames.contains('statistics')) database.createObjectStore('statistics', { keyPath: 'gameId' })
      if (!database.objectStoreNames.contains('progression')) database.createObjectStore('progression')
      if (!database.objectStoreNames.contains('challengeSaves')) database.createObjectStore('challengeSaves')
      if (!database.objectStoreNames.contains('continuity')) database.createObjectStore('continuity')
    }
    request.onsuccess = () => {
      const database = request.result
      const read = database.transaction('continuity').objectStore('continuity').get('epoch')
      read.onsuccess = () => { workspaceEpoch ??= read.result ?? 0 }
      database.onversionchange = () => {
        database.close()
        databasePromise = undefined
      }
      resolve(database)
    }
    request.onerror = () => reject(request.error ?? new Error('Could not open local storage'))
    request.onblocked = () => reject(new Error('Local storage upgrade is blocked'))
  }).catch((error: unknown) => {
    databasePromise = undefined
    throw error
  })

  return databasePromise!
}

const withStore = async <T,>(storeName: 'gameSaves' | 'statistics' | 'challengeSaves', mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const database = await openDatabase()
  const transaction = database.transaction([storeName, 'continuity'], mode)
  guardWorkspace(transaction)
  return new Promise((resolve, reject) => {
    let result: T
    let requestComplete = false
    let transactionComplete = false
    const request = operation(transaction.objectStore(storeName))
    request.onsuccess = () => {
      result = request.result
      requestComplete = true
      if (transactionComplete) resolve(result)
    }
    request.onerror = () => reject(request.error ?? new Error('Local storage request failed'))
    transaction.oncomplete = () => {
      transactionComplete = true
      if (requestComplete) resolve(result)
    }
    transaction.onabort = () => reject(transaction.error ?? new Error('Local storage transaction failed'))
  })
}

const mutateStatistics = async (
  gameId: string,
  update: (current: unknown) => GameStatistics,
): Promise<GameStatistics> => {
  const database = await openDatabase()
  const transaction = database.transaction(['statistics', 'continuity'], 'readwrite')
  guardWorkspace(transaction)
  const store = transaction.objectStore('statistics')
  const request = store.get(gameId)
  let result: GameStatistics
  return new Promise((resolve, reject) => {
    request.onsuccess = () => {
      try {
        result = update(request.result)
        store.put(result)
      } catch (error) {
        transaction.abort()
        reject(error)
      }
    }
    request.onerror = () => reject(request.error ?? new Error('Local statistics request failed'))
    transaction.oncomplete = () => resolve(result)
    transaction.onabort = () => reject(transaction.error ?? new Error('Local statistics transaction failed'))
  })
}

export const localDatabase: PersistenceDatabase = {
  getSave: (gameId) => withStore('gameSaves', 'readonly', (store) => store.get(gameId)),
  putSave: async (save) => { await withStore('gameSaves', 'readwrite', (store) => store.put(save)) },
  deleteSave: (gameId) => withStore('gameSaves', 'readwrite', (store) => store.delete(gameId)),
  clearGameSaves: async () => { await withStore('gameSaves', 'readwrite', (store) => store.clear()) },
  getStatistics: (gameId) => withStore('statistics', 'readonly', (store) => store.get(gameId)),
  putStatistics: async (statistics) => { await withStore('statistics', 'readwrite', (store) => store.put(statistics)) },
  clearStatistics: async () => { await withStore('statistics', 'readwrite', (store) => store.clear()) },
  updateStatistics: (gameId, update) => mutateStatistics(gameId, update),
}

// A separate transactional record: upgrading never rewrites existing saves or statistics.
export interface ProgressionDatabase {
  read(): Promise<unknown>
  update(change: (current: unknown) => unknown): Promise<unknown>
}

export const progressionDatabase: ProgressionDatabase = {
  async read() {
    const database = await openDatabase()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(['progression', 'continuity'], 'readonly')
      guardWorkspace(transaction)
      const request = transaction.objectStore('progression').get('local')
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
      request.onerror = () => reject(request.error)
    })
  },
  async update(change) {
    const database = await openDatabase()
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(['progression', 'continuity'], 'readwrite')
      guardWorkspace(transaction)
      const store = transaction.objectStore('progression')
      const request = store.get('local')
      let result: unknown
      request.onsuccess = () => {
        try {
          result = change(request.result)
          store.put(result, 'local')
        } catch (error) {
          transaction.abort()
          reject(error)
        }
      }
      request.onerror = () => reject(request.error)
      transaction.oncomplete = () => resolve(result)
      transaction.onabort = () => reject(transaction.error)
    })
  },
}

// A tab opened before an account workspace change may keep its board in memory.
// Its writes must fail instead of contaminating the newly selected account.
function guardWorkspace(transaction: IDBTransaction) {
  const request = transaction.objectStore('continuity').get('epoch')
  request.onsuccess = () => { if ((request.result ?? 0) !== workspaceEpoch) transaction.abort() }
}

export type LocalSnapshot = { gameSaves: unknown[]; statistics: unknown[]; progression: unknown; challengeSaves: Record<string, unknown> }
const stores = ['gameSaves', 'statistics', 'progression', 'challengeSaves', 'continuity']
export const readContinuityState = async <T,>(key: string): Promise<T | undefined> => {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('continuity'), req = tx.objectStore('continuity').get(key)
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}
export const writeContinuityState = async (key: string, value: unknown): Promise<void> => {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('continuity', 'readwrite'); guardWorkspace(tx)
    tx.objectStore('continuity').put(value, key)
    tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error ?? Error('This device changed accounts. Reload ZenPlay.'))
  })
}
export const readLocalSnapshot = async (): Promise<LocalSnapshot> => {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores); guardWorkspace(tx)
    const saves = tx.objectStore('gameSaves').getAll(), stats = tx.objectStore('statistics').getAll(), progress = tx.objectStore('progression').get('local')
    const challenges = tx.objectStore('challengeSaves').getAll(), keys = tx.objectStore('challengeSaves').getAllKeys()
    tx.oncomplete = () => resolve({ gameSaves: saves.result, statistics: stats.result, progression: progress.result,
      challengeSaves: Object.fromEntries(keys.result.map((key, i) => [String(key), challenges.result[i]])) })
    tx.onabort = () => reject(tx.error)
  })
}
export const replaceLocalSnapshot = async (expected: LocalSnapshot, next: LocalSnapshot, switchOwner?: string): Promise<void> => {
  const db = await openDatabase()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, 'readwrite'); guardWorkspace(tx)
    const saves = tx.objectStore('gameSaves').getAll(), stats = tx.objectStore('statistics').getAll(), progress = tx.objectStore('progression').get('local')
    const challenges = tx.objectStore('challengeSaves').getAll(), keys = tx.objectStore('challengeSaves').getAllKeys()
    keys.onsuccess = () => {
      const current = { gameSaves: saves.result, statistics: stats.result, progression: progress.result,
        challengeSaves: Object.fromEntries(keys.result.map((key, i) => [String(key), challenges.result[i]])) }
      if (JSON.stringify(current) !== JSON.stringify(expected)) { tx.abort(); return }
      for (const name of stores.filter(name => name !== 'continuity')) tx.objectStore(name).clear()
      for (const save of next.gameSaves) tx.objectStore('gameSaves').put(save)
      for (const stat of next.statistics) tx.objectStore('statistics').put(stat)
      if (next.progression !== undefined) tx.objectStore('progression').put(next.progression, 'local')
      for (const [key, save] of Object.entries(next.challengeSaves)) tx.objectStore('challengeSaves').put(save, key)
      if (switchOwner) { tx.objectStore('continuity').put((workspaceEpoch ?? 0) + 1, 'epoch'); tx.objectStore('continuity').put(switchOwner, 'owner') }
    }
    tx.oncomplete = () => { if (switchOwner) workspaceEpoch = (workspaceEpoch ?? 0) + 1; resolve() }
    tx.onabort = () => reject(Error('Local play changed. Retry from Profile after finishing in other tabs.'))
  })
}

export interface ChallengeDatabase {
  get(id: string): Promise<unknown>
  put(id: string, value: unknown): Promise<void>
  remove(id: string): Promise<void>
  clear(): Promise<void>
}
export const challengeDatabase: ChallengeDatabase = {
  get: id => withStore('challengeSaves', 'readonly', store => store.get(id)),
  put: async (id, value) => { await withStore('challengeSaves', 'readwrite', store => store.put(value, id)) },
  remove: async id => { await withStore('challengeSaves', 'readwrite', store => store.delete(id)) },
  clear: async () => { await withStore('challengeSaves', 'readwrite', store => store.clear()) },
}
