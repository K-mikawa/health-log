import { db } from './db'
import { getSettings, validateSettings } from './settingsRepository'
import { validateBloodPressureInput } from './bloodPressureRepository'
import { validateBowelInput } from './bowelRepository'
import { getDateFromDateTime, getToday, isValidDateString } from '../utils/dateUtils'
import type { AppSettings, BloodPressureRecord, BowelRecord, BowelDailyStatus } from '../types/health'

export interface HealthBackup {
  format: 'health-log'; version: 1; exportedAt: string
  settings: AppSettings
  bloodPressureRecords: BloodPressureRecord[]
  bowelRecords: BowelRecord[]
  bowelDailyStatus: BowelDailyStatus[]
}
export async function createBackup(): Promise<HealthBackup> {
  return db.transaction('r', [db.settings, db.bloodPressureRecords, db.bowelRecords, db.bowelDailyStatus], async () => ({
    format: 'health-log' as const, version: 1 as const, exportedAt: new Date().toISOString(),
    settings: await getSettings(), bloodPressureRecords: await db.bloodPressureRecords.toArray(),
    bowelRecords: await db.bowelRecords.toArray(), bowelDailyStatus: await db.bowelDailyStatus.toArray(),
  }))
}
function requireValid(ok: unknown, message: string): asserts ok {
  if (!ok) throw new Error(message)
}
function validTimestamp(value: unknown): boolean {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}
function validateRecords(records: (BloodPressureRecord | BowelRecord)[]) {
  const ids = new Set<number>()
  for (const r of records) {
    requireValid(r && typeof r === 'object' && typeof r.id === 'number' && Number.isSafeInteger(r.id) && r.id > 0 && !ids.has(r.id), '記録IDが不正または重複しています')
    ids.add(r.id)
    requireValid(typeof r.memo === 'string' && validTimestamp(r.createdAt) && validTimestamp(r.updatedAt), '記録のメモまたは更新日時が不正です')
  }
}
export function parseBackup(text: string): HealthBackup {
  const b = JSON.parse(text) as HealthBackup
  requireValid(b && b.format === 'health-log' && b.version === 1 && validTimestamp(b.exportedAt), '対応していないバックアップ形式です')
  requireValid(b.settings && b.settings.id === 1 && validTimestamp(b.settings.updatedAt), '設定データが不正です')
  validateSettings(b.settings)
  requireValid(Array.isArray(b.bloodPressureRecords) && Array.isArray(b.bowelRecords) && Array.isArray(b.bowelDailyStatus), '記録データが不足しています')
  validateRecords(b.bloodPressureRecords); validateRecords(b.bowelRecords)
  const hour = b.settings.dayBoundaryHour
  for (const r of b.bloodPressureRecords) {
    validateBloodPressureInput(r)
    requireValid(r.date === getDateFromDateTime(r.measuredAt, hour), '血圧の記録日が一致しません')
  }
  for (const r of b.bowelRecords) {
    validateBowelInput(r)
    requireValid(r.date === getDateFromDateTime(r.occurredAt, hour), 'お通じの記録日が一致しません')
  }
  const dates = new Set<string>(), occurred = new Set(b.bowelRecords.map(r => r.date))
  for (const s of b.bowelDailyStatus) {
    requireValid(s && typeof s.date === 'string' && isValidDateString(s.date) && s.date <= getToday(hour) && !dates.has(s.date) && validTimestamp(s.updatedAt), '日別排便状態が不正です')
    requireValid(s.status === (occurred.has(s.date) ? 'occurred' : 'none'), '日別排便状態と記録が一致しません')
    dates.add(s.date)
  }
  requireValid([...occurred].every(d => dates.has(d)), '日別排便状態が不足しています')
  return b
}
export async function restoreBackup(text: string): Promise<void> {
  const b = parseBackup(text)
  await db.transaction('rw', [db.settings, db.bloodPressureRecords, db.bowelRecords, db.bowelDailyStatus], async () => {
    await db.bloodPressureRecords.clear(); await db.bowelRecords.clear(); await db.bowelDailyStatus.clear(); await db.settings.clear()
    await db.bloodPressureRecords.bulkAdd(b.bloodPressureRecords)
    await db.bowelRecords.bulkAdd(b.bowelRecords)
    await db.bowelDailyStatus.bulkAdd(b.bowelDailyStatus)
    await db.settings.add(b.settings)
  })
}
