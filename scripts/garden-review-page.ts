import type { Plugin, ResolvedConfig } from 'vite'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
// Private, noindex test build, using the actual app bundles and production worker.
export const gardenReviewPage = (): Plugin => {
  let config: ResolvedConfig
  return { name: 'private-garden-review-page', enforce: 'pre', configResolved(value) { config = value },
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url?.split('?')[0]
        if (!['/dev/english-garden-purchase/', '/dev/english-garden-purchase/index.html'].includes(path ?? '')) return next()
        void readFile(resolve(config.root, config.build.outDir, 'dev/english-garden-purchase/index.html'), 'utf8').then(html => {
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow' }); response.end(html)
        }).catch(next)
      })
    }, writeBundle: { order: 'post', sequential: true, async handler() {
    const output = resolve(config.root, config.build.outDir), html = await readFile(resolve(output, 'index.html'), 'utf8')
    const scripts = [...html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/g)].map(match => match[0]).filter(tag => tag.includes('type="module"') && tag.includes('src='))
    const styles = [...html.matchAll(/<link\b[^>]*>/g)].map(match => match[0]).filter(tag => tag.includes('rel="stylesheet"'))
    if (scripts.length !== 1) throw Error('Private review entry could not be resolved')
    const directory = resolve(output, 'dev/english-garden-purchase'); await mkdir(directory, { recursive: true })
    await writeFile(resolve(directory, 'index.html'), `<!doctype html><html lang="en" data-indexing="noindex"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>English Garden · private test preview</title><link rel="manifest" href="/manifest.webmanifest">${styles.join('')}${scripts.join('')}</head><body><div id="root"></div></body></html>`)
  } } }
}
