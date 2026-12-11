import { isValidBowelAmount } from '../utils/bowelAmountStatistics'
import { db } from './db'
import { getSettings, getCurrentRecordDate } from './settingsRepository'

import type {
  BowelInput,
  BowelRecord,
  BowelDailyStatus,
  Period,
  BowelCondition,
} from '../types/health'

import {
  getDateFromDateTime,
  getCurrentTimestamp,
  getPeriodRange,
  getLocalDateTime,
  isValidDateString,
  isValidLocalDateTime,
} from '../utils/dateUtils'

// ============================================
// 1. 入力データの検証
// ============================================

export function validateBowelInput(
  input: BowelInput,
): void {
  if (
    !isValidLocalDateTime(input.occurredAt)
  ) {
    throw new Error(
      '排便日時が正しくありません',
    )
  }

  if (
    input.occurredAt > getLocalDateTime()
  ) {
    throw new Error(
      '未来の日時は登録できません',
    )
  }

  if (input.amount != null && !isValidBowelAmount(input.amount)) {
    throw new Error('お通じの量が正しくありません')
  }

  const validConditions: BowelCondition[] = [
    'excellent',
    'normal',
    'hard',
    'diarrhea',
  ]

  if (
    !validConditions.includes(input.condition)
  ) {
    throw new Error(
      'お通じの状態が正しくありません',
    )
  }
}

// ============================================
// 2. 日別排便状態の同期
// ============================================

async function synchronizeBowelDayStatus(
  date: string,
): Promise<void> {
  const count = await db.bowelRecords
    .where('date')
    .equals(date)
    .count()

  if (count > 0) {
    await db.bowelDailyStatus.put({
      date,
      status: 'occurred',
      updatedAt: getCurrentTimestamp(),
    })

    return
  }

  const currentStatus =
    await db.bowelDailyStatus.get(date)

  if (
    currentStatus?.status === 'occurred'
  ) {
    await db.bowelDailyStatus.delete(date)
  }
}

// ============================================
// 3. お通じ記録の追加
// ============================================

export async function addBowelRecord(
  input: BowelInput,
): Promise<number> {
  validateBowelInput(input)

  return await db.transaction('rw', [db.settings, db.bowelRecords, db.bowelDailyStatus], async () => {
      const now = getCurrentTimestamp()
      const date = getDateFromDateTime(input.occurredAt, (await getSettings()).dayBoundaryHour)
      const record: BowelRecord = { ...input, date, memo: input.memo.trim(), createdAt: now, updatedAt: now }
      const id =
        await db.bowelRecords.add(record)

      await synchronizeBowelDayStatus(date)

      return id
    },
  )
}

// ============================================
// 4. IDを指定して取得
// ============================================

export async function getBowelRecordById(
  id: number,
): Promise<BowelRecord | undefined> {
  return await db.bowelRecords.get(id)
}

// ============================================
// 5. 全記録を取得
// ============================================

export async function getAllBowelRecords():
  Promise<BowelRecord[]> {
  return await db.bowelRecords
    .orderBy('occurredAt')
    .reverse()
    .toArray()
}

// ============================================
// 6. 最新の記録を取得
// ============================================

export async function getLatestBowelRecord():
  Promise<BowelRecord | undefined> {
  return await db.bowelRecords
    .orderBy('occurredAt')
    .last()
}

// ============================================
// 7. 指定日の記録を取得
// ============================================

export async function getBowelRecordsByDate(
  date: string,
): Promise<BowelRecord[]> {
  if (!isValidDateString(date)) {
    throw new Error(
      '日付の形式が正しくありません',
    )
  }

  return await db.bowelRecords
    .where('date')
    .equals(date)
    .sortBy('occurredAt')
}

// ============================================
// 8. 今日の記録を取得
// ============================================

export async function getTodayBowelRecords():
  Promise<BowelRecord[]> {
  return await getBowelRecordsByDate(
    await getCurrentRecordDate(),
  )
}

// ============================================
// 9. 日付範囲を指定して取得
// ============================================

export async function getBowelRecordsByRange(
  startDate: string | null,
  endDate: string,
): Promise<BowelRecord[]> {
  if (
    !isValidDateString(endDate) ||
    (
      startDate !== null &&
      !isValidDateString(startDate)
    )
  ) {
    throw new Error(
      '日付の形式が正しくありません',
    )
  }

  if (
    startDate !== null &&
    startDate > endDate
  ) {
    return []
  }

  if (startDate === null) {
    return await db.bowelRecords
      .where('date')
      .belowOrEqual(endDate)
      .sortBy('occurredAt')
  }

  return await db.bowelRecords
    .where('date')
    .between(
      startDate,
      endDate,
      true,
      true,
    )
    .sortBy('occurredAt')
}

// ============================================
// 10. 表示期間を指定して取得
// ============================================

export async function getBowelRecordsByPeriod(
  period: Period,
): Promise<BowelRecord[]> {
  const range = getPeriodRange(period, new Date(`${await getCurrentRecordDate()}T12:00:00`))

  return await getBowelRecordsByRange(
    range.startDate,
    range.endDate,
  )
}

// ============================================
// 11. お通じ記録の更新
// ============================================

export async function updateBowelRecord(
  id: number,
  input: BowelInput,
): Promise<void> {
  validateBowelInput(input)

  await db.transaction(
    'rw',

    db.settings,
    db.bowelRecords,
    db.bowelDailyStatus,

    async () => {
      const newDate = getDateFromDateTime(input.occurredAt, (await getSettings()).dayBoundaryHour)
      const oldRecord =
        await db.bowelRecords.get(id)

      if (!oldRecord) {
        throw new Error(
          '指定されたお通じ記録が見つかりません',
        )
      }

      await db.bowelRecords.update(
        id,
        {
          ...input,

          date: newDate,

          memo: input.memo.trim(),

          updatedAt: getCurrentTimestamp(),
        },
      )

      await synchronizeBowelDayStatus(
        oldRecord.date,
      )

      if (newDate !== oldRecord.date) {
        await synchronizeBowelDayStatus(
          newDate,
        )
      }
    },
  )
}

// ============================================
// 12. お通じ記録の削除
// ============================================

export async function deleteBowelRecord(
  id: number,
): Promise<void> {
  await db.transaction(
    'rw',

    db.settings,
    db.bowelRecords,
    db.bowelDailyStatus,

    async () => {
      const record =
        await db.bowelRecords.get(id)

      if (!record) {
        return
      }

      await db.bowelRecords.delete(id)

      await synchronizeBowelDayStatus(
        record.date,
      )
    },
  )
}

// ============================================
// 13. 排便なしの登録
// ============================================

export async function markNoBowel(
  date: string,
): Promise<void> {
  if (!isValidDateString(date)) {
    throw new Error(
      '日付の形式が正しくありません',
    )
  }

  await db.transaction(
    'rw',

    db.settings,
    db.bowelRecords,
    db.bowelDailyStatus,

    async () => {
      if (date > await getCurrentRecordDate()) throw new Error('未来の日付は登録できません')
      const count = await db.bowelRecords
        .where('date')
        .equals(date)
        .count()

      if (count > 0) {
        throw new Error(
          'この日には既に排便記録があります',
        )
      }

      await db.bowelDailyStatus.put({
        date,
        status: 'none',
        updatedAt: getCurrentTimestamp(),
      })
    },
  )
}

// ============================================
// 14. 排便なしの登録を解除
// ============================================

export async function clearNoBowel(
  date: string,
): Promise<void> {
  await db.transaction(
    'rw',

    db.bowelDailyStatus,

    async () => {
      const status =
        await db.bowelDailyStatus.get(date)

      if (status?.status === 'none') {
        await db.bowelDailyStatus.delete(
          date,
        )
      }
    },
  )
}

// ============================================
// 15. 指定日の日別状態を取得
// ============================================

export async function getBowelDayStatus(
  date: string,
): Promise<BowelDailyStatus | undefined> {
  return await db.bowelDailyStatus.get(date)
}

// ============================================
// 16. 指定範囲の日別状態を取得
// ============================================

export async function getBowelDayStatusesByRange(
  startDate: string | null,
  endDate: string,
): Promise<BowelDailyStatus[]> {
  if (
    !isValidDateString(endDate) ||
    (
      startDate !== null &&
      !isValidDateString(startDate)
    )
  ) {
    throw new Error(
      '日付の形式が正しくありません',
    )
  }

  if (
    startDate !== null &&
    startDate > endDate
  ) {
    return []
  }

  if (startDate === null) {
    return await db.bowelDailyStatus
      .where('date')
      .belowOrEqual(endDate)
      .toArray()
  }

  return await db.bowelDailyStatus
    .where('date')
    .between(
      startDate,
      endDate,
      true,
      true,
    )
    .toArray()
}

// ============================================
// 17. 表示期間の日別状態を取得
// ============================================

export async function getBowelDayStatusesByPeriod(
  period: Period,
): Promise<BowelDailyStatus[]> {
  const range = getPeriodRange(period, new Date(`${await getCurrentRecordDate()}T12:00:00`))

  return await getBowelDayStatusesByRange(
    range.startDate,
    range.endDate,
  )
}

// ============================================
// 18. お通じ記録の総件数
// ============================================

export async function countBowelRecords():
  Promise<number> {
  return await db.bowelRecords.count()
}