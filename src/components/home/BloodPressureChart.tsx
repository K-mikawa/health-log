import { getRecordDayEndTimestamp } from '../../utils/dateUtils'
import {
  useMemo,
  useState,
  useRef,
  useLayoutEffect,
} from 'react'

import type {
  ReactNode,
} from 'react'

import {
  ChartNoAxesCombined,
  Info,
} from 'lucide-react'

import {
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'

import {
  format,
  parseISO,
} from 'date-fns'

import { ja } from 'date-fns/locale'

import {
  PERIOD_OPTIONS,
} from '../../types/health'

import type {
  Period,
  AppSettings,
} from '../../types/health'

import {
  useAllBloodPressure,
  useCurrentDate,
} from '../../hooks/useHealthData'

import {
  getPeriodRange,
} from '../../utils/dateUtils'

import {
  buildBloodPressureChartData,
  filterBloodPressureByTiming,
  summarizeBloodPressure,
  resolveAggregation,
  formatStatistic,
} from '../../utils/bloodPressureStatistics'

import type {
  ChartAggregation,
  ChartTiming,
  ResolvedAggregation,
  BloodPressureChartPoint,
} from '../../utils/bloodPressureStatistics'

// ============================================
// 1. コンポーネントの入力情報
// ============================================

interface BloodPressureChartProps {
  settings: AppSettings
}

// ============================================
// 2. グラフの色
// ============================================

const COLORS = {
  systolic: '#dc6262',
  diastolic: '#4889c7',
  pulse: '#268b80',

  systolicMA: '#b44242',
  diastolicMA: '#27669e',
  pulseMA: '#19685e',

  grid: 'var(--color-border)',
  axis: 'var(--color-muted)',
  cursor: '#9ba7b4',
}

// ============================================
// 3. 集計方法の名称
// ============================================

const AGGREGATION_LABELS: Record<
  ResolvedAggregation,
  string
> = {
  raw: '測定ごと',
  daily: '日平均',
  weekly: '週平均',
}

// ============================================
// 4. グラフ描画領域のサイズ取得
// ============================================

interface MeasuredChartProps {
  children: (
    width: number,
    height: number,
  ) => ReactNode
}

function MeasuredChart({
  children,
}: MeasuredChartProps) {
  const containerRef =
    useRef<HTMLDivElement>(null)

  const [size, setSize] = useState({
    width: 0,
    height: 0,
  })

  useLayoutEffect(() => {
    const element = containerRef.current

    if (!element) {
      return
    }

    function updateSize() {
      if (!element) {
        return
      }

      const width =
        Math.floor(element.clientWidth)

      const height =
        Math.floor(element.clientHeight)

      setSize((previous) => {
        if (
          previous.width === width &&
          previous.height === height
        ) {
          return previous
        }

        return {
          width,
          height,
        }
      })
    }

    updateSize()

    const observer =
      new ResizeObserver(updateSize)

    observer.observe(element)

    window.addEventListener(
      'resize',
      updateSize,
    )

    return () => {
      observer.disconnect()

      window.removeEventListener(
        'resize',
        updateSize,
      )
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="bp-chart-container"
      style={{
        display: 'block',
        position: 'relative',
        width: '100%',
        minWidth: 0,
        flexShrink: 0,
      }}
    >
      {size.width > 0 &&
        size.height > 0 &&
        children(
          size.width,
          size.height,
        )}
    </div>
  )
}

// ============================================
// 5. 詳細表示用の型
// ============================================

interface ChartTooltipProps {
  active?: boolean

  payload?: ReadonlyArray<{
    payload?: unknown
  }>

  aggregation: ResolvedAggregation

  showPulse: boolean
  showMovingAverage: boolean
}

// ============================================
// 6. グラフの詳細表示
// ============================================

function BloodPressureTooltip({
  active,
  payload,
  aggregation,
  showPulse,
  showMovingAverage,
}: ChartTooltipProps) {
  if (
    !active ||
    !payload ||
    payload.length === 0
  ) {
    return null
  }

  const point =
    payload[0]?.payload as
      | BloodPressureChartPoint
      | undefined

  if (!point) {
    return null
  }

  const title =
    aggregation === 'raw'
      ? format(
          new Date(point.timestamp),
          'yyyy/MM/dd（EEE） HH:mm',
          { locale: ja },
        )
      : aggregation === 'daily'
        ? format(
            parseISO(point.date),
            'yyyy/MM/dd（EEE）',
            { locale: ja },
          )
        : `${point.date.replaceAll('-', '/')} ～ ${point.endDate.replaceAll('-', '/')}`

  const digits =
    aggregation === 'raw' ? 0 : 1

  return (
    <div className="bp-chart-tooltip">
      <strong className="tooltip-title">
        {title}
      </strong>

      <span className="tooltip-caption">
        {AGGREGATION_LABELS[aggregation]}
        {' ・ '}
        {point.count}回
      </span>

      <div className="tooltip-value-row">
        <span className="systolic">
          最高血圧
        </span>

        <strong className="systolic">
          {formatStatistic(
            point.systolic,
            digits,
          )} mmHg
        </strong>
      </div>

      <div className="tooltip-value-row">
        <span className="diastolic">
          最低血圧
        </span>

        <strong className="diastolic">
          {formatStatistic(
            point.diastolic,
            digits,
          )} mmHg
        </strong>
      </div>

      {showPulse && (
        <div className="tooltip-value-row">
          <span className="pulse">
            脈拍
          </span>

          <strong className="pulse">
            {formatStatistic(
              point.pulse,
              digits,
            )} bpm
          </strong>
        </div>
      )}

      {showMovingAverage && (
        <div className="tooltip-moving-average">
          <span className="tooltip-caption">
            7日移動平均
          </span>

          <div className="tooltip-value-row">
            <span>最高血圧</span>

            <strong className="systolic">
              {formatStatistic(
                point.systolicMA,
              )}
            </strong>
          </div>

          <div className="tooltip-value-row">
            <span>最低血圧</span>

            <strong className="diastolic">
              {formatStatistic(
                point.diastolicMA,
              )}
            </strong>
          </div>

          {showPulse && (
            <div className="tooltip-value-row">
              <span>脈拍</span>

              <strong className="pulse">
                {formatStatistic(
                  point.pulseMA,
                )}
              </strong>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ============================================
// 7. 血圧グラフ
// ============================================

export default function BloodPressureChart({
  settings,
}: BloodPressureChartProps) {

  // ==========================================
  // 8. 表示設定
  // ==========================================

  const [period, setPeriod] =
    useState<Period>(
      settings.defaultPeriod,
    )

  const [timing, setTiming] =
    useState<ChartTiming>('all')

  const [aggregation, setAggregation] =
    useState<ChartAggregation>('auto')

  const [showPulse, setShowPulse] =
    useState(settings.showPulse)

  const [
    showMovingAverage,
    setShowMovingAverage,
  ] = useState(
    settings.showMovingAverage,
  )

  // ==========================================
  // 9. データベースからデータを取得
  // ==========================================

  const allRecords =
    useAllBloodPressure()

  const today =
    useCurrentDate()

  const isLoading =
    allRecords === undefined

  // ==========================================
  // 10. 選択期間
  // ==========================================

  const range = useMemo(
    () =>
      getPeriodRange(
        period,
        parseISO(`${today}T12:00`),
      ),
    [period, today],
  )

  // ==========================================
  // 11. 時間帯による絞り込み
  // ==========================================

  const historyRecords = useMemo(
    () =>
      filterBloodPressureByTiming(
        allRecords ?? [],
        timing,
      ).filter(
        (record) =>
          record.date <= range.endDate,
      ),
    [
      allRecords,
      timing,
      range.endDate,
    ],
  )

  // ==========================================
  // 12. 選択期間内のデータ
  // ==========================================

  const periodRecords = useMemo(
    () =>
      historyRecords.filter(
        (record) =>
          range.startDate === null ||
          record.date >= range.startDate,
      ),
    [
      historyRecords,
      range.startDate,
    ],
  )

  // ==========================================
  // 13. 集計単位の決定
  // ==========================================

  const resolvedAggregation = useMemo(
    () =>
      resolveAggregation(
        aggregation,
        period,
        periodRecords,
      ),
    [
      aggregation,
      period,
      periodRecords,
    ],
  )

  // ==========================================
  // 14. グラフ用データ
  // ==========================================

  const chartData = useMemo(
    () =>
      buildBloodPressureChartData(
        periodRecords,
        historyRecords,
        resolvedAggregation,
        settings.weekStartsOn,
        range.endDate,
        settings.dayBoundaryHour,
      ),
    [
      periodRecords,
      historyRecords,
      resolvedAggregation,
      settings.weekStartsOn,
      settings.dayBoundaryHour,
      range.endDate,
    ],
  )

  // ==========================================
  // 15. 選択期間の統計
  // ==========================================

  const summary = useMemo(
    () =>
      summarizeBloodPressure(
        periodRecords,
      ),
    [periodRecords],
  )

  // ==========================================
  // 16. グラフの横軸範囲
  // ==========================================

  const xDomain = useMemo<
    [number, number]
  >(() => {
    const end =
      getRecordDayEndTimestamp(range.endDate, settings.dayBoundaryHour)

    const firstTimestamp =
      chartData[0]?.timestamp

    const start =
      range.startDate !== null
        ? parseISO(
            range.startDate,
          ).getTime()
        : firstTimestamp ??
          parseISO(today).getTime()

    // 週平均では期間開始日を含む週の
    // 先頭日まで横軸を広げる。

    const adjustedStart =
      firstTimestamp === undefined
        ? start
        : Math.min(
            start,
            firstTimestamp,
          )

    return [
      adjustedStart,
      Math.max(
        end,
        adjustedStart + 60000,
      ),
    ]
  }, [
    range.startDate,
    range.endDate,
    chartData,
    settings.dayBoundaryHour,
    today,
  ])

  // ==========================================
  // 17. グラフの縦軸範囲
  // ==========================================

  const yDomain = useMemo<
    [number, number]
  >(() => {
    const values: number[] = []

    for (const point of chartData) {
      values.push(
        point.systolic,
        point.diastolic,
      )

      if (
        showPulse &&
        point.pulse !== null
      ) {
        values.push(point.pulse)
      }

      if (showMovingAverage) {
        if (point.systolicMA !== null) {
          values.push(point.systolicMA)
        }

        if (point.diastolicMA !== null) {
          values.push(point.diastolicMA)
        }

        if (
          showPulse &&
          point.pulseMA !== null
        ) {
          values.push(point.pulseMA)
        }
      }
    }

    let minimum = 40
    let maximum = 160

    for (const value of values) {
      minimum =
        Math.min(minimum, value - 5)

      maximum =
        Math.max(maximum, value + 5)
    }

    return [
      Math.max(
        0,
        Math.floor(minimum / 20) * 20,
      ),

      Math.ceil(maximum / 20) * 20,
    ]
  }, [
    chartData,
    showPulse,
    showMovingAverage,
  ])

  // ==========================================
  // 18. 横軸ラベル
  // ==========================================

  function formatXAxis(
    timestamp: number,
  ): string {
    const date =
      new Date(timestamp)

    const duration =
      xDomain[1] - xDomain[0]

    const oneYear =
      365 * 24 * 60 * 60 * 1000

    return format(
      date,
      duration > oneYear
        ? 'yy/M'
        : 'M/d',
    )
  }

  // ==========================================
  // 19. 表示期間の説明
  // ==========================================

  const periodStartLabel =
    range.startDate ??
    periodRecords.reduce<
      string | null
    >(
      (earliest, record) =>
        earliest === null ||
        record.date < earliest
          ? record.date
          : earliest,
      null,
    )

  const periodLabel =
    periodStartLabel === null
      ? '全期間'
      : `${periodStartLabel.replaceAll('-', '/')} ～ ${range.endDate.replaceAll('-', '/')}`

  const showDots =
    chartData.length <= 60

  // ==========================================
  // 20. 画面表示
  // ==========================================

  return (
    <section className="panel">

      {/* 見出し */}

      <div className="panel-heading">
        <ChartNoAxesCombined size={21} />
        <h3>血圧の推移</h3>
      </div>

      {/* 表示期間 */}

      <div
        className="period-selector"
        role="group"
        aria-label="グラフの表示期間"
      >
        {PERIOD_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={
              period === option.value
            }
            className={
              period === option.value
                ? 'period-button selected'
                : 'period-button'
            }
            onClick={() =>
              setPeriod(option.value)
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      <p className="chart-period-label">
        {periodLabel}
      </p>

      {/* 測定時間帯 */}

      <div
        className="chart-timing-selector"
        role="group"
        aria-label="測定時間帯の絞り込み"
      >
        {(
          [
            {
              value: 'all',
              label: 'すべて',
            },
            {
              value: 'morning',
              label: '朝',
            },
            {
              value: 'night',
              label: '夜',
            },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={
              timing === option.value
            }
            className={
              timing === option.value
                ? 'option-button selected'
                : 'option-button'
            }
            onClick={() =>
              setTiming(option.value)
            }
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* 集計方法 */}

      <div className="chart-aggregation-row">
        <label htmlFor="chart-aggregation">
          集計単位
        </label>

        <select
          id="chart-aggregation"
          className="chart-select"
          value={aggregation}
          onChange={(event) =>
            setAggregation(
              event.target.value as ChartAggregation,
            )
          }
        >
          <option value="auto">
            自動
          </option>

          <option value="raw">
            測定ごと
          </option>

          <option value="daily">
            日平均
          </option>

          <option value="weekly">
            週平均
          </option>
        </select>
      </div>

      {aggregation === 'auto' && (
        <p className="chart-period-label">
          現在の集計単位：
          {AGGREGATION_LABELS[
            resolvedAggregation
          ]}
        </p>
      )}

      {/* ======================================
          グラフ本体
          ====================================== */}

      {isLoading ? (
        <div className="empty-chart">
          <p>読み込み中...</p>
        </div>
      ) : chartData.length === 0 ? (
        <div className="empty-chart">
          <ChartNoAxesCombined
            size={40}
            strokeWidth={1.3}
          />

          <p>
            表示できる測定データがありません
          </p>

          <span>
            表示期間や測定時間帯を
            変更してください。
          </span>
        </div>
      ) : (
        <MeasuredChart>
          {(chartWidth, chartHeight) => (
            <LineChart
              width={chartWidth}
              height={chartHeight}
              data={chartData}
              margin={{
                top: 12,
                right: 12,
                bottom: 5,
                left: 0,
              }}
            >

              {/* 補助線 */}

              <CartesianGrid
                stroke={COLORS.grid}
                strokeDasharray="3 3"
                vertical={false}
              />

              {/* 横軸 */}

              <XAxis
                dataKey="timestamp"
                type="number"
                scale="time"
                domain={xDomain}
                tickFormatter={formatXAxis}
                tick={{
                  fontSize: 10,
                  fill: COLORS.axis,
                }}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                tickCount={5}
              />

              {/* 縦軸 */}

              <YAxis
                domain={yDomain}
                width={35}
                tick={{
                  fontSize: 10,
                  fill: COLORS.axis,
                }}
                tickLine={false}
                axisLine={false}
                tickCount={7}
                allowDecimals={false}
              />

              {/* タップ時の詳細表示 */}

              <Tooltip
                trigger="click"
                cursor={{
                  stroke: COLORS.cursor,
                  strokeDasharray: '4 3',
                }}
                content={
                  <BloodPressureTooltip
                    aggregation={
                      resolvedAggregation
                    }
                    showPulse={showPulse}
                    showMovingAverage={
                      showMovingAverage
                    }
                  />
                }
              />

              {/* 最高血圧 */}

              <Line
                type="linear"
                dataKey="systolic"
                name="最高血圧"
                stroke={COLORS.systolic}
                strokeWidth={2}
                dot={
                  showDots
                    ? { r: 2.5 }
                    : false
                }
                activeDot={{ r: 5 }}
                isAnimationActive={false}
                connectNulls={false}
              />

              {/* 最低血圧 */}

              <Line
                type="linear"
                dataKey="diastolic"
                name="最低血圧"
                stroke={COLORS.diastolic}
                strokeWidth={2}
                dot={
                  showDots
                    ? { r: 2.5 }
                    : false
                }
                activeDot={{ r: 5 }}
                isAnimationActive={false}
                connectNulls={false}
              />

              {/* 脈拍 */}

              {showPulse && (
                <Line
                  type="linear"
                  dataKey="pulse"
                  name="脈拍"
                  stroke={COLORS.pulse}
                  strokeWidth={1.8}
                  dot={
                    showDots
                      ? { r: 2.5 }
                      : false
                  }
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              )}

              {/* 最高血圧の7日移動平均 */}

              {showMovingAverage && (
                <Line
                  type="linear"
                  dataKey="systolicMA"
                  name="最高血圧の移動平均"
                  stroke={COLORS.systolicMA}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              )}

              {/* 最低血圧の7日移動平均 */}

              {showMovingAverage && (
                <Line
                  type="linear"
                  dataKey="diastolicMA"
                  name="最低血圧の移動平均"
                  stroke={COLORS.diastolicMA}
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                  isAnimationActive={false}
                  connectNulls={false}
                />
              )}

              {/* 脈拍の7日移動平均 */}

              {showMovingAverage &&
                showPulse && (
                  <Line
                    type="linear"
                    dataKey="pulseMA"
                    name="脈拍の移動平均"
                    stroke={COLORS.pulseMA}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={false}
                    isAnimationActive={false}
                    connectNulls={false}
                  />
                )}

            </LineChart>
          )}
        </MeasuredChart>
      )}

      {/* 凡例 */}

      <div className="chart-legend home-chart-legend">
        <span>
          <i className="legend-dot systolic-dot" />
          最高血圧
        </span>

        <span>
          <i className="legend-dot diastolic-dot" />
          最低血圧
        </span>

        {showPulse && (
          <span>
            <i className="legend-dot pulse-dot" />
            脈拍
          </span>
        )}

        {showMovingAverage && (
          <span>
            <i className="legend-dashed-line" />
            7日移動平均
          </span>
        )}
      </div>

      {chartData.length > 0 && (
        <p className="chart-interaction-help">
          <Info size={13} />
          グラフをタップすると
          詳細を確認できます。
        </p>
      )}

      {/* グラフ表示設定 */}

      <div className="chart-display-options">
        <label className="chart-checkbox-label">
          <input
            type="checkbox"
            checked={showPulse}
            onChange={(event) =>
              setShowPulse(
                event.target.checked,
              )
            }
          />

          <span>脈拍を表示</span>
        </label>

        <label className="chart-checkbox-label">
          <input
            type="checkbox"
            checked={showMovingAverage}
            onChange={(event) =>
              setShowMovingAverage(
                event.target.checked,
              )
            }
          />

          <span>
            7日移動平均を表示
          </span>
        </label>
      </div>

      {/* 選択期間の平均値 */}

      <div className="home-period-summary">
        <h4>選択期間の平均値</h4>

        <div className="measurement-grid">

          {/* 最高血圧 */}

          <div className="measurement-item">
            <span className="measurement-label">
              最高血圧
            </span>

            <strong className="period-average-value systolic">
              {formatStatistic(
                summary.systolicMean,
              )}
            </strong>

            <span className="measurement-unit">
              mmHg
            </span>
          </div>

          {/* 最低血圧 */}

          <div className="measurement-item">
            <span className="measurement-label">
              最低血圧
            </span>

            <strong className="period-average-value diastolic">
              {formatStatistic(
                summary.diastolicMean,
              )}
            </strong>

            <span className="measurement-unit">
              mmHg
            </span>
          </div>

          {/* 脈拍 */}

          <div className="measurement-item">
            <span className="measurement-label">
              脈拍
            </span>

            <strong className="period-average-value pulse">
              {formatStatistic(
                summary.pulseMean,
              )}
            </strong>

            <span className="measurement-unit">
              bpm
            </span>
          </div>
        </div>

        {/* 測定回数・測定日数 */}

        <div className="home-period-counts">
          <div>
            <span>測定回数</span>

            <strong>
              {summary.measurementCount}
              <small>回</small>
            </strong>
          </div>

          <div>
            <span>測定日数</span>

            <strong>
              {summary.measurementDays}
              <small>日</small>
            </strong>
          </div>
        </div>

        {summary.pulseCount <
          summary.measurementCount && (
            <p className="muted-text">
              脈拍の平均は、脈拍が入力された
              {summary.pulseCount}件から
              計算しています。
            </p>
          )}
      </div>
    </section>
  )
}