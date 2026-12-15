// Uses the same catalogue as routes/manifests. Requires Python 3 + Pillow;
// no runtime or npm dependency. Set ZENPLAY_ICON_PYTHON if python is not on PATH.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { gameCatalogue } from '../src/app/gameCatalogue.ts'
await import('./generate-freecell-icons.mjs')

const result = spawnSync(process.env.ZENPLAY_ICON_PYTHON || 'python', [fileURLToPath(new URL('./generate-game-icons.py', import.meta.url))], {
  input: JSON.stringify(gameCatalogue.filter(game => game.id !== 'freecell')), encoding: 'utf8', windowsHide: true,
})
if (result.stdout) process.stdout.write(result.stdout)
if (result.stderr) process.stderr.write(result.stderr)
if (result.error) throw result.error
process.exitCode = result.status ?? 1
