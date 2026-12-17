// A separate, noindex build. Never alters the normal release output/locale flags.
import { spawnSync } from 'node:child_process'
process.env.ZENPLAY_LOCALE_PREVIEW = '1'
if (process.argv.includes('build')) {
  for (const args of [
    ['node_modules/typescript/bin/tsc', '-b'],
    ['node_modules/vite/bin/vite.js', 'build', '--mode', 'ml01', '--ssr', 'src/seo/render.tsx', '--outDir', 'dist-ssr/ml01'],
    ['node_modules/vite/bin/vite.js', 'build', '--mode', 'ml01', '--outDir', 'dist-ml01'],
  ]) {
    const result = spawnSync(process.execPath, args, { stdio: 'inherit', windowsHide: true, env: process.env })
    if (result.status !== 0) process.exit(result.status ?? 1)
  }
} else {
  const { preview } = await import('vite')
  const server = await preview({ mode: 'ml01', build: { outDir: 'dist-ml01' }, preview: { host: '127.0.0.1', port: 4188, strictPort: true } })
  server.printUrls()
}
