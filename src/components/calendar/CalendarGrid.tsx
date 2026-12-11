import { getLargestBowelAmount } from '../../utils/bowelAmountStatistics'
import {
  format,
  parseISO,
} from 'date-fns'

import { ja } from 'date-fns/locale'

import BowelStamp from '../common/BowelStamp'

import {
  BOWEL_CONDITIONS,
} from '../../types/health'

import type {
  BowelCondition,
} from '../../types/health'

import {
  getWeekdayLabels,
} from '../../utils/calendarUtils'

import type {
  CalendarCell,
  CalendarDayData,
  CalendarFilter,
} from '../../utils/calendarUtils'

// ============================================
// 1. コンポーネントの入力情報
// ============================================

interface CalendarGridProps {
  cells: CalendarCell[]

  dayMap: Map<string, CalendarDayData>

  selectedDate: string

  filter: CalendarFilter

  weekStartsOn: 0 | 1

  onSelectDate: (date: string) => void
}

// ============================================
// 2. お通じの状態一覧
// ============================================

const BOWEL_CONDITION_KEYS:
  BowelCondition[] = [
    'excellent',
    'normal',
    'hard',
    'diarrhea',
  ]

// ============================================
// 3. カレンダーのセル
// ============================================

interface CalendarDayCellProps {
  cell: CalendarCell

  data: CalendarDayData | undefined

  selected: boolean

  filter: CalendarFilter

  onSelect: () => void
}

function CalendarDayCell({
  cell,
  data,
  selected,
  filter,
  onSelect,
}: CalendarDayCellProps) {
  // ==========================================
  // 4. 前月・翌月の空欄
  // ==========================================

  if (!cell.isCurrentMonth) {
    return (
      <div
        className="calendar-day-cell outside-month"
        aria-hidden="true"
      />
    )
  }

  // ==========================================
  // 5. 表示するデータ
  // ==========================================

  const showBloodPressure =
    filter !== 'bowel'

  const showBowel =
    filter !== 'bp'

  const bloodPressureCount =
    data?.bloodPressureRecords.length ?? 0

  const bowelCount =
    data?.bowelRecords.length ?? 0

  const systolicMean =
    data?.bloodPressureSummary.systolicMean

  const diastolicMean =
    data?.bloodPressureSummary.diastolicMean

  const conditions =
    data?.bowelConditions ?? []

  const visibleConditions =
    conditions.slice(0, 2)

  const hasMoreConditions =
    conditions.length > 2

  const hasBloodPressure =
    bloodPressureCount > 0

  const hasBowel =
    bowelCount > 0

  // ==========================================
  // 6. CSSクラス
  // ==========================================

  const className = [
    'calendar-day-cell',

    selected
      ? 'selected'
      : '',

    cell.isToday
      ? 'is-today'
      : '',

    cell.isFuture
      ? 'is-future'
      : '',

    cell.weekday === 0
      ? 'sunday'
      : '',

    cell.weekday === 6
      ? 'saturday'
      : '',
  ]
    .filter(Boolean)
    .join(' ')

  // ==========================================
  // 7. 読み上げ用の説明
  // ==========================================

  const accessibleLabel = [
    format(
      parseISO(cell.date),
      'yyyy年M月d日 EEEE',
      { locale: ja },
    ),

    showBloodPressure &&
    hasBloodPressure
      ? `平均血圧 ${Math.round(systolicMean ?? 0)} / ${Math.round(diastolicMean ?? 0)}`
      : '',

    showBowel &&
    hasBowel
      ? `排便 ${bowelCount}回`
      : '',

    showBowel &&
    data?.bowelStatus === 'none'
      ? '排便なし'
      : '',

    cell.isFuture
      ? '未来の日付'
      : '',
  ]
    .filter(Boolean)
    .join('、')

  // ==========================================
  // 8. セルの画面表示
  // ==========================================

  return (
    <button
      type="button"
      className={className}
      aria-label={accessibleLabel}
      aria-pressed={selected}
      aria-current={
        cell.isToday
          ? 'date'
          : undefined
      }
      onClick={onSelect}
    >
      {/* 日付 */}

      <div className="calendar-day-number-row">
        <span className="calendar-day-number">
          {cell.day}
        </span>
      </div>

      {/* 血圧の日平均値 */}

      {showBloodPressure && (
        <div className="calendar-bp-values">
          {!cell.isFuture &&
            hasBloodPressure && (
              <>
                <span className="calendar-systolic">
                  {Math.round(
                    systolicMean ?? 0,
                  )}
                </span>

                <span className="calendar-diastolic">
                  {Math.round(
                    diastolicMean ?? 0,
                  )}
                </span>
              </>
            )}
        </div>
      )}

      {/* お通じのスタンプ */}

      {showBowel && (
        <div className="calendar-bowel-area">
          {!cell.isFuture &&
            hasBowel && (
              <>
                <div className="calendar-bowel-stamps">
                  {visibleConditions.map(
                    (condition) => (
                      <BowelStamp
                        key={condition}
                        condition={condition}
                        size={22}
                        amount={getLargestBowelAmount(data?.bowelRecords ?? [], condition)}
                        scaleAmount
                      />
                    ),
                  )}
                </div>

                {bowelCount > 1 && (
                  <span className="calendar-bowel-count">
                    {bowelCount}回

                    {hasMoreConditions && (
                      <span> +</span>
                    )}
                  </span>
                )}
              </>
            )}
        </div>
      )}
    </button>
  )
}

// ============================================
// 9. カレンダー本体
// ============================================

export default function CalendarGrid({
  cells,
  dayMap,
  selectedDate,
  filter,
  weekStartsOn,
  onSelectDate,
}: CalendarGridProps) {
  const weekdayLabels =
    getWeekdayLabels(weekStartsOn)

  return (
    <div className="calendar-grid-wrapper">
      {/* 曜日 */}

      <div className="calendar-weekdays">
        {weekdayLabels.map((label) => (
          <span
            key={label}
            className={[
              'calendar-weekday',

              label === '日'
                ? 'sunday'
                : '',

              label === '土'
                ? 'saturday'
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {label}
          </span>
        ))}
      </div>

      {/* 日付のセル */}

      <div
        className={`calendar-grid filter-${filter}`}
        role="group"
        aria-label="月間カレンダー"
      >
        {cells.map((cell) => (
          <CalendarDayCell
            key={cell.date}
            cell={cell}
            data={dayMap.get(cell.date)}
            selected={
              selectedDate === cell.date
            }
            filter={filter}
            onSelect={() =>
              onSelectDate(cell.date)
            }
          />
        ))}
      </div>

      {/* 血圧の凡例 */}

      {filter !== 'bowel' && (
        <div className="calendar-legend">
          <span>
            <i className="legend-dot systolic-dot" />
            最高血圧
          </span>

          <span>
            <i className="legend-dot diastolic-dot" />
            最低血圧
          </span>

          <span className="calendar-legend-note">
            日平均
          </span>
        </div>
      )}

      {/* お通じの凡例 */}

      {filter !== 'bp' && (
        <div className="calendar-bowel-legend">
          {BOWEL_CONDITION_KEYS.map(
            (condition) => (
              <div
                key={condition}
                className="calendar-bowel-legend-item"
              >
                <BowelStamp
                  condition={condition}
                  size={23}
                />

                <span>
                  {
                    BOWEL_CONDITIONS[
                      condition
                    ].label
                  }
                </span>
              </div>
            ),
          )}
        </div>
      )}
    </div>
  )
}