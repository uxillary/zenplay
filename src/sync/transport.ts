import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../lib/database.types.ts'
import { emptyDocument, type SyncTransport, type RemoteSnapshot } from './contracts.ts'
import { validateDocument } from './validation.ts'

export const supabaseTransport = (client: SupabaseClient<Database>): SyncTransport => {
  const checkOwner = async (owner: string) => {
    const { data, error } = await client.auth.getUser()
    if (error || data.user?.id !== owner) throw Error('Sign in again to continue syncing.')
  }
  return {
    async read(owner) {
      await checkOwner(owner)
      const { data, error } = await client.from('player_continuity').select('revision, document').eq('owner_id', owner).maybeSingle()
      if (error) throw error
      if (!data) return { revision: 0, document: emptyDocument() }
      validateDocument(data.document)
      return data as RemoteSnapshot
    },
    async compareAndSet(owner, revision, document) {
      validateDocument(document)
      await checkOwner(owner)
      const { data, error } = await client.rpc('sync_player_continuity', { expected_revision: revision, next_document: document })
      if (error) throw error
      return data === true
    },
  }
}
