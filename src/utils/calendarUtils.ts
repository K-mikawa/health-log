import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  getDay,
} from 'date-fns'

import type {
  BloodPressureRecord,
  BowelRecord,
  BowelDailyStatus,
  BowelCondition,
} from '../types/health'

import {
  summarizeBloodPressure,
} from './bloodPressureStatistics'

import type {
  BloodPressureSummary,
} from './bloodPressureStatistics'

// ============================================
// 1. 型定義
// ============================================

export type CalendarFilter =
  | 'all'
  | 'bp'
  | 'bowel'

export type CalendarBowelStatus =
  | 'occurred'
  | 'none'
  | 'unrecorded'

export interface CalendarDayData {
  date: string

  bloodPressureRecords: BloodPressureRecord[]
  bloodPressureSummary: BloodPressureSummary

  bowelRecords: BowelRecord[]
  bowelConditions: BowelCondition[]

  bowelStatus: CalendarBowelStatus
}

export interface CalendarCell {
  date: string
  day: number
  weekday: number

  isCurrentMonth: boolean
  isToday: boolean
  isFuture: boolean
}

export interface CalendarMonthStatistics {
  bloodPressureCount: number
  bloodPressureDays: number

  bowelCount: number
  bowelDays: number

  noBowelDays: number
  unrecordedBowelDays: number

  elapsedDays: number
}

// ============================================
// 2. 曜日の名称
// ============================================

export function getWeekdayLabels(
  weekStartsOn: 0 | 1,
): string[] {
  const labels = [
    '日',
    '月',
    '火',
    '水',
    '木',
    '金',
    '土',
  ]

  if (weekStartsOn === 1) {
    return [
      ...labels.slice(1),
      labels[0],
    ]
  }

  return labels
}

// ============================================
// 3. 空の日別データ
// ============================================

export function createEmptyDayData(
  date: string,
): CalendarDayData {
  return {
    date,

    bloodPressureRecords: [],

    bloodPressureSummary:
      summarizeBloodPressure([]),

    bowelRecords: [],
    bowelConditions: [],

    bowelStatus: 'unrecorded',
  }
}

// ============================================
// 4. 日付ごとのデータに分類
// ============================================

export function buildCalendarDayMap(
  bloodPressureRecords: BloodPressureRecord[],
  bowelRecords: BowelRecord[],
  bowelStatuses: BowelDailyStatus[],
): Map<string, CalendarDayData> {
  const dayMap =
    new Map<string, CalendarDayData>()

  function getOrCreateDay(
    date: string,
  ): CalendarDayData {
    const existing =
      dayMap.get(date)

    if (existing) {
      return existing
    }

    const created =
      createEmptyDayData(date)

    dayMap.set(date, created)

    return created
  }

  // ==========================================
  // 5. 血圧記録を日付別に分類
  // ==========================================

  for (const record of bloodPressureRecords) {
    const day =
      getOrCreateDay(record.date)

    day.bloodPressureRecords.push(
      record,
    )
  }

  // ==========================================
  // 6. お通じ記録を日付別に分類
  // ==========================================

  for (const record of bowelRecords) {
    const day =
      getOrCreateDay(record.date)

    day.bowelRecords.push(record)
  }

  // ==========================================
  // 7. 排便なしの記録を反映
  // ==========================================

  for (const status of bowelStatuses) {
    const day =
      getOrCreateDay(status.date)

    if (status.status === 'none') {
      day.bowelStatus = 'none'
    }
  }

  // ==========================================
  // 8. 各日の統計・並べ替え
  // ==========================================

  for (const day of dayMap.values()) {
    day.bloodPressureRecords.sort(
      (a, b) =>
        a.measuredAt.localeCompare(
          b.measuredAt,
        ) ||
        (a.id ?? 0) - (b.id ?? 0),
    )

    day.bowelRecords.sort(
      (a, b) =>
        a.occurredAt.localeCompare(
          b.occurredAt,
        ) ||
        (a.id ?? 0) - (b.id ?? 0),
    )

    day.bloodPressureSummary =
      summarizeBloodPressure(
        day.bloodPressureRecords,
      )

    // 同じ状態のスタンプは重複させない

    day.bowelConditions = [
      ...new Set(
        day.bowelRecords.map(
          (record) => record.condition,
        ),
      ),
    ]

    // 実際の排便記録を優先する

    if (day.bowelRecords.length > 0) {
      day.bowelStatus = 'occurred'
    }
  }

  return dayMap
}

// ============================================
// 9. カレンダーのセルを生成
// ============================================

export function buildCalendarCells(
  year: number,
  month: number,
  today: string,
  weekStartsOn: 0 | 1,
): CalendarCell[] {
  // monthは1～12

  const monthDate =
    new Date(year, month - 1, 1)

  const firstDay =
    startOfMonth(monthDate)

  const lastDay =
    endOfMonth(monthDate)

  const calendarStart =
    startOfWeek(
      firstDay,
      { weekStartsOn },
    )

  const calendarEnd =
    endOfWeek(
      lastDay,
      { weekStartsOn },
    )

  const dates =
    eachDayOfInterval({
      start: calendarStart,
      end: calendarEnd,
    })

  return dates.map((date) => {
    const dateString =
      format(date, 'yyyy-MM-dd')

    return {
      date: dateString,

      day: date.getDate(),

      weekday: getDay(date),

      isCurrentMonth:
        isSameMonth(
          date,
          monthDate,
        ),

      isToday:
        dateString === today,

      isFuture:
        dateString > today,
    }
  })
}

// ============================================
// 10. 月間統計
// ============================================

export function summarizeCalendarMonth(
  cells: CalendarCell[],
  dayMap: Map<string, CalendarDayData>,
): CalendarMonthStatistics {
  const summary: CalendarMonthStatistics = {
    bloodPressureCount: 0,
    bloodPressureDays: 0,

    bowelCount: 0,
    bowelDays: 0,

    noBowelDays: 0,
    unrecordedBowelDays: 0,

    elapsedDays: 0,
  }

  for (const cell of cells) {
    // 前月・翌月および未来の日付は除外

    if (
      !cell.isCurrentMonth ||
      cell.isFuture
    ) {
      continue
    }

    summary.elapsedDays++

    const day =
      dayMap.get(cell.date)

    if (!day) {
      summary.unrecordedBowelDays++
      continue
    }

    const bloodPressureCount =
      day.bloodPressureRecords.length

    summary.bloodPressureCount +=
      bloodPressureCount

    if (bloodPressureCount > 0) {
      summary.bloodPressureDays++
    }

    const bowelCount =
      day.bowelRecords.length

    summary.bowelCount +=
      bowelCount

    if (bowelCount > 0) {
      summary.bowelDays++
    } else if (
      day.bowelStatus === 'none'
    ) {
      summary.noBowelDays++
    } else {
      summary.unrecordedBowelDays++
    }
  }

  return summary
}