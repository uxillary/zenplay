import type { StarStage } from './model'
import { starSettings, type StarSetting } from './presentation'

// Entirely local and deliberately opt-in. No account identifier or spend total.
export const saveProfileCard = async (name: string, stage: StarStage, artwork: string, options: { setting?: StarSetting; keepsake?: string } = {}) => {
  const response = await fetch(artwork)
  if (!response.ok) throw Error('Your card could not be prepared. Please try again.')
  const blob = await response.blob()
  const encoded = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(blob) })
  const escape = (value: string) => value.replace(/[<>&"']/g, character => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[character]!)
  const setting = options.setting ?? starSettings[0], safeName = name.slice(0, 32)
  const fontSize = Math.min(32, 640 / Math.max(1, Array.from(safeName).length))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="440" viewBox="0 0 800 440"><rect width="800" height="440" rx="32" fill="${setting.paper}"/><rect x="20" y="20" width="760" height="400" rx="20" fill="none" stroke="${setting.trim}"/><text x="56" y="80" font-family="Georgia,serif" font-size="24" fill="${setting.trim}">ZenPlay · My games room</text><image href="${encoded}" x="300" y="90" width="200" height="200"/><text x="400" y="330" text-anchor="middle" font-family="Georgia,serif" font-size="${fontSize}" fill="#fff8e8">${escape(safeName)}</text><text x="400" y="377" text-anchor="middle" font-family="sans-serif" font-size="20" fill="${setting.trim}">${escape(stage.name)} · Profile decoration</text>${options.keepsake ? `<text x="400" y="406" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#fff8e8">Earned emblem · ${escape(options.keepsake)}</text>` : ''}</svg>`
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
  const link = document.createElement('a'); link.href = url; link.download = 'zenplay-my-star.svg'; document.body.append(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
