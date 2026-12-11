import {
  format,
  parseISO,
  startOfWeek,
  differenceInMinutes,
  differenceInCalendarDays,
  eachDayOfInterval,
  getDay,
} from 'date-fns'

import type {
  BloodPressureRecord,
  BowelRecord,
  BowelDailyStatus,
  BowelCondition,
} from '../types/health'

// ============================================
// 1. 型定義
// ============================================

export type AnalysisAggregation =
  | 'day'
  | 'week'
  | 'month'
  | 'year'

export type AnalysisWeight =
  | 'measurement'
  | 'daily'

export type AnalysisTiming =
  | 'all'
  | 'morning'
  | 'night'

export type BloodPressureMetric =
  | 'systolic'
  | 'diastolic'
  | 'pulse'
  | 'pulsePressure'

export interface NumericStatistics {
  count: number
  mean: number | null
  max: number | null
  min: number | null
  median: number | null
  variance: number | null
  sd: number | null
  cv: number | null
  q1: number | null
  q3: number | null
}

export interface HistogramBin {
  label: string
  count: number
}

export interface BloodPressureSample {
  date: string
  systolic: number
  diastolic: number
  pulse: number | null
  pulsePressure: number
}

export interface BowelDay {
  date: string
  count: number
  status:
    | 'occurred'
    | 'none'
    | 'unrecorded'
}

export const CONDITION_KEYS:
  BowelCondition[] = [
    'excellent',
    'normal',
    'hard',
    'diarrhea',
  ]

export const WEEKDAY_LABELS = [
  '日',
  '月',
  '火',
  '水',
  '木',
  '金',
  '土',
]

// ============================================
// 2. 数値の表示
// ============================================

export function formatNumber(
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

// ============================================
// 3. 平均値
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
// 4. パーセンタイル
// ============================================

export function calculateQuantile(
  sortedValues: number[],
  probability: number,
): number | null {
  if (sortedValues.length === 0) {
    return null
  }

  const position =
    (sortedValues.length - 1) *
    probability

  const lower =
    Math.floor(position)

  const upper =
    Math.ceil(position)

  const fraction =
    position - lower

  return (
    sortedValues[lower] +
    (
      sortedValues[upper] -
      sortedValues[lower]
    ) * fraction
  )
}

// ============================================
// 5. 基本統計
// ============================================

export function calculateStatistics(
  input: (number | null)[],
): NumericStatistics {
  const values = input
    .filter(
      (value): value is number =>
        value !== null &&
        Number.isFinite(value),
    )
    .sort((a, b) => a - b)

  const count =
    values.length

  const mean =
    calculateMean(values)

  if (mean === null) {
    return {
      count: 0,
      mean: null,
      max: null,
      min: null,
      median: null,
      variance: null,
      sd: null,
      cv: null,
      q1: null,
      q3: null,
    }
  }

  const variance =
    values.reduce(
      (sum, value) =>
        sum + (value - mean) ** 2,
      0,
    ) / count

  const sd =
    Math.sqrt(variance)

  return {
    count,
    mean,

    max: values[count - 1],
    min: values[0],

    median:
      calculateQuantile(values, 0.5),

    variance,
    sd,

    cv:
      mean !== 0
        ? sd / Math.abs(mean) * 100
        : null,

    q1:
      calculateQuantile(values, 0.25),

    q3:
      calculateQuantile(values, 0.75),
  }
}

// ============================================
// 6. ヒストグラム
// ============================================

export function buildHistogram(
  input: (number | null)[],
  binWidth: number,
): HistogramBin[] {
  const values = input.filter(
    (value): value is number =>
      value !== null &&
      Number.isFinite(value),
  )

  if (
    values.length === 0 ||
    binWidth <= 0
  ) {
    return []
  }

  const stats =
    calculateStatistics(values)

  const minimum =
    stats.min ?? 0

  const maximum =
    stats.max ?? 0

  // 極端に多くのビンができないようにする

  const width =
    Math.max(
      binWidth,
      Math.ceil(
        (maximum - minimum) /
        (60 * binWidth),
      ) * binWidth,
    )

  const first =
    Math.floor(minimum / width) *
    width

  const last =
    Math.floor(maximum / width) *
    width

  const bins: HistogramBin[] = []

  for (
    let lower = first;
    lower <= last;
    lower += width
  ) {
    const upper =
      lower + width

    bins.push({
      label: `${lower}–${upper}`,

      count: values.filter(
        (value) =>
          value >= lower &&
          value < upper,
      ).length,
    })
  }

  return bins
}

// ============================================
// 7. 集計期間のキー
// ============================================

export function getAggregationKey(
  date: string,
  aggregation: AnalysisAggregation,
  weekStartsOn: 0 | 1 = 0,
): string {
  switch (aggregation) {
    case 'day':
      return date

    case 'week':
      return format(
        startOfWeek(
          parseISO(date),
          { weekStartsOn },
        ),
        'yyyy-MM-dd',
      )

    case 'month':
      return date.slice(0, 7)

    case 'year':
      return date.slice(0, 4)
  }
}

// ============================================
// 8. 血圧の測定値を変換
// ============================================

export function buildBloodPressureSamples(
  records: BloodPressureRecord[],
  weight: AnalysisWeight,
): BloodPressureSample[] {
  const samples =
    records.map((record) => ({
      date: record.date,

      systolic: record.systolic,

      diastolic: record.diastolic,

      pulse: record.pulse,

      pulsePressure:
        record.systolic -
        record.diastolic,
    }))

  if (weight === 'measurement') {
    return samples
  }

  const groups =
    new Map<
      string,
      BloodPressureSample[]
    >()

  for (const sample of samples) {
    const group =
      groups.get(sample.date) ?? []

    group.push(sample)

    groups.set(
      sample.date,
      group,
    )
  }

  return Array.from(
    groups.entries(),
  ).map(([date, group]) => ({
    date,

    systolic:
      calculateMean(
        group.map(
          (sample) => sample.systolic,
        ),
      ) ?? 0,

    diastolic:
      calculateMean(
        group.map(
          (sample) => sample.diastolic,
        ),
      ) ?? 0,

    pulse:
      calculateStatistics(
        group.map(
          (sample) => sample.pulse,
        ),
      ).mean,

    pulsePressure:
      calculateMean(
        group.map(
          (sample) => sample.pulsePressure,
        ),
      ) ?? 0,
  }))
}

// ============================================
// 9. 血圧の統計
// ============================================

export function summarizeAnalysisBloodPressure(
  samples: BloodPressureSample[],
) {
  return {
    systolic:
      calculateStatistics(
        samples.map(
          (sample) => sample.systolic,
        ),
      ),

    diastolic:
      calculateStatistics(
        samples.map(
          (sample) => sample.diastolic,
        ),
      ),

    pulse:
      calculateStatistics(
        samples.map(
          (sample) => sample.pulse,
        ),
      ),

    pulsePressure:
      calculateStatistics(
        samples.map(
          (sample) => sample.pulsePressure,
        ),
      ),
  }
}

// ============================================
// 10. 朝・夜の比較
// ============================================

export function compareMorningNight(
  records: BloodPressureRecord[],
  weight: AnalysisWeight,
) {
  return (
    ['morning', 'night'] as const
  ).map((timing) => {
    const filtered =
      records.filter(
        (record) =>
          record.timing === timing,
      )

    const samples =
      buildBloodPressureSamples(
        filtered,
        weight,
      )

    const summary =
      summarizeAnalysisBloodPressure(
        samples,
      )

    return {
      label:
        timing === 'morning'
          ? '朝'
          : '夜',

      count: filtered.length,

      systolic:
        summary.systolic.mean,

      diastolic:
        summary.diastolic.mean,

      pulse:
        summary.pulse.mean,
    }
  })
}

// ============================================
// 11. 基準値以上の割合
// ============================================

export function calculateThresholdRates(
  records: BloodPressureRecord[],
  systolicThreshold: number,
  diastolicThreshold: number,
) {
  const count =
    records.length

  const systolicCount =
    records.filter(
      (record) =>
        record.systolic >=
        systolicThreshold,
    ).length

  const diastolicCount =
    records.filter(
      (record) =>
        record.diastolic >=
        diastolicThreshold,
    ).length

  const eitherCount =
    records.filter(
      (record) =>
        record.systolic >=
          systolicThreshold ||
        record.diastolic >=
          diastolicThreshold,
    ).length

  function percentage(
    value: number,
  ) {
    return count > 0
      ? value / count * 100
      : null
  }

  return {
    count,
    systolicCount,
    diastolicCount,
    eitherCount,

    systolicRate:
      percentage(systolicCount),

    diastolicRate:
      percentage(diastolicCount),

    eitherRate:
      percentage(eitherCount),
  }
}

// ============================================
// 12. 血圧の長期推移
// ============================================

export function buildBloodPressureTrend(
  samples: BloodPressureSample[],
  aggregation: AnalysisAggregation,
  weekStartsOn: 0 | 1,
) {
  const groups =
    new Map<
      string,
      BloodPressureSample[]
    >()

  for (const sample of samples) {
    const key =
      getAggregationKey(
        sample.date,
        aggregation,
        weekStartsOn,
      )

    const group =
      groups.get(key) ?? []

    group.push(sample)

    groups.set(key, group)
  }

  return Array.from(
    groups.entries(),
  )
    .sort(
      ([a], [b]) =>
        a.localeCompare(b),
    )
    .map(([label, group]) => {
      const stats =
        summarizeAnalysisBloodPressure(
          group,
        )

      return {
        label,

        count: group.length,

        systolic:
          stats.systolic.mean,

        diastolic:
          stats.diastolic.mean,

        pulse:
          stats.pulse.mean,

        systolicSD:
          stats.systolic.sd,

        diastolicSD:
          stats.diastolic.sd,

        pulseSD:
          stats.pulse.sd,
      }
    })
}

// ============================================
// 13. お通じの日別データ
// ============================================

export function buildBowelDays(
  records: BowelRecord[],
  statuses: BowelDailyStatus[],
  startDate: string | null,
  endDate: string,
): BowelDay[] {
  const counts =
    new Map<string, number>()

  const statusMap =
    new Map(
      statuses.map(
        (status) => [
          status.date,
          status.status,
        ],
      ),
    )

  for (const record of records) {
    counts.set(
      record.date,
      (counts.get(record.date) ?? 0) + 1,
    )
  }

  const recordedDates = [
    ...records.map(
      (record) => record.date,
    ),

    ...statuses.map(
      (status) => status.date,
    ),
  ].sort()

  const firstDate =
    startDate ??
    recordedDates[0]

  if (
    !firstDate ||
    firstDate > endDate
  ) {
    return []
  }

  return eachDayOfInterval({
    start: parseISO(firstDate),
    end: parseISO(endDate),
  }).map((day) => {
    const date =
      format(day, 'yyyy-MM-dd')

    const count =
      counts.get(date) ?? 0

    return {
      date,
      count,

      status:
        count > 0
          ? 'occurred'
          : statusMap.get(date) === 'none'
            ? 'none'
            : 'unrecorded',
    }
  })
}

// ============================================
// 14. お通じの状態別集計
// ============================================

export function summarizeBowelConditions(
  records: BowelRecord[],
) {
  const total =
    records.length

  return CONDITION_KEYS.map(
    (condition) => {
      const count =
        records.filter(
          (record) =>
            record.condition === condition,
        ).length

      return {
        condition,
        count,

        percentage:
          total > 0
            ? count / total * 100
            : null,
      }
    },
  )
}

// ============================================
// 15. 連続排便日数
// ============================================

export function calculateBowelStreaks(
  days: BowelDay[],
) {
  let occurred = 0
  let none = 0

  let longestOccurred = 0
  let longestNone = 0

  for (const day of days) {
    if (day.status === 'occurred') {
      occurred++
      none = 0
    } else if (
      day.status === 'none'
    ) {
      none++
      occurred = 0
    } else {
      occurred = 0
      none = 0
    }

    longestOccurred =
      Math.max(
        longestOccurred,
        occurred,
      )

    longestNone =
      Math.max(
        longestNone,
        none,
      )
  }

  return {
    longestOccurred,
    longestNone,
  }
}

// ============================================
// 16. 排便間隔
// ============================================

export function calculateBowelIntervals(
  records: BowelRecord[],
  days: BowelDay[],
) {
  const sorted =
    [...records].sort(
      (a, b) =>
        a.occurredAt.localeCompare(
          b.occurredAt,
        ),
    )

  const dayMap =
    new Map(
      days.map(
        (day) => [day.date, day.status],
      ),
    )

  const intervals: number[] = []

  let excludedCount = 0

  for (
    let i = 1;
    i < sorted.length;
    i++
  ) {
    const previous =
      sorted[i - 1]

    const current =
      sorted[i]

    const dates =
      eachDayOfInterval({
        start: parseISO(previous.date),
        end: parseISO(current.date),
      })

    const hasUnknownDay =
      dates.some((date) => {
        const key =
          format(date, 'yyyy-MM-dd')

        const status =
          dayMap.get(key)

        return (
          status === undefined ||
          status === 'unrecorded'
        )
      })

    if (hasUnknownDay) {
      excludedCount++
      continue
    }

    const hours =
      differenceInMinutes(
        parseISO(current.occurredAt),
        parseISO(previous.occurredAt),
      ) / 60

    if (hours >= 0) {
      intervals.push(hours)
    }
  }

  return {
    intervals,
    excludedCount,

    statistics:
      calculateStatistics(intervals),
  }
}

// ============================================
// 17. お通じの基本統計
// ============================================

export function summarizeBowelAnalysis(
  records: BowelRecord[],
  days: BowelDay[],
) {
  const knownDays =
    days.filter(
      (day) =>
        day.status !== 'unrecorded',
    )

  const occurredDays =
    days.filter(
      (day) =>
        day.status === 'occurred',
    ).length

  const noBowelDays =
    days.filter(
      (day) =>
        day.status === 'none',
    ).length

  const unrecordedDays =
    days.length -
    knownDays.length

  const daily =
    calculateStatistics(
      knownDays.map(
        (day) => day.count,
      ),
    )

  return {
    total: records.length,

    totalDays: days.length,

    recordedDays:
      knownDays.length,

    occurredDays,
    noBowelDays,
    unrecordedDays,

    daily,

    weeklyEquivalent:
      daily.mean !== null
        ? daily.mean * 7
        : null,

    bowelDayRate:
      knownDays.length > 0
        ? occurredDays /
          knownDays.length * 100
        : null,

    recordingRate:
      days.length > 0
        ? knownDays.length /
          days.length * 100
        : null,

    conditions:
      summarizeBowelConditions(
        records,
      ),

    streaks:
      calculateBowelStreaks(days),

    intervals:
      calculateBowelIntervals(
        records,
        days,
      ),
  }
}

// ============================================
// 18. 時間帯別の排便頻度
// ============================================

export function buildBowelTimeDistribution(
  records: BowelRecord[],
) {
  return Array.from(
    { length: 8 },
    (_, index) => {
      const start =
        index * 3

      const end =
        start + 3

      return {
        label:
          `${start}–${end}時`,

        count:
          records.filter(
            (record) => {
              const hour =
                Number(
                  record.occurredAt
                    .slice(11, 13),
                )

              return (
                hour >= start &&
                hour < end
              )
            },
          ).length,
      }
    },
  )
}

// ============================================
// 19. 曜日別平均排便回数
// ============================================

export function buildBowelWeekdayDistribution(
  days: BowelDay[],
  weekStartsOn: 0 | 1,
) {
  const order =
    weekStartsOn === 1
      ? [1, 2, 3, 4, 5, 6, 0]
      : [0, 1, 2, 3, 4, 5, 6]

  return order.map((weekday) => {
    const selected =
      days.filter(
        (day) =>
          day.status !== 'unrecorded' &&
          getDay(
            parseISO(day.date),
          ) === weekday,
      )

    return {
      label:
        WEEKDAY_LABELS[weekday],

      count: selected.length,

      average:
        calculateMean(
          selected.map(
            (day) => day.count,
          ),
        ),
    }
  })
}

// ============================================
// 20. 1日の排便回数の分布
// ============================================

export function buildDailyBowelDistribution(
  days: BowelDay[],
) {
  const known =
    days.filter(
      (day) =>
        day.status !== 'unrecorded',
    )

  const counts =
    new Map<number, number>()

  for (const day of known) {
    counts.set(
      day.count,
      (counts.get(day.count) ?? 0) + 1,
    )
  }

  return Array.from(
    counts.entries(),
  )
    .sort(
      ([a], [b]) => a - b,
    )
    .map(([count, frequency]) => ({
      label: `${count}回`,
      count: frequency,
    }))
}

// ============================================
// 21. お通じの長期推移
// ============================================

export function buildBowelTrend(
  records: BowelRecord[],
  days: BowelDay[],
  aggregation: AnalysisAggregation,
  weekStartsOn: 0 | 1,
) {
  interface TrendGroup {
    label: string

    excellent: number
    normal: number
    hard: number
    diarrhea: number

    total: number

    recordedDays: number
    unrecordedDays: number
  }

  const groups =
    new Map<string, TrendGroup>()

  function getGroup(date: string) {
    const key =
      getAggregationKey(
        date,
        aggregation,
        weekStartsOn,
      )

    let group =
      groups.get(key)

    if (!group) {
      group = {
        label: key,

        excellent: 0,
        normal: 0,
        hard: 0,
        diarrhea: 0,

        total: 0,

        recordedDays: 0,
        unrecordedDays: 0,
      }

      groups.set(key, group)
    }

    return group
  }

  for (const day of days) {
    const group =
      getGroup(day.date)

    if (
      day.status === 'unrecorded'
    ) {
      group.unrecordedDays++
    } else {
      group.recordedDays++
    }
  }

  for (const record of records) {
    const group =
      getGroup(record.date)

    group[record.condition]++
    group.total++
  }

  return Array.from(
    groups.values(),
  )
    .sort(
      (a, b) =>
        a.label.localeCompare(
          b.label,
        ),
    )
    .map((group) => ({
      ...group,

      excellentPercentage:
        group.total > 0
          ? group.excellent /
            group.total * 100
          : 0,

      normalPercentage:
        group.total > 0
          ? group.normal /
            group.total * 100
          : 0,

      hardPercentage:
        group.total > 0
          ? group.hard /
            group.total * 100
          : 0,

      diarrheaPercentage:
        group.total > 0
          ? group.diarrhea /
            group.total * 100
          : 0,

      average:
        group.recordedDays > 0
          ? group.total /
            group.recordedDays
          : null,
    }))
}

// ============================================
// 22. 最終排便からの経過時間
// ============================================

export function formatElapsedTime(
  occurredAt: string,
  now: Date,
): string {
  const minutes =
    Math.max(
      0,
      differenceInMinutes(
        now,
        parseISO(occurredAt),
      ),
    )

  const days =
    Math.floor(minutes / 1440)

  const hours =
    Math.floor(
      (minutes % 1440) / 60,
    )

  const remainingMinutes =
    minutes % 60

  if (days > 0) {
    return `${days}日 ${hours}時間`
  }

  if (hours > 0) {
    return (
      `${hours}時間 ` +
      `${remainingMinutes}分`
    )
  }

  return `${remainingMinutes}分`
}

// ============================================
// 23. 集計期間の日数
// ============================================

export function countAnalysisDays(
  startDate: string | null,
  endDate: string,
): number | null {
  if (!startDate) {
    return null
  }

  return Math.max(
    0,
    differenceInCalendarDays(
      parseISO(endDate),
      parseISO(startDate),
    ) + 1,
  )
}