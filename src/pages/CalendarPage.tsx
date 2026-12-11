import {
  useMemo,
  useState,
} from 'react'

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  Smile,
  LayoutGrid,
} from 'lucide-react'

import {
  format,
  parseISO,
  addMonths,
  startOfMonth,
} from 'date-fns'

import CalendarGrid from '../components/calendar/CalendarGrid'

import CalendarDayDetail from '../components/calendar/CalendarDayDetail'

import CalendarMonthSummary from '../components/calendar/CalendarMonthSummary'

import {
  useCurrentDate,
  useAppSettings,
  useMonthlyBloodPressure,
  useMonthlyBowelRecords,
  useMonthlyBowelDayStatuses,
} from '../hooks/useHealthData'

import {
  buildCalendarCells,
  buildCalendarDayMap,
  createEmptyDayData,
  summarizeCalendarMonth,
} from '../utils/calendarUtils'

import type {
  CalendarFilter,
} from '../utils/calendarUtils'

import '../styles/calendar.css'

// ============================================
// 1. 表示対象の選択肢
// ============================================

const FILTER_OPTIONS = [
  {
    value: 'all',
    label: 'すべて',
    icon: LayoutGrid,
  },
  {
    value: 'bp',
    label: '血圧',
    icon: HeartPulse,
  },
  {
    value: 'bowel',
    label: 'お通じ',
    icon: Smile,
  },
] as const

// ============================================
// 2. カレンダー画面
// ============================================

export default function CalendarPage() {
  // ==========================================
  // 3. 現在の日付と設定
  // ==========================================

  const today =
    useCurrentDate()

  const settings =
    useAppSettings()

  const weekStartsOn =
    settings?.weekStartsOn ?? 0

  // ==========================================
  // 4. 選択中の日付
  // ==========================================

  const [
    selectedDate,
    setSelectedDate,
  ] = useState(today)

  const [
    filter,
    setFilter,
  ] = useState<CalendarFilter>('all')

  // 選択日付から表示年月を決定する

  const selectedMonth =
    selectedDate.slice(0, 7)

  const year =
    Number(
      selectedDate.slice(0, 4),
    )

  const month =
    Number(
      selectedDate.slice(5, 7),
    )

  // ==========================================
  // 5. 月間データの取得
  // ==========================================

  const bloodPressureRecords =
    useMonthlyBloodPressure(
      year,
      month,
    )

  const bowelRecords =
    useMonthlyBowelRecords(
      year,
      month,
    )

  const bowelStatuses =
    useMonthlyBowelDayStatuses(
      year,
      month,
    )

  const isLoading =
    bloodPressureRecords === undefined ||
    bowelRecords === undefined ||
    bowelStatuses === undefined ||
    settings === undefined

  // ==========================================
  // 6. 日付ごとにデータを分類
  // ==========================================

  const dayMap = useMemo(
    () => {
      // 月の切り替え直後に、前月のデータが
      // 一時的に表示されることを防ぐ。

      const bpRecords =
        (bloodPressureRecords ?? [])
          .filter(
            (record) =>
              record.date.startsWith(
                selectedMonth,
              ),
          )

      const bowelData =
        (bowelRecords ?? [])
          .filter(
            (record) =>
              record.date.startsWith(
                selectedMonth,
              ),
          )

      const statusData =
        (bowelStatuses ?? [])
          .filter(
            (record) =>
              record.date.startsWith(
                selectedMonth,
              ),
          )

      return buildCalendarDayMap(
        bpRecords,
        bowelData,
        statusData,
      )
    },
    [
      bloodPressureRecords,
      bowelRecords,
      bowelStatuses,
      selectedMonth,
    ],
  )

  // ==========================================
  // 7. カレンダーの生成
  // ==========================================

  const cells = useMemo(
    () =>
      buildCalendarCells(
        year,
        month,
        today,
        weekStartsOn,
      ),
    [
      year,
      month,
      today,
      weekStartsOn,
    ],
  )

  // ==========================================
  // 8. 選択日の詳細データ
  // ==========================================

  const selectedDayData =
    dayMap.get(selectedDate) ??
    createEmptyDayData(selectedDate)

  // ==========================================
  // 9. 月間統計
  // ==========================================

  const monthStatistics =
    useMemo(
      () =>
        summarizeCalendarMonth(
          cells,
          dayMap,
        ),
      [
        cells,
        dayMap,
      ],
    )

  // ==========================================
  // 10. 前月・翌月への移動
  // ==========================================

  function moveMonth(
    amount: number,
  ) {
    const currentMonth =
      startOfMonth(
        parseISO(selectedDate),
      )

    const nextMonth =
      addMonths(
        currentMonth,
        amount,
      )

    const nextMonthString =
      format(
        nextMonth,
        'yyyy-MM',
      )

    // 現在の月へ移動した場合は今日を選択

    if (
      nextMonthString ===
      today.slice(0, 7)
    ) {
      setSelectedDate(today)
    } else {
      setSelectedDate(
        format(
          nextMonth,
          'yyyy-MM-dd',
        ),
      )
    }
  }

  // ==========================================
  // 11. 年月の直接指定
  // ==========================================

  function changeMonth(
    value: string,
  ) {
    if (
      !/^\d{4}-(0[1-9]|1[0-2])$/
        .test(value)
    ) {
      return
    }

    if (
      value === today.slice(0, 7)
    ) {
      setSelectedDate(today)
    } else {
      setSelectedDate(
        `${value}-01`,
      )
    }
  }

  // ==========================================
  // 12. 今日へ移動
  // ==========================================

  function goToToday() {
    setSelectedDate(today)
  }

  // ==========================================
  // 13. 画面表示
  // ==========================================

  return (
    <div className="page-container calendar-page">
      {/* ページ見出し */}

      <div className="page-heading">
        <h2>カレンダー</h2>

        <p>
          日ごとの健康記録を確認
        </p>
      </div>

      {/* 表示対象の切り替え */}

      <div
        className="segmented-control calendar-filter"
        role="group"
        aria-label="カレンダーの表示対象"
      >
        {FILTER_OPTIONS.map(
          (option) => {
            const Icon =
              option.icon

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={
                  filter === option.value
                }
                className={
                  filter === option.value
                    ? 'segment-button selected'
                    : 'segment-button'
                }
                onClick={() =>
                  setFilter(option.value)
                }
              >
                <Icon size={17} />

                {option.label}
              </button>
            )
          },
        )}
      </div>

      {/* カレンダー */}

      <section className="panel calendar-panel">
        {/* 年月の選択 */}

        <div className="calendar-month-navigation">
          <button
            type="button"
            className="calendar-navigation-button"
            aria-label="前月"
            onClick={() =>
              moveMonth(-1)
            }
            disabled={
              selectedMonth <= '0001-01'
            }
          >
            <ChevronLeft size={23} />
          </button>

          <div className="calendar-month-picker">
            <CalendarDays size={18} />

            <input
              type="month"
              value={selectedMonth}
              min="0001-01"
              max="9999-12"
              aria-label="表示する年月"
              onChange={(event) =>
                changeMonth(
                  event.target.value,
                )
              }
            />
          </div>

          <button
            type="button"
            className="calendar-navigation-button"
            aria-label="翌月"
            onClick={() =>
              moveMonth(1)
            }
            disabled={
              selectedMonth >= '9999-12'
            }
          >
            <ChevronRight size={23} />
          </button>
        </div>

        {/* 今日へ戻る */}

        <div className="calendar-toolbar">
          <span className="muted-text">
            日付を選択して詳細を表示
          </span>

          <button
            type="button"
            className="calendar-today-button"
            onClick={goToToday}
          >
            今日
          </button>
        </div>

        {/* カレンダー本体 */}

        <CalendarGrid
          cells={cells}
          dayMap={dayMap}
          selectedDate={selectedDate}
          filter={filter}
          weekStartsOn={weekStartsOn}
          onSelectDate={setSelectedDate}
        />

        {isLoading && (
          <p
            className="muted-text"
            role="status"
          >
            記録を読み込み中...
          </p>
        )}
      </section>

      {/* 選択した日の詳細 */}

      {isLoading ? (
        <section className="panel">
          <p className="muted-text">
            詳細を読み込み中...
          </p>
        </section>
      ) : (
        <>
          <CalendarDayDetail
            date={selectedDate}
            today={today}
            data={selectedDayData}
            filter={filter}
          />

          {/* 月間の記録状況 */}

          <CalendarMonthSummary
            year={year}
            month={month}
            statistics={monthStatistics}
            filter={filter}
          />
        </>
      )}
    </div>
  )
}