import type { HealthDatabase } from './db'
import { getDateFromDateTime, getCurrentTimestamp, validateDayBoundaryHour } from '../utils/dateUtils'

// Caller must hold a read/write transaction covering all record tables.
export async function reclassifyRecordDays(database: HealthDatabase, hour: number): Promise<void> {
  validateDayBoundaryHour(hour)
  await database.bloodPressureRecords.toCollection().modify(record => {
    record.date = getDateFromDateTime(record.measuredAt, hour)
  })
  await database.bowelRecords.toCollection().modify(record => {
    record.date = getDateFromDateTime(record.occurredAt, hour)
  })
  await database.bowelDailyStatus.where('status').equals('occurred').delete()
  const dates = new Set((await database.bowelRecords.toArray()).map(record => record.date))
  await database.bowelDailyStatus.bulkPut([...dates].map(date => ({
    date, status: 'occurred' as const, updatedAt: getCurrentTimestamp(),
  })))
}
