import type { StarStage } from './model'
import { starSettings, type StarSetting } from './presentation.ts'

type CardOptions = { setting?: StarSetting; keepsake?: string }
export const profileCardDocument = (name: string, stage: StarStage | null, encoded: string | null, options: CardOptions = {}) => {
  const escape = (value: string) => value.replace(/[<>&"']/g, character => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[character]!)
  const setting = options.setting ?? starSettings[0], safeName = Array.from(name).slice(0, 32).join('')
  const fontSize = Math.min(32, 640 / Math.max(1, Array.from(safeName).length))
  const portrait = stage && encoded ? `<image href="${encoded}" x="300" y="90" width="200" height="200"/>` : `<circle cx="400" cy="190" r="66" fill="none" stroke="${setting.trim}" stroke-width="2"/><text x="400" y="213" text-anchor="middle" font-family="Georgia,serif" font-size="64" fill="${setting.trim}">${escape(Array.from(safeName)[0]?.toUpperCase() ?? 'Y')}</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440"><rect width="800" height="440" rx="32" fill="${setting.paper}"/><rect x="20" y="20" width="760" height="400" rx="20" fill="none" stroke="${setting.trim}"/><text x="56" y="80" font-family="Georgia,serif" font-size="24" fill="${setting.trim}">ZenPlay · My games room</text>${portrait}<text x="400" y="330" text-anchor="middle" font-family="Georgia,serif" font-size="${fontSize}" fill="#fff8e8">${escape(safeName)}</text><text x="400" y="377" text-anchor="middle" font-family="sans-serif" font-size="20" fill="${setting.trim}">${stage ? escape(stage.name) + ' · Profile decoration' : 'Private games room'}</text>${options.keepsake ? `<text x="400" y="406" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#fff8e8">Earned emblem · ${escape(options.keepsake)}</text>` : ''}</svg>`
}

// Entirely local and deliberately opt-in. No account identifier or spend total.
export const saveProfileCard = async (name: string, stage: StarStage | null, artwork: string | null, options: CardOptions = {}) => {
  let encoded: string | null = null
  if (stage && artwork) {
    const response = await fetch(artwork)
    if (!response.ok) throw Error('Your card could not be prepared. Please try again.')
    const blob = await response.blob()
    encoded = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(blob) })
  }
  const svg = profileCardDocument(name, stage, encoded, options)
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = 'zenplay-my-star.svg'; document.body.append(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
