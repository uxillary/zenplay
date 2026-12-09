import type { ApplicationIdentity } from '../app/applicationIdentity'
import type { useInstallation } from '../lib/useInstallation'
import { shouldHandleLinkClick } from '../app/navigation'

export const InstallHelp = ({ identity, installation }: { identity: ApplicationIdentity; installation?: ReturnType<typeof useInstallation> }) => {
  const experience = installation?.experience
  return <section className="space-y-3" aria-label={`Add ${identity.name} to home screen`}>
    <h3 className="font-bold">Add {identity.name} to home screen</h3>
    {experience === 'installed' ? <p>You are using an app window. To add this game or another game, open its page in your browser.</p> : <>
      {experience === 'prompt' ? <button type="button" className="zen-game-button" onClick={() => void installation?.install()}>Install {identity.name}</button> : null}
      <p>In iPhone or iPad Safari, open this page, choose Share → Add to Home Screen, then Add. If offered, keep “Open as Web App” enabled.</p>
      <p>On Android, use the browser menu → Install app or Add to Home screen. On a computer, look for the install icon in the address bar or the browser’s app menu.</p>
      <p>Your browser may offer a shortcut that opens a browser tab, rather than a separate app. Some browsers cannot install individual games alongside ZenPlay. If no option is offered, keep playing here or bookmark this page.</p>
      {installation?.needsFreshDocument ? <p><a className="underline" href={identity.startUrl} onClick={event => {
        if (shouldHandleLinkClick(event)) { event.preventDefault(); void installation.openFreshPage() }
      }}>Open a fresh {identity.name} page</a> to check its install option. This reloads the page after pending saves finish.</p> : null}
    </>}
    <p>Launch this icon to open {identity.name} directly. Open it online first and allow its offline copy to finish before trying offline.</p>
    <p>On iPhone and iPad, home-screen apps can have separate saves, settings and sign-ins from Safari and other installations. Keep your original game available until you have checked your progress.</p>
    {installation?.message ? <p role="status" aria-live="polite">{installation.message}</p> : null}
  </section>
}
