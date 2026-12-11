import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppSettings, useActualDateTime } from '../../hooks/useHealthData'
import { db } from '../../database/db'
import { getToday } from '../../utils/dateUtils'
import { reminderDue, reminderKeys, reminderLabels, reminderToken, type ReminderKey } from '../../services/reminders'

export default function ReminderBanner() {
  const settings = useAppSettings()
  const clock = useActualDateTime()
  const [pending, setPending] = useState<ReminderKey[]>([])
  useEffect(() => {
    if (!settings) return
    let cancelled = false
    const currentSettings = settings
    async function check() {
    const now = new Date(clock)
    const date = getToday(currentSettings.dayBoundaryHour, now)
    const [bp, bowel, status] = await db.transaction('r', [db.bloodPressureRecords, db.bowelRecords, db.bowelDailyStatus], async () => Promise.all([db.bloodPressureRecords.where('date').equals(date).toArray(), db.bowelRecords.where('date').equals(date).toArray(), db.bowelDailyStatus.get(date)]))
    if (cancelled) return
    const done = (key: ReminderKey) => key === 'bowel' ? bowel.length > 0 || status?.status === 'none' : bp.some(r => r.timing === key)
    const due = reminderKeys.filter(key => reminderDue(currentSettings,key,now) && !done(key))
    setPending(old => {
      const next = old.filter(key => due.includes(key))
      return next.length === old.length ? old : next
    })
    for (const key of due) {
      const token = reminderToken(currentSettings,key,now)
      try { if (localStorage.getItem(token)) continue; localStorage.setItem(token,'1') } catch { continue }
      setPending(old => old.includes(key) ? old : [...old,key])
      if ('Notification' in window && Notification.permission === 'granted') {
        const title = 'まいにち健康記録のお知らせ'
        const options = { body: '記録を確認しましょう。', tag: token, data: { url: `#/record?type=${key === 'bowel' ? 'bowel' : 'bloodPressure'}` } }
        try {
          const notification = new Notification(title,options)
          notification.onclick = () => { window.focus(); window.location.hash = options.data.url; notification.close() }
        } catch { /* Mobile browsers may require service worker notifications; retain the in-app banner. */ }
      }
    }
    }
    void check().catch(() => undefined)
    return () => { cancelled = true }
  }, [settings,clock])
  if (!pending.length) return null
  return <section className="panel reminder-banner" aria-label="記録のお知らせ">{pending.map(key => <div className="reminder-banner-row" key={key}><Link to={`/record?type=${key === 'bowel' ? 'bowel' : 'bloodPressure'}`}>{reminderLabels[key]}を記録する</Link><button onClick={() => setPending(old => old.filter(k => k !== key))} aria-label="閉じる">×</button></div>)}</section>
}
