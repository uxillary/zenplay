/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  readonly VITE_ACCOUNT_PREVIEW?: boolean
  readonly VITE_ACCOUNT_PREVIEW_LABEL?: string
  readonly VITE_ACCOUNT_SYNC_ENABLED?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
