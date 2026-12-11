import { db } from './db'
import { getSettings, getCurrentRecordDate } from './settingsRepository'

import type {
  BloodPressureInput,
  BloodPressureRecord,
  Period,
  MeasurementTiming,
} from '../types/health'

import {
  getDateFromDateTime,
  getCurrentTimestamp,
  getPeriodRange,
  isValidDateString,
  isValidLocalDateTime,
  getLocalDateTime,
} from '../utils/dateUtils'

// ============================================
// 1. 入力データの検証
// ============================================

export function validateBloodPressureInput(
  input: BloodPressureInput,
): void {
  if (
    !isValidLocalDateTime(input.measuredAt)
  ) {
    throw new Error(
      '測定日時が正しくありません',
    )
  }

  if (
    input.measuredAt > getLocalDateTime()
  ) {
    throw new Error(
      '未来の日時は登録できません',
    )
  }

  if (
    !Number.isInteger(input.systolic) ||
    input.systolic < 1 ||
    input.systolic > 400
  ) {
    throw new Error(
      '最高血圧は1～400の整数で入力してください',
    )
  }

  if (
    !Number.isInteger(input.diastolic) ||
    input.diastolic < 1 ||
    input.diastolic > 400
  ) {
    throw new Error(
      '最低血圧は1～400の整数で入力してください',
    )
  }

  if (input.systolic <= input.diastolic) {
    throw new Error(
      '最高血圧は最低血圧より大きくしてください',
    )
  }

  if (
    input.pulse !== null &&
    (
      !Number.isInteger(input.pulse) ||
      input.pulse < 1 ||
      input.pulse > 400
    )
  ) {
    throw new Error(
      '脈拍は1～400の整数で入力してください',
    )
  }

  if (
    ![
      'morning',
      'afternoon',
      'evening',
      'night',
      'other',
    ].includes(input.timing)
  ) {
    throw new Error(
      '測定時間帯が正しくありません',
    )
  }

  if (
    ![
      'left',
      'right',
      'unknown',
    ].includes(input.arm)
  ) {
    throw new Error(
      '測定した腕の指定が正しくありません',
    )
  }
}

// ============================================
// 2. 血圧記録の追加
// ============================================

export async function addBloodPressure(
  input: BloodPressureInput,
): Promise<number> {
  validateBloodPressureInput(input)

  return db.transaction('rw', db.settings, db.bloodPressureRecords, async () => {
  const hour = (await getSettings()).dayBoundaryHour
  const now = getCurrentTimestamp()

  const record: BloodPressureRecord = {
    ...input,

    date: getDateFromDateTime(
      input.measuredAt, hour,
    ),

    memo: input.memo.trim(),

    createdAt: now,
    updatedAt: now,
  }

  return await db.bloodPressureRecords.add(
    record,
  )
  })
}

// ============================================
// 3. IDを指定して取得
// ============================================

export async function getBloodPressureById(
  id: number,
): Promise<BloodPressureRecord | undefined> {
  return await db.bloodPressureRecords.get(id)
}

// ============================================
// 4. 全記録を取得
// ============================================

export async function getAllBloodPressure():
  Promise<BloodPressureRecord[]> {
  return await db.bloodPressureRecords
    .orderBy('measuredAt')
    .reverse()
    .toArray()
}

// ============================================
// 5. 最新の血圧記録を取得
// ============================================

export async function getLatestBloodPressure():
  Promise<BloodPressureRecord | undefined> {
  return await db.bloodPressureRecords
    .orderBy('measuredAt')
    .last()
}

// ============================================
// 6. 指定日の血圧記録を取得
// ============================================

export async function getBloodPressureByDate(
  date: string,
): Promise<BloodPressureRecord[]> {
  if (!isValidDateString(date)) {
    throw new Error(
      '日付の形式が正しくありません',
    )
  }

  return await db.bloodPressureRecords
    .where('date')
    .equals(date)
    .sortBy('measuredAt')
}

// ============================================
// 7. 今日の血圧記録を取得
// ============================================

export async function getTodayBloodPressure():
  Promise<BloodPressureRecord[]> {
  return await getBloodPressureByDate(
    await getCurrentRecordDate(),
  )
}

// ============================================
// 8. 日付範囲を指定して取得
// ============================================

export async function getBloodPressureByRange(
  startDate: string | null,
  endDate: string,
): Promise<BloodPressureRecord[]> {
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
    return await db.bloodPressureRecords
      .where('date')
      .belowOrEqual(endDate)
      .sortBy('measuredAt')
  }

  return await db.bloodPressureRecords
    .where('date')
    .between(
      startDate,
      endDate,
      true,
      true,
    )
    .sortBy('measuredAt')
}

// ============================================
// 9. 表示期間を指定して取得
// ============================================

export async function getBloodPressureByPeriod(
  period: Period,
  timing?: MeasurementTiming,
): Promise<BloodPressureRecord[]> {
  const range = getPeriodRange(period, new Date(`${await getCurrentRecordDate()}T12:00:00`))

  const records =
    await getBloodPressureByRange(
      range.startDate,
      range.endDate,
    )

  if (timing !== undefined) {
    return records.filter(
      (record) => record.timing === timing,
    )
  }

  return records
}

// ============================================
// 10. 血圧記録の更新
// ============================================

export async function updateBloodPressure(
  id: number,
  input: BloodPressureInput,
): Promise<void> {
  validateBloodPressureInput(input)

  await db.transaction('rw', db.settings, db.bloodPressureRecords, async () => {
  const hour = (await getSettings()).dayBoundaryHour
  const updatedCount =
    await db.bloodPressureRecords.update(
      id,
      {
        ...input,

        date: getDateFromDateTime(
          input.measuredAt, hour,
        ),

        memo: input.memo.trim(),

        updatedAt: getCurrentTimestamp(),
      },
    )

  if (updatedCount === 0) {
    throw new Error(
      '指定された血圧記録が見つかりません',
    )
  }
  })
}

// ============================================
// 11. 血圧記録の削除
// ============================================

export async function deleteBloodPressure(
  id: number,
): Promise<void> {
  await db.bloodPressureRecords.delete(id)
}

// ============================================
// 12. 血圧記録の総件数
// ============================================

export async function countBloodPressure():
  Promise<number> {
  return await db.bloodPressureRecords.count()
}