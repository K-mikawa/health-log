import {
  ChartNoAxesCombined,
} from 'lucide-react'

import type {
  CalendarMonthStatistics,
  CalendarFilter,
} from '../../utils/calendarUtils'

// ============================================
// 1. コンポーネントの入力情報
// ============================================

interface CalendarMonthSummaryProps {
  year: number
  month: number

  statistics: CalendarMonthStatistics

  filter: CalendarFilter
}

// ============================================
// 2. 個々の統計項目
// ============================================

interface SummaryItemProps {
  label: string
  value: number
  unit: string
  className?: string
}

function SummaryItem({
  label,
  value,
  unit,
  className = '',
}: SummaryItemProps) {
  return (
    <div className="calendar-month-stat">
      <span>{label}</span>

      <strong className={className}>
        {value}

        <small>{unit}</small>
      </strong>
    </div>
  )
}

// ============================================
// 3. 月間集計
// ============================================

export default function CalendarMonthSummary({
  year,
  month,
  statistics,
  filter,
}: CalendarMonthSummaryProps) {
  const showBloodPressure =
    filter !== 'bowel'

  const showBowel =
    filter !== 'bp'

  const elapsedDays =
    statistics.elapsedDays

  const bowelDays =
    statistics.bowelDays

  const noBowelDays =
    statistics.noBowelDays

  const unrecordedDays =
    statistics.unrecordedBowelDays

  const recordedDays =
    bowelDays + noBowelDays

  const recordingRate =
    elapsedDays > 0
      ? recordedDays /
        elapsedDays * 100
      : 0

  const bowelPercentage =
    elapsedDays > 0
      ? bowelDays /
        elapsedDays * 100
      : 0

  const noBowelPercentage =
    elapsedDays > 0
      ? noBowelDays /
        elapsedDays * 100
      : 0

  const unrecordedPercentage =
    elapsedDays > 0
      ? unrecordedDays /
        elapsedDays * 100
      : 0

  return (
    <section className="panel">
      <div className="panel-heading">
        <ChartNoAxesCombined size={21} />

        <h3>
          {year}年{month}月の記録状況
        </h3>
      </div>

      {/* 血圧の集計 */}

      {showBloodPressure && (
        <div className="calendar-month-group">
          <h4>血圧</h4>

          <div className="calendar-month-stat-grid">
            <SummaryItem
              label="測定回数"
              value={
                statistics.bloodPressureCount
              }
              unit="回"
            />

            <SummaryItem
              label="測定日数"
              value={
                statistics.bloodPressureDays
              }
              unit="日"
            />
          </div>
        </div>
      )}

      {/* お通じの集計 */}

      {showBowel && (
        <div className="calendar-month-group">
          <h4>お通じ</h4>

          <div className="calendar-month-stat-grid">
            <SummaryItem
              label="合計排便回数"
              value={
                statistics.bowelCount
              }
              unit="回"
            />

            <SummaryItem
              label="排便日数"
              value={bowelDays}
              unit="日"
            />

            <SummaryItem
              label="排便なしの日数"
              value={noBowelDays}
              unit="日"
            />

            <SummaryItem
              label="未記録の日数"
              value={unrecordedDays}
              unit="日"
            />
          </div>

          {/* 記録状況の割合 */}

          {elapsedDays > 0 ? (
            <div className="calendar-recording-summary">
              <div className="calendar-recording-heading">
                <span>お通じの記録率</span>

                <strong>
                  {recordingRate.toFixed(1)}%
                </strong>
              </div>

              <div
                className="calendar-recording-bar"
                role="img"
                aria-label={
                  `排便あり ${bowelDays}日、` +
                  `排便なし ${noBowelDays}日、` +
                  `未記録 ${unrecordedDays}日`
                }
              >
                <div
                  className="calendar-bar-occurred"
                  style={{
                    width: `${bowelPercentage}%`,
                  }}
                />

                <div
                  className="calendar-bar-none"
                  style={{
                    width: `${noBowelPercentage}%`,
                  }}
                />

                <div
                  className="calendar-bar-unrecorded"
                  style={{
                    width: `${unrecordedPercentage}%`,
                  }}
                />
              </div>

              <div className="calendar-recording-legend">
                <span>
                  <i className="calendar-bar-occurred" />
                  排便あり
                </span>

                <span>
                  <i className="calendar-bar-none" />
                  排便なし
                </span>

                <span>
                  <i className="calendar-bar-unrecorded" />
                  未記録
                </span>
              </div>

              <p className="muted-text">
                経過した{elapsedDays}日間のうち、
                {recordedDays}日間の排便状態が
                記録されています。
              </p>
            </div>
          ) : (
            <p className="muted-text">
              まだ経過した日付がありません。
            </p>
          )}
        </div>
      )}

      <p className="muted-text">
        未来の日付は集計対象に含めません。
      </p>
    </section>
  )
}