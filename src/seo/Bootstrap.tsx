import { useEffect, useState, type ComponentType } from 'react'
import { appPathForNavigation, type AppNavigation } from '../app/navigation'
import { PublicShell } from './PublicShell'
import { useLocale } from '../i18n/localeContext'

export const Bootstrap = ({ navigation }: { navigation: AppNavigation }) => {
  const { t } = useLocale()
  const [runtime, setRuntime] = useState<{ App: ComponentType } | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  useEffect(() => {
    let active = true
    const load = navigation.language ? import('../i18n/PilotApp').then(module => ({ App: module.PilotApp })) : import('../app/App')
    void load.then((module) => {
      if (active) setRuntime(module)
    }).catch(() => { if (active) setLoadFailed(true) })
    return () => { active = false }
  }, [navigation.language])
  // First browser render matches build output, independent of stored state.
  const ClientApp = runtime?.App
  return ClientApp ? <ClientApp /> : <>
    <PublicShell navigation={navigation} />
    {loadFailed ? <p role="alert" className="p-4">{t('ZenPlay could not load.')} <a href={navigation.screen === 'not-found' ? '/' : appPathForNavigation(navigation)} className="underline">{t('Reload ZenPlay')}</a></p> : null}
  </>
}
