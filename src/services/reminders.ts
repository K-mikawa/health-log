import type { AppSettings } from '../types/health'
import { getToday } from '../utils/dateUtils'
export const reminderKeys = ['morning', 'night', 'bowel'] as const
export type ReminderKey = typeof reminderKeys[number]
export type ReminderSettings = Record<ReminderKey, { enabled: boolean; time: string }>
export const defaultReminders = (): ReminderSettings => ({ morning: { enabled: false, time: '08:00' }, night: { enabled: false, time: '22:00' }, bowel: { enabled: false, time: '21:00' } })
export const reminderLabels = { morning: '朝の血圧', night: '夜の血圧', bowel: 'お通じ' }
export function reminderDue(settings: AppSettings, key: ReminderKey, now: Date): boolean {
  const rule = (settings.reminders ?? defaultReminders())[key]
  if (!rule.enabled) return false
  const [h, m] = rule.time.split(':').map(Number)
  const offset = (hour: number, minute: number) => ((hour - settings.dayBoundaryHour + 24) % 24) * 60 + minute
  return offset(now.getHours(), now.getMinutes()) >= offset(h, m)
}
export function reminderToken(settings: AppSettings, key: ReminderKey, now: Date) {
  return `health-reminder:${key}:${getToday(settings.dayBoundaryHour, now)}`
}
