import { useEffect, useState } from 'react'
import { liveQuery } from 'dexie'
import { LocalNotifications } from '@capacitor/local-notifications'
import { useNavigate } from 'react-router-dom'
import { db } from '../../database/db'
import { NATIVE_PERMISSION_EVENT, reconcileNativeNotifications } from '../../services/nativeNotifications'

export default function NativeNotificationManager() {
  const navigate = useNavigate()
  const [error, setError] = useState(false)
  useEffect(() => {
    let active = true
    const refresh = () => {
      if (!active) return
      void reconcileNativeNotifications().then(() => { if (active) setError(false) }).catch(() => { if (active) setError(true) })
    }
    const subscription = liveQuery(() => db.transaction('r', [db.settings, db.bloodPressureRecords, db.bowelRecords, db.bowelDailyStatus], () => Promise.all([
      db.settings.toArray(), db.bloodPressureRecords.toArray(), db.bowelRecords.toArray(), db.bowelDailyStatus.toArray(),
    ]))).subscribe({ next: refresh, error: () => { if (active) setError(true) } })
    const listener = LocalNotifications.addListener('localNotificationActionPerformed', event => {
      if (!active) return
      const key = event.notification.extra?.key
      if (key === 'morning' || key === 'night' || key === 'bowel') navigate(`/record?type=${key === 'bowel' ? 'bowel' : 'bloodPressure'}`)
    })
    void listener.catch(() => { if (active) setError(true) })
    const visible = () => { if (document.visibilityState === 'visible') refresh() }
    window.addEventListener('focus', refresh)
    window.addEventListener(NATIVE_PERMISSION_EVENT, refresh)
    document.addEventListener('visibilitychange', visible)
    const timer = window.setInterval(visible, 60000)
    return () => {
      active = false
      subscription.unsubscribe()
      void listener.then(handle => handle.remove()).catch(() => undefined)
      window.removeEventListener('focus', refresh)
      window.removeEventListener(NATIVE_PERMISSION_EVENT, refresh)
      document.removeEventListener('visibilitychange', visible)
      window.clearInterval(timer)
    }
  }, [navigate])
  return error ? <section className="panel" role="status">通知の予約に失敗しました。通知権限を確認し、アプリを開き直してください。</section> : null
}
