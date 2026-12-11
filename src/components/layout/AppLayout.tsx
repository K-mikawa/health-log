import NativeNotificationManager from './NativeNotificationManager'
import { isNativeNotifications } from '../../services/nativeNotifications'
import { useEffect } from 'react'
import { useAppSettings } from '../../hooks/useHealthData'
import PwaUpdateBanner from './PwaUpdateBanner'
import ReminderBanner from './ReminderBanner'
import { Outlet } from 'react-router-dom'

import Header from './Header'
import BottomNavigation from './BottomNavigation'

export default function AppLayout() {
  const settings = useAppSettings()
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      document.documentElement.dataset.theme = settings?.theme === 'dark' || (settings?.theme === 'system' && media.matches) ? 'dark' : 'light'
      document.documentElement.dataset.fontSize = settings?.fontSize ?? 'medium'
    }
    apply(); media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [settings?.theme, settings?.fontSize])
  return (
    <div className="app-shell">
      <Header />

      <main className="app-main">
        <PwaUpdateBanner />
        {isNativeNotifications ? <NativeNotificationManager /> : <ReminderBanner />}
        <Outlet />
      </main>

      <BottomNavigation />
    </div>
  )
}