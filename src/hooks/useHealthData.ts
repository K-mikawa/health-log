import {
  useEffect,
  useState,
} from 'react'

import {
  useLiveQuery,
} from 'dexie-react-hooks'

import type {
  Period,
  MeasurementTiming,
} from '../types/health'

import {
  getLatestBloodPressure,
  getAllBloodPressure,
  getBloodPressureByDate,
  getBloodPressureByRange,
  countBloodPressure,
} from '../database/bloodPressureRepository'

import {
  getLatestBowelRecord,
  getAllBowelRecords,
  getBowelRecordsByDate,
  getBowelRecordsByRange,
  getBowelDayStatus,
  getBowelDayStatusesByRange,
  countBowelRecords,
} from '../database/bowelRepository'

import {
  getSettings,
} from '../database/settingsRepository'

import {
  getToday,
  getLocalDateTime,
  getMonthRange,
  getPeriodRange,
} from '../utils/dateUtils'

// ============================================
// 1. 日付変更の監視
// ============================================

function useClock(): Date {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    function refreshDate() {
      setNow(new Date())
    }

    const timer = window.setInterval(
      refreshDate,
      30000,
    )

    window.addEventListener(
      'focus',
      refreshDate,
    )

    document.addEventListener(
      'visibilitychange',
      refreshDate,
    )

    return () => {
      window.clearInterval(timer)

      window.removeEventListener(
        'focus',
        refreshDate,
      )

      document.removeEventListener(
        'visibilitychange',
        refreshDate,
      )
    }
  }, [])

  return now
}

export function useCurrentDate(): string {
  const settings = useAppSettings()
  const now = useClock()
  return getToday(settings?.dayBoundaryHour ?? 3, now)
}

export function useActualDateTime(): string {
  return getLocalDateTime(useClock())
}

// ============================================
// 2. 最新の血圧
// ============================================

export function useLatestBloodPressure() {
  return useLiveQuery(
    () => getLatestBloodPressure(),
    [],
    null,
  )
}

// ============================================
// 3. 全血圧記録
// ============================================

export function useAllBloodPressure() {
  return useLiveQuery(
    () => getAllBloodPressure(),
    [],
  )
}

// ============================================
// 4. 指定日の血圧
// ============================================

export function useBloodPressureByDate(
  date: string,
) {
  return useLiveQuery(
    () => getBloodPressureByDate(date),
    [date],
  )
}

// ============================================
// 5. 今日の血圧
// ============================================

export function useTodayBloodPressure() {
  const today = useCurrentDate()

  return useBloodPressureByDate(today)
}

// ============================================
// 6. 指定期間の血圧
// ============================================

export function useBloodPressureByPeriod(
  period: Period,
  timing?: MeasurementTiming,
) {
  const today = useCurrentDate()

  return useLiveQuery(
    async () => {
      const range = getPeriodRange(
        period,
        new Date(`${today}T12:00:00`),
      )

      const records =
        await getBloodPressureByRange(
          range.startDate,
          range.endDate,
        )

      if (timing !== undefined) {
        return records.filter(
          (record) =>
            record.timing === timing,
        )
      }

      return records
    },

    [period, timing, today],
  )
}

// ============================================
// 7. 指定月の血圧
// ============================================

export function useMonthlyBloodPressure(
  year: number,
  month: number,
) {
  return useLiveQuery(
    () => {
      const range =
        getMonthRange(year, month)

      return getBloodPressureByRange(
        range.startDate,
        range.endDate,
      )
    },

    [year, month],
  )
}

// ============================================
// 8. 最新のお通じ
// ============================================

export function useLatestBowelRecord() {
  return useLiveQuery(
    () => getLatestBowelRecord(),
    [],
    null,
  )
}

// ============================================
// 9. 全お通じ記録
// ============================================

export function useAllBowelRecords() {
  return useLiveQuery(
    () => getAllBowelRecords(),
    [],
  )
}

// ============================================
// 10. 指定日のお通じ
// ============================================

export function useBowelRecordsByDate(
  date: string,
) {
  return useLiveQuery(
    () => getBowelRecordsByDate(date),
    [date],
  )
}

// ============================================
// 11. 今日のお通じ
// ============================================

export function useTodayBowelRecords() {
  const today = useCurrentDate()

  return useBowelRecordsByDate(today)
}

// ============================================
// 12. 指定期間のお通じ
// ============================================

export function useBowelRecordsByPeriod(
  period: Period,
) {
  const today = useCurrentDate()

  return useLiveQuery(
    () => {
      const range = getPeriodRange(
        period,
        new Date(`${today}T12:00:00`),
      )

      return getBowelRecordsByRange(
        range.startDate,
        range.endDate,
      )
    },

    [period, today],
  )
}

// ============================================
// 13. 指定月のお通じ
// ============================================

export function useMonthlyBowelRecords(
  year: number,
  month: number,
) {
  return useLiveQuery(
    () => {
      const range =
        getMonthRange(year, month)

      return getBowelRecordsByRange(
        range.startDate,
        range.endDate,
      )
    },

    [year, month],
  )
}

// ============================================
// 14. 指定日の日別排便状態
// ============================================

export function useBowelDayStatus(
  date: string,
) {
  return useLiveQuery(
    () => getBowelDayStatus(date),
    [date],
    null,
  )
}

// ============================================
// 15. 今日の日別排便状態
// ============================================

export function useTodayBowelDayStatus() {
  const today = useCurrentDate()

  return useBowelDayStatus(today)
}

// ============================================
// 16. 指定期間の日別排便状態
// ============================================

export function useBowelDayStatusesByPeriod(
  period: Period,
) {
  const today = useCurrentDate()

  return useLiveQuery(
    () => {
      const range = getPeriodRange(
        period,
        new Date(`${today}T12:00:00`),
      )

      return getBowelDayStatusesByRange(
        range.startDate,
        range.endDate,
      )
    },

    [period, today],
  )
}

// ============================================
// 17. 指定月の日別排便状態
// ============================================

export function useMonthlyBowelDayStatuses(
  year: number,
  month: number,
) {
  return useLiveQuery(
    () => {
      const range =
        getMonthRange(year, month)

      return getBowelDayStatusesByRange(
        range.startDate,
        range.endDate,
      )
    },

    [year, month],
  )
}

// ============================================
// 18. アプリ設定
// ============================================

export function useAppSettings() {
  return useLiveQuery(
    () => getSettings(),
    [],
  )
}

// ============================================
// 19. 血圧記録の総件数
// ============================================

export function useBloodPressureCount() {
  return useLiveQuery(
    () => countBloodPressure(),
    [],
  )
}

// ============================================
// 20. お通じ記録の総件数
// ============================================

export function useBowelRecordCount() {
  return useLiveQuery(
    () => countBowelRecords(),
    [],
  )
}