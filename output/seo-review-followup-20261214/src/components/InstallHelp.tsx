import type { ApplicationIdentity } from '../app/applicationIdentity'
import type { useInstallation } from '../lib/useInstallation'
import { shouldHandleLinkClick } from '../app/navigation'
import { RoomIcon } from './RoomIcon'

export const InstallHelp = ({ identity, installation, standalone = false }: { identity: ApplicationIdentity; installation?: ReturnType<typeof useInstallation>; standalone?: boolean }) => {
  const experience = installation?.experience
  const Heading = standalone ? 'h2' : 'h3'
  const Subheading = standalone ? 'h3' : 'h4'
  return <section className="zp-install-help" aria-label={`Add ${identity.name} to home screen`}>
    <Heading>Add {identity.name} to home screen</Heading>
    {experience === 'installed' ? <p>You are using an app window. To add this game or another game, open its page in your browser.</p> : <>
      {experience === 'prompt' ? <button type="button" className="zen-game-button" onClick={() => void installation?.install()}>Install {identity.name}</button> : null}
      <div className="zp-install-devices">
        <section><span className="zp-device-icon"><RoomIcon name="phone" /></span><Subheading>iPhone &amp; iPad</Subheading><ol><li>Open this page in Safari.</li><li>Choose Share → Add to Home Screen.</li><li>Keep “Open as Web App” on, if offered, then Add.</li></ol></section>
        <section><span className="zp-device-icon"><RoomIcon name="phone" /></span><Subheading>Android</Subheading><ol><li>Open this page in your browser.</li><li>Open the browser menu.</li><li>Choose Install app or Add to Home screen.</li></ol></section>
        <section><span className="zp-device-icon"><RoomIcon name="display" /></span><Subheading>Computer</Subheading><ol><li>Open this page in your browser.</li><li>Look for the install icon in the address bar or app menu.</li><li>Follow your browser’s steps.</li></ol></section>
      </div>
      <div className="zp-install-details"><Subheading>No install option?</Subheading><p>Some browsers offer a shortcut that opens a tab, or cannot install individual games alongside ZenPlay. Bookmark this page or keep playing here.</p></div>
      {installation?.needsFreshDocument ? <p><a className="underline" href={identity.startUrl} onClick={event => {
        if (shouldHandleLinkClick(event)) { event.preventDefault(); void installation.openFreshPage() }
      }}>Open a fresh {identity.name} page</a> to check its install option. This reloads the page after pending saves finish.</p> : null}
    </>}
    <aside className="zp-install-notice"><RoomIcon name="offline" /><div><Subheading>Ready for offline play</Subheading><p>Launch this icon to open {identity.name} directly. Open it online first and let its offline copy finish before trying offline.</p></div></aside>
    <aside className="zp-install-notice zp-install-notice--saves"><RoomIcon name="shield" /><div><Subheading>Keep your progress close</Subheading><p>On iPhone and iPad, home-screen apps can have separate saves, settings and sign-ins from Safari and other installations. Keep your original game until you have checked your progress.</p></div></aside>
    {installation?.message ? <p role="status" aria-live="polite">{installation.message}</p> : null}
  </section>
}
