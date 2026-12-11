import { getRecordDayEndTimestamp } from './dateUtils'
import {
  format,
  parseISO,
  startOfWeek,
  endOfWeek,
  differenceInCalendarDays,
  subDays,
} from 'date-fns'

import type {
  BloodPressureRecord,
  Period,
} from '../types/health'

// ============================================
// 1. 型定義
// ============================================

export type ChartAggregation =
  | 'auto'
  | 'raw'
  | 'daily'
  | 'weekly'

export type ResolvedAggregation =
  Exclude<ChartAggregation, 'auto'>

export type ChartTiming =
  | 'all'
  | 'morning'
  | 'night'

export interface BloodPressureSummary {
  systolicMean: number | null
  diastolicMean: number | null
  pulseMean: number | null

  measurementCount: number
  measurementDays: number
  pulseCount: number
}

export interface BloodPressureChartPoint {
  timestamp: number

  date: string
  endDate: string
  label: string

  systolic: number
  diastolic: number
  pulse: number | null

  systolicMA: number | null
  diastolicMA: number | null
  pulseMA: number | null

  count: number
  pulseCount: number
}

// ============================================
// 2. 平均値
// ============================================

export function calculateMean(
  values: number[],
): number | null {
  if (values.length === 0) {
    return null
  }

  return (
    values.reduce(
      (sum, value) => sum + value,
      0,
    ) / values.length
  )
}

// ============================================
// 3. 血圧の基本統計
// ============================================

export function summarizeBloodPressure(
  records: BloodPressureRecord[],
): BloodPressureSummary {
  const systolicValues =
    records.map(
      (record) => record.systolic,
    )

  const diastolicValues =
    records.map(
      (record) => record.diastolic,
    )

  const pulseValues =
    records.flatMap(
      (record) =>
        record.pulse === null
          ? []
          : [record.pulse],
    )

  const measurementDates =
    new Set(
      records.map(
        (record) => record.date,
      ),
    )

  return {
    systolicMean:
      calculateMean(systolicValues),

    diastolicMean:
      calculateMean(diastolicValues),

    pulseMean:
      calculateMean(pulseValues),

    measurementCount:
      records.length,

    measurementDays:
      measurementDates.size,

    pulseCount:
      pulseValues.length,
  }
}

// ============================================
// 4. 測定時間帯による絞り込み
// ============================================

export function filterBloodPressureByTiming(
  records: BloodPressureRecord[],
  timing: ChartTiming,
): BloodPressureRecord[] {
  if (timing === 'all') {
    return records
  }

  return records.filter(
    (record) => record.timing === timing,
  )
}

// ============================================
// 5. 日時順の並べ替え
// ============================================

function sortRecords(
  records: BloodPressureRecord[],
): BloodPressureRecord[] {
  return [...records].sort(
    (a, b) =>
      a.measuredAt.localeCompare(
        b.measuredAt,
      ) ||
      (a.id ?? 0) - (b.id ?? 0),
  )
}

// ============================================
// 6. 自動集計単位の決定
// ============================================

export function resolveAggregation(
  aggregation: ChartAggregation,
  period: Period,
  records: BloodPressureRecord[],
): ResolvedAggregation {
  if (aggregation !== 'auto') {
    return aggregation
  }

  if (period !== 'all') {
    const days = Number(period)

    if (days <= 14) {
      return 'raw'
    }

    if (days <= 90) {
      return 'daily'
    }

    return 'weekly'
  }

  if (records.length === 0) {
    return 'raw'
  }

  const sorted = sortRecords(records)

  const firstDate =
    parseISO(sorted[0].date)

  const lastDate =
    parseISO(
      sorted[sorted.length - 1].date,
    )

  const days =
    differenceInCalendarDays(
      lastDate,
      firstDate,
    ) + 1

  if (days <= 14) {
    return 'raw'
  }

  if (days <= 90) {
    return 'daily'
  }

  return 'weekly'
}

// ============================================
// 7. 測定ごとのグラフデータ
// ============================================

function createRawChartData(
  records: BloodPressureRecord[],
): BloodPressureChartPoint[] {
  return records.map((record) => {
    const dateTime =
      parseISO(record.measuredAt)

    return {
      timestamp: dateTime.getTime(),

      date: record.date,
      endDate: record.date,

      label:
        format(dateTime, 'M/d HH:mm'),

      systolic: record.systolic,
      diastolic: record.diastolic,
      pulse: record.pulse,

      systolicMA: null,
      diastolicMA: null,
      pulseMA: null,

      count: 1,

      pulseCount:
        record.pulse === null ? 0 : 1,
    }
  })
}

// ============================================
// 8. 日平均・週平均のグループ化
// ============================================

function groupRecords(
  records: BloodPressureRecord[],
  aggregation: 'daily' | 'weekly',
  weekStartsOn: 0 | 1,
): Map<string, BloodPressureRecord[]> {
  const groups =
    new Map<
      string,
      BloodPressureRecord[]
    >()

  for (const record of records) {
    const key =
      aggregation === 'daily'
        ? record.date
        : format(
            startOfWeek(
              parseISO(record.date),
              { weekStartsOn },
            ),
            'yyyy-MM-dd',
          )

    const group =
      groups.get(key) ?? []

    group.push(record)

    groups.set(key, group)
  }

  return groups
}

// ============================================
// 9. 日平均・週平均のグラフデータ
// ============================================

function createGroupedChartData(
  records: BloodPressureRecord[],
  aggregation: 'daily' | 'weekly',
  weekStartsOn: 0 | 1,
): BloodPressureChartPoint[] {
  const groups = groupRecords(
    records,
    aggregation,
    weekStartsOn,
  )

  return Array.from(
    groups.entries(),
  )
    .sort(([a], [b]) =>
      a.localeCompare(b),
    )
    .map(([date, group]) => {
      const summary =
        summarizeBloodPressure(group)

      const groupDate =
        parseISO(date)

      const endDate =
        aggregation === 'daily'
          ? date
          : format(
              endOfWeek(
                groupDate,
                { weekStartsOn },
              ),
              'yyyy-MM-dd',
            )

      const label =
        aggregation === 'daily'
          ? format(groupDate, 'M/d')
          : `${format(groupDate, 'M/d')}週`

      return {
        timestamp:
          groupDate.getTime(),

        date,
        endDate,
        label,

        systolic:
          summary.systolicMean!,

        diastolic:
          summary.diastolicMean!,

        pulse:
          summary.pulseMean,

        systolicMA: null,
        diastolicMA: null,
        pulseMA: null,

        count:
          summary.measurementCount,

        pulseCount:
          summary.pulseCount,
      }
    })
}

// ============================================
// 10. 7日移動平均
// ============================================

function calculateMovingAverage(
  points: BloodPressureChartPoint[],
  historyRecords: BloodPressureRecord[],
  aggregation: ResolvedAggregation,
  periodEndDate: string,
  dayBoundaryHour = 3,
): BloodPressureChartPoint[] {
  const sorted =
    sortRecords(historyRecords)

  let left = 0
  let right = 0

  let systolicSum = 0
  let diastolicSum = 0
  let pulseSum = 0
  let pulseCount = 0

  return points.map((point) => {
    // 週平均の場合は、その週の末日を
    // 移動平均の基準日とする。
    // ただし、選択期間の終了日は超えない。

    const referenceDate =
      point.endDate > periodEndDate
        ? periodEndDate
        : point.endDate

    const startDate =
      format(
        subDays(
          parseISO(referenceDate),
          6,
        ),
        'yyyy-MM-dd',
      )

    // 測定ごとの表示では、その測定時刻
    // より後のデータを使用しない。

    const endTimestamp =
      aggregation === 'raw'
        ? point.timestamp
        : getRecordDayEndTimestamp(referenceDate, dayBoundaryHour)

    // 新たに対象となるデータを追加

    while (
      right < sorted.length &&
      parseISO(
        sorted[right].measuredAt,
      ).getTime() <= endTimestamp
    ) {
      const record = sorted[right]

      systolicSum += record.systolic
      diastolicSum += record.diastolic

      if (record.pulse !== null) {
        pulseSum += record.pulse
        pulseCount++
      }

      right++
    }

    // 7日間より古いデータを除外

    while (
      left < right &&
      sorted[left].date < startDate
    ) {
      const record = sorted[left]

      systolicSum -= record.systolic
      diastolicSum -= record.diastolic

      if (record.pulse !== null) {
        pulseSum -= record.pulse
        pulseCount--
      }

      left++
    }

    const count = right - left

    return {
      ...point,

      systolicMA:
        count > 0
          ? systolicSum / count
          : null,

      diastolicMA:
        count > 0
          ? diastolicSum / count
          : null,

      pulseMA:
        pulseCount > 0
          ? pulseSum / pulseCount
          : null,
    }
  })
}

// ============================================
// 11. グラフデータの生成
// ============================================

export function buildBloodPressureChartData(
  records: BloodPressureRecord[],
  historyRecords: BloodPressureRecord[],
  aggregation: ResolvedAggregation,
  weekStartsOn: 0 | 1,
  periodEndDate: string,
  dayBoundaryHour = 3,
): BloodPressureChartPoint[] {
  const sorted =
    sortRecords(records)

  const points =
    aggregation === 'raw'
      ? createRawChartData(sorted)
      : createGroupedChartData(
          sorted,
          aggregation,
          weekStartsOn,
        )

  return calculateMovingAverage(
    points,
    historyRecords,
    aggregation,
    periodEndDate,
    dayBoundaryHour,
  )
}

// ============================================
// 12. 数値の表示形式
// ============================================

export function formatStatistic(
  value: number | null | undefined,
  digits = 1,
): string {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(value)
  ) {
    return '--'
  }

  return value.toFixed(digits)
}
