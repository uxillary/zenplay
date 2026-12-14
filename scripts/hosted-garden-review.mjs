// Private TEST-only built frontend. No account sessions or private keys in its files.
import { build, preview } from 'vite'
import { mkdir, rm } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
export async function startHostedGardenReview(keys, publicKeys) {
  const output = resolve('node_modules/.tmp/garden-hosted-' + crypto.randomUUID())
  await mkdir(output, { recursive: true })
  const cleanup = async () => {
    if (!output.startsWith(resolve('node_modules/.tmp') + sep)) throw Error('Invalid private review path')
    await rm(output, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
  let server
  try {
    await build({ mode: 'garden-review', cacheDir: 'node_modules/.cache/garden-hosted-offline', define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(keys.url),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(keys.publicKey),
      'import.meta.env.VITE_SUPPORT_CHECKOUT_MODE': JSON.stringify('test'),
      'import.meta.env.VITE_GARDEN_HOSTED_TEST': JSON.stringify('enabled'),
      'import.meta.env.VITE_COMMERCE_SIMULATION': JSON.stringify(''),
      'import.meta.env.VITE_GARDEN_RECEIPT_PUBLIC_KEYS': JSON.stringify(JSON.stringify(publicKeys)),
    }, build: { outDir: output, emptyOutDir: true } })
    server = await preview({ mode: 'garden-review', build: { outDir: output }, preview: { host: '127.0.0.1', port: 5194, strictPort: true } })
    return { origin: 'http://127.0.0.1:5194', async close() {
      server.httpServer.closeAllConnections()
      await new Promise(resolve => server.httpServer.close(resolve))
      await cleanup()
    } }
  } catch (error) { await cleanup(); throw error }
}
