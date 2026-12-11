import Dexie from 'dexie'
import { reclassifyRecordDays } from './dayBoundary'
import { DEFAULT_DAY_BOUNDARY_HOUR } from '../utils/dateUtils'
import type { Table } from 'dexie'

import type {
  BloodPressureRecord,
  BowelRecord,
  BowelDailyStatus,
  AppSettings,
} from '../types/health'

// ============================================
// 1. データベースの定義
// ============================================

export class HealthDatabase extends Dexie {
  bloodPressureRecords!:
    Table<BloodPressureRecord, number>

  bowelRecords!:
    Table<BowelRecord, number>

  bowelDailyStatus!:
    Table<BowelDailyStatus, string>

  settings!:
    Table<AppSettings, number>

  constructor(
    databaseName: string = 'HealthLogDatabase',
  ) {
    super(databaseName)

    // ========================================
    // データベース Version 1
    // ========================================

    this.version(1).stores({
      bloodPressureRecords:
        '++id, date, measuredAt, timing',

      bowelRecords:
        '++id, date, occurredAt, condition',

      bowelDailyStatus:
        'date, status',

      settings:
        'id',
    })
    this.version(2).stores({}).upgrade(async tx => {
      const database = tx.db as HealthDatabase
      const settings = await database.settings.get(1)
      const hour = settings?.dayBoundaryHour ?? DEFAULT_DAY_BOUNDARY_HOUR
      if (settings) await database.settings.put({ ...settings, dayBoundaryHour: hour })
      await reclassifyRecordDays(database, hour)
    })
  }
}

// ============================================
// 2. データベースのインスタンス
// ============================================

export const db = new HealthDatabase()