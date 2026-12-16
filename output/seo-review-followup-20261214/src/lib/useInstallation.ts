import { useEffect, useState } from 'react'
import type { ApplicationIdentity } from '../app/applicationIdentity'
import { getInstallExperience, isStandaloneMode } from './pwa'
import { waitForGameWrites } from '../persistence/pendingWrites'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export const useInstallation = (identity: ApplicationIdentity, gameId: string | null = null) => {
  const [documentManifest] = useState(() => document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.getAttribute('href'))
  const [prompt, setPrompt] = useState<InstallPromptEvent | null>(null)
  const [message, setMessage] = useState('')
  const [standalone, setStandalone] = useState(() => isStandaloneMode(window.matchMedia('(display-mode: standalone)').matches, (navigator as Navigator & { standalone?: boolean }).standalone === true))
  // A deferred event has no manifest identifier. Never reuse it after an identity
  // change, even when navigating back. A fresh document is the reliable fallback.
  const [visit, setVisit] = useState({ manifest: identity.manifest, invalidated: false })
  if (visit.manifest !== identity.manifest) setVisit({ manifest: identity.manifest, invalidated: true })
  const freshDocument = documentManifest === identity.manifest && !visit.invalidated
  useEffect(() => {
    const mode = window.matchMedia('(display-mode: standalone)')
    const syncMode = () => setStandalone(isStandaloneMode(mode.matches, (navigator as Navigator & { standalone?: boolean }).standalone === true))
    const onPrompt = (event: Event) => {
      event.preventDefault()
      if (freshDocument) setPrompt(event as InstallPromptEvent)
    }
    const onInstalled = () => { setPrompt(null); setMessage('The browser reports installation complete. Check your home screen or apps list.') }
    mode.addEventListener('change', syncMode)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      mode.removeEventListener('change', syncMode)
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [freshDocument])
  const promptAvailable = freshDocument && Boolean(prompt)
  const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return {
    experience: getInstallExperience(standalone, promptAvailable, ios),
    needsFreshDocument: !freshDocument,
    message: freshDocument ? message : '',
    openFreshPage: async () => {
      if (gameId) await waitForGameWrites(gameId)
      window.location.assign(identity.startUrl)
    },
    install: async () => {
      if (!promptAvailable || !prompt) return
      setPrompt(null)
      try {
        await prompt.prompt()
        const choice = await prompt.userChoice
        setMessage(choice.outcome === 'accepted' ? 'Installation requested. Follow your browser to finish.' : 'You can keep playing here and add it later.')
      } catch { setMessage('The install prompt is unavailable. Use your browser menu, or keep playing here.') }
    },
  }
}
