import { Capacitor } from '@capacitor/core'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import { db } from '../database/db'
import { getToday } from '../utils/dateUtils'
import { defaultReminders, reminderKeys, reminderLabels } from './reminders'

export const isNativeNotifications = Capacitor.isNativePlatform()
export const NATIVE_PERMISSION_EVENT = 'health-native-permission'
const BASE = 810000000
const DAYS = 30

export async function requestNativeNotificationPermission() {
  const result = await LocalNotifications.requestPermissions()
  window.dispatchEvent(new Event(NATIVE_PERMISSION_EVENT))
  return result.display === 'granted'
}

// Serialize reconciliation so an older database snapshot cannot overwrite a newer one.
let queue: Promise<void> = Promise.resolve()
export function reconcileNativeNotifications(): Promise<void> {
  const next = queue.catch(() => undefined).then(reconcile)
  queue = next
  return next
}

async function reconcile() {
  if (!isNativeNotifications) return
  const permission = await LocalNotifications.checkPermissions()
  if (permission.display !== 'granted') return
  const now = new Date()
  const snapshot = await db.transaction('r', [db.settings, db.bloodPressureRecords, db.bowelRecords, db.bowelDailyStatus], async () => {
    const settings = await db.settings.get(1)
    if (!settings) return null
    const today = getToday(settings.dayBoundaryHour, now)
    const [bp, bowel, statuses] = await Promise.all([
      db.bloodPressureRecords.where('date').aboveOrEqual(today).toArray(),
      db.bowelRecords.where('date').aboveOrEqual(today).toArray(),
      db.bowelDailyStatus.where('date').aboveOrEqual(today).toArray(),
    ])
    return { settings, bp, bowel, statuses }
  })
  if (!snapshot) return
  const { settings, bp, bowel, statuses } = snapshot
  const rules = settings.reminders ?? defaultReminders()
  const desired: LocalNotificationSchema[] = []
  for (let offset = 0; offset < DAYS; offset++) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)
    const dayNumber = Math.floor(Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86400000)
    for (const [index, key] of reminderKeys.entries()) {
      const rule = rules[key]
      if (!rule.enabled) continue
      const [hour, minute] = rule.time.split(':').map(Number)
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute)
      if (at.getTime() <= Date.now()) continue
      const date = getToday(settings.dayBoundaryHour, at)
      const done = key === 'bowel' ? bowel.some(r => r.date === date) || statuses.some(r => r.date === date && r.status === 'none') : bp.some(r => r.date === date && r.timing === key)
      if (done) continue
      const id = BASE + dayNumber * 3 + index
      desired.push({ id, title: `${reminderLabels[key]}の記録`, body: '今日の記録を確認しましょう。', schedule: { at, allowWhileIdle: true }, extra: { key, at: at.getTime() } })
    }
  }
  // iOS has a smaller pending-notification limit; retain the nearest 60.
  desired.sort((a,b) => Number(a.extra.at) - Number(b.extra.at))
  if (Capacitor.getPlatform() === 'ios') desired.splice(60)
  const pending = (await LocalNotifications.getPending()).notifications.filter(n => n.id >= BASE && n.id < BASE + 1000000)
  const wanted = new Map(desired.map(n => [n.id, n]))
  const obsolete = pending.filter(n => !wanted.has(n.id) || Number(n.extra?.at) !== Number(wanted.get(n.id)?.extra.at))
  if (obsolete.length) await LocalNotifications.cancel({ notifications: obsolete.map(n => ({ id: n.id })) })
  const unchanged = new Set(pending.filter(n => !obsolete.some(o => o.id === n.id)).map(n => n.id))
  const additions = desired.filter(n => !unchanged.has(n.id) && Number(n.extra.at) > Date.now())
  if (additions.length) await LocalNotifications.schedule({ notifications: additions })
}
