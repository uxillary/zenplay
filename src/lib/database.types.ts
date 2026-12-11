export type Database = {
  public: {
    Tables: {
      player_continuity: {
        Row: { owner_id: string; revision: number; document: import('../sync/contracts.ts').SyncDocument }
        Insert: { document: import('../sync/contracts.ts').SyncDocument; revision: number }
        Update: { document?: import('../sync/contracts.ts').SyncDocument; revision?: number }
        Relationships: []
      }
      private_profiles: {
        Row: {
          id: string
          display_name: string
          favourite_game_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          display_name: string
          favourite_game_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          display_name?: string
          favourite_game_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: { [_ in never]: never }
    Functions: { sync_player_continuity: { Args: { expected_revision: number; next_document: import('../sync/contracts.ts').SyncDocument }; Returns: boolean } }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
