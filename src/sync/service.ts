import { emptyDocument, equal, type Choices, type Conflict, type SyncDocument, type SyncTransport } from './contracts.ts'
import { mergeDocuments } from './merge.ts'
import { validateDocument } from './validation.ts'

export type Checkpoint = { base: SyncDocument; lastSync?: string }
export interface SyncLocalPort<T> {
  owner(): Promise<string | undefined>
  bind(owner: string): Promise<void>
  checkpoint(owner: string): Promise<Checkpoint | undefined>
  capture(): Promise<{ token: T; document: SyncDocument }>
  apply(token: T, document: SyncDocument): Promise<void>
  commit(owner: string, checkpoint: Checkpoint): Promise<void>
}
export type SyncState = { status: 'guest' | 'connect' | 'separate' | 'offline' | 'syncing' | 'saved' | 'conflict' | 'retry'; lastSync?: string; conflicts: Conflict[]; message?: string }
export class ContinuityService<T> {
  private user: string | undefined
  private generation = 0
  private running = false
  private consent = false
  private paused = false
  setPaused(paused: boolean) { this.paused = paused }
  private pending: Conflict[] = []
  state: SyncState = { status: 'guest', conflicts: [] }
  onChange: (state: SyncState) => void = () => {}
  private readonly local: SyncLocalPort<T>
  private readonly transport: SyncTransport
  private readonly online: () => boolean
  constructor(local: SyncLocalPort<T>, transport: SyncTransport, online: () => boolean = () => true) { this.local = local; this.transport = transport; this.online = online }
  private update(state: SyncState) { this.state = state; this.onChange(state) }
  async authenticate(user?: string) {
    if (user === this.user) return
    this.user = user; const generation = ++this.generation; this.consent = false; this.pending = []
    this.update({ status: user ? 'connect' : 'guest', conflicts: [] })
    if (!user) return
    const [owner, checkpoint] = await Promise.all([this.local.owner(), this.local.checkpoint(user)])
    if (generation !== this.generation) return
    this.consent = owner === user && !!checkpoint
    this.update({ status: owner && owner !== user ? 'separate' : this.consent ? this.online() ? 'retry' : 'offline' : 'connect', lastSync: checkpoint?.lastSync, conflicts: [] })
  }
  async connect() {
    const user = this.user, generation = this.generation
    if (!user) return
    const owner = await this.local.owner()
    if (generation !== this.generation) return
    if (owner && owner !== user) { this.update({ status: 'separate', conflicts: [] }); return }
    await this.local.bind(user)
    if (generation !== this.generation) return
    this.consent = true
    // Consent persists even when the first network request cannot finish.
    if (!await this.local.checkpoint(user)) await this.local.commit(user, { base: emptyDocument() })
    await this.sync()
  }
  async sync(choices: Choices = {}) {
    if (!this.user || !this.consent || this.running || this.paused) return
    const user = this.user, generation = this.generation
    const current = () => generation === this.generation && this.user === user && !this.paused
    if (!this.online()) { this.update({ ...this.state, status: 'offline' }); return }
    this.running = true
    this.update({ ...this.state, status: 'syncing', message: undefined })
    try {
      for (let attempt = 0; attempt < 3; attempt++) {
        if (await this.local.owner() !== user) { if (current()) this.update({ status: 'separate', conflicts: [] }); return }
        const checkpoint = await this.local.checkpoint(user) ?? { base: emptyDocument() }
        const [capture, remote] = await Promise.all([this.local.capture(), this.transport.read(user)])
        if (!current()) return
        validateDocument(capture.document); validateDocument(remote.document)
        const local = structuredClone(capture.document)
        local.archive = { ...checkpoint.base.archive, ...local.archive }
        for (const key of Object.keys(checkpoint.base.values)) if (!(key in local.values) && /^(save|daily|equipment)\//.test(key)) local.values[key] = null
        let merged = mergeDocuments(checkpoint.base, local, remote.document)
        // Choices apply only to the exact alternatives the player inspected.
        const safeChoices = Object.fromEntries(Object.entries(choices).filter(([key]) => {
          const before = this.pending.find(conflict => conflict.key === key), now = merged.conflicts.find(conflict => conflict.key === key)
          return before && now && equal(before, now)
        })) as Choices
        if (Object.keys(safeChoices).length) merged = mergeDocuments(checkpoint.base, local, remote.document, safeChoices)
        if (merged.conflicts.length) {
          this.pending = merged.conflicts
          this.update({ status: 'conflict', lastSync: checkpoint.lastSync, conflicts: merged.conflicts }); return
        }
        if (!current()) return
        if (!equal(merged.document, remote.document) && !await this.transport.compareAndSet(user, remote.revision, merged.document)) continue
        if (!current()) return
        await this.local.apply(capture.token, merged.document)
        if (!current()) return
        const next = { base: merged.document, lastSync: new Date().toISOString() }
        await this.local.commit(user, next)
        this.pending = []
        this.update({ status: 'saved', lastSync: next.lastSync, conflicts: [] }); return
      }
      throw Error('Another device is saving. Try again in a moment.')
    } catch {
      if (current()) this.update({ ...this.state, status: this.online() ? 'retry' : 'offline', message: 'Your local play is safe. Check your connection or sign in again, then retry.' })
    } finally { this.running = false }
  }
}
