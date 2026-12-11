import {
  format,
  subDays,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  differenceInCalendarDays,
  parseISO,
  isValid,
} from 'date-fns'

import type {
  Period,
  MeasurementTiming,
} from '../types/health'

// ============================================
// 1. 今日の日付
// ============================================

export const DEFAULT_DAY_BOUNDARY_HOUR = 3

export function validateDayBoundaryHour(hour: number): void {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new Error('日付変更時刻は0〜23時の整数で指定してください')
  }
}

export function getToday(hour = DEFAULT_DAY_BOUNDARY_HOUR, now = new Date()): string {
  return getDateFromDateTime(getLocalDateTime(now), hour)
}

export function getRecordDayEndTimestamp(date: string, hour: number): number {
  validateDayBoundaryHour(hour)
  const end = parseISO(date)
  end.setDate(end.getDate() + 1)
  end.setHours(hour, 0, 0, 0)
  return end.getTime() - 1
}

// ============================================
// 2. 現在のローカル日時
// ============================================

export function getLocalDateTime(
  date: Date = new Date(),
): string {
  return format(date, "yyyy-MM-dd'T'HH:mm")
}

// ============================================
// 3. 現在のISO日時
// ============================================

export function getCurrentTimestamp(): string {
  return new Date().toISOString()
}

// ============================================
// 4. 日付の検証
// ============================================

export function isValidDateString(
  value: string,
): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = parseISO(value)

  return (
    isValid(date) &&
    format(date, 'yyyy-MM-dd') === value
  )
}

// ============================================
// 5. ローカル日時の検証
// ============================================

export function isValidLocalDateTime(
  value: string,
): boolean {
  if (
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)
  ) {
    return false
  }

  const date = parseISO(value)

  return (
    isValid(date) &&
    getLocalDateTime(date) === value
  )
}

// ============================================
// 6. 日時から日付を抽出
// ============================================

export function getDateFromDateTime(
  dateTime: string,
  hour = DEFAULT_DAY_BOUNDARY_HOUR,
): string {
  if (!isValidLocalDateTime(dateTime)) {
    throw new Error('日時の形式が正しくありません')
  }

  validateDayBoundaryHour(hour)
  const date = parseISO(dateTime)
  return format(date.getHours() < hour ? subDays(date, 1) : date, 'yyyy-MM-dd')
}

// ============================================
// 7. 表示期間の開始日・終了日
// ============================================

export interface DateRange {
  startDate: string | null
  endDate: string
}

export function getPeriodRange(
  period: Period,
  referenceDate: Date = parseISO(getToday()),
): DateRange {
  const endDate = format(
    referenceDate,
    'yyyy-MM-dd',
  )

  if (period === 'all') {
    return {
      startDate: null,
      endDate,
    }
  }

  const days = Number(period)

  const startDate = format(
    subDays(referenceDate, days - 1),
    'yyyy-MM-dd',
  )

  return {
    startDate,
    endDate,
  }
}

// ============================================
// 8. 月の開始日・終了日
// ============================================

export function getMonthRange(
  year: number,
  month: number,
): {
  startDate: string
  endDate: string
} {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new Error('年月の指定が正しくありません')
  }

  const date = new Date(year, month - 1, 1)

  return {
    startDate: format(
      startOfMonth(date),
      'yyyy-MM-dd',
    ),

    endDate: format(
      endOfMonth(date),
      'yyyy-MM-dd',
    ),
  }
}

// ============================================
// 9. 指定範囲の日付一覧
// ============================================

export function getDateList(
  startDate: string,
  endDate: string,
): string[] {
  if (
    !isValidDateString(startDate) ||
    !isValidDateString(endDate)
  ) {
    throw new Error('日付の形式が正しくありません')
  }

  if (startDate > endDate) {
    return []
  }

  return eachDayOfInterval({
    start: parseISO(startDate),
    end: parseISO(endDate),
  }).map((date) =>
    format(date, 'yyyy-MM-dd'),
  )
}

// ============================================
// 10. 指定範囲の日数
// ============================================

export function getNumberOfDays(
  startDate: string,
  endDate: string,
): number {
  if (
    !isValidDateString(startDate) ||
    !isValidDateString(endDate)
  ) {
    throw new Error('日付の形式が正しくありません')
  }

  if (startDate > endDate) {
    return 0
  }

  return (
    differenceInCalendarDays(
      parseISO(endDate),
      parseISO(startDate),
    ) + 1
  )
}

// ============================================
// 11. 時間帯の自動判定
// ============================================

export function getMeasurementTiming(
  dateTime: string,
): MeasurementTiming {
  if (!isValidLocalDateTime(dateTime)) {
    return 'other'
  }

  const hour = Number(dateTime.slice(11, 13))

  if (hour >= 5 && hour < 11) {
    return 'morning'
  }

  if (hour >= 11 && hour < 16) {
    return 'afternoon'
  }

  if (hour >= 16 && hour < 20) {
    return 'evening'
  }

  return 'night'
}