import {
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import type {
  ReactNode,
} from 'react'

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

import {
  formatNumber,
} from '../../utils/analysisStatistics'

import type {
  NumericStatistics,
} from '../../utils/analysisStatistics'

// ============================================
// 1. グラフの共通設定
// ============================================

const CHART_STYLE = {
  grid: 'var(--color-border)',
  axis: 'var(--color-muted)',
  text: 'var(--color-text)',
  background: 'var(--color-panel)',
  border: 'var(--color-border)',
}

const TOOLTIP_STYLE = {
  backgroundColor: CHART_STYLE.background,
  color: CHART_STYLE.text,
  border: `1px solid ${CHART_STYLE.border}`,
  borderRadius: 10,
  fontSize: 12,
}

// ============================================
// 2. グラフの型
// ============================================

export interface ChartSeries {
  key: string
  label: string
  color: string
}

interface CartesianChartProps<
  T extends object,
> {
  data: T[]
  series: ChartSeries[]

  unit?: string

  stacked?: boolean

  percentage?: boolean

  integerAxis?: boolean

  height?: number
}

interface MeasuredChartProps {
  height: number

  children: (
    width: number,
    height: number,
  ) => ReactNode
}

// ============================================
// 3. グラフ描画領域のサイズ取得
// ============================================

function MeasuredChart({
  height,
  children,
}: MeasuredChartProps) {
  const containerRef =
    useRef<HTMLDivElement>(null)

  const [width, setWidth] =
    useState(0)

  useLayoutEffect(() => {
    const element =
      containerRef.current

    if (!element) {
      return
    }

    function updateWidth() {
      if (!element) {
        return
      }

      const nextWidth =
        Math.floor(element.clientWidth)

      setWidth((previous) =>
        previous === nextWidth
          ? previous
          : nextWidth,
      )
    }

    updateWidth()

    const observer =
      new ResizeObserver(updateWidth)

    observer.observe(element)

    window.addEventListener(
      'resize',
      updateWidth,
    )

    return () => {
      observer.disconnect()

      window.removeEventListener(
        'resize',
        updateWidth,
      )
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="analysis-chart"
      style={{
        display: 'block',
        position: 'relative',
        width: '100%',
        minWidth: 0,
        height: height,
        minHeight: height,
        flexShrink: 0,
      }}
    >
      {width > 0 &&
        children(width, height)}
    </div>
  )
}

// ============================================
// 4. グラフのパネル
// ============================================

export function AnalysisChartPanel({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <section className="panel analysis-chart-panel">
      <h3 className="analysis-section-title">
        {title}
      </h3>

      {description && (
        <p className="muted-text">
          {description}
        </p>
      )}

      {children}
    </section>
  )
}

// ============================================
// 5. データなし表示
// ============================================

export function EmptyAnalysisChart({
  message =
    '表示できるデータがありません。',
}: {
  message?: string
}) {
  return (
    <div className="analysis-empty-chart">
      {message}
    </div>
  )
}

// ============================================
// 6. 棒グラフ
// ============================================

export function AnalysisBarChart<
  T extends object,
>({
  data,
  series,
  unit = '',
  stacked = false,
  percentage = false,
  integerAxis = false,
  height = 250,
}: CartesianChartProps<T>) {
  if (data.length === 0) {
    return <EmptyAnalysisChart />
  }

  return (
    <MeasuredChart height={height}>
      {(chartWidth, chartHeight) => (
        <BarChart
          width={chartWidth}
          height={chartHeight}
          data={data}
          margin={{
            top: 12,
            right: 10,
            bottom: 8,
            left: 0,
          }}
        >
          {/* 補助線 */}

          <CartesianGrid
            strokeDasharray="3 3"
            stroke={CHART_STYLE.grid}
            vertical={false}
          />

          {/* 横軸 */}

          <XAxis
            dataKey="label"
            tick={{
              fontSize: 10,
              fill: CHART_STYLE.axis,
            }}
            minTickGap={12}
            stroke={CHART_STYLE.axis}
          />

          {/* 縦軸 */}

          <YAxis
            width={42}
            tick={{
              fontSize: 10,
              fill: CHART_STYLE.axis,
            }}
            stroke={CHART_STYLE.axis}
            allowDecimals={!integerAxis}
            domain={
              percentage
                ? [0, 100]
                : [0, 'auto']
            }
            unit={
              percentage
                ? '%'
                : undefined
            }
          />

          {/* データ詳細 */}

          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) => {
              if (
                typeof value !== 'number'
              ) {
                return '--'
              }

              return (
                formatNumber(
                  value,
                  integerAxis ? 0 : 1,
                ) + unit
              )
            }}
          />

          {/* 凡例 */}

          {series.length > 1 && (
            <Legend
              wrapperStyle={{
                fontSize: 11,
              }}
            />
          )}

          {/* 棒グラフ本体 */}

          {series.map((item) => (
            <Bar
              key={item.key}
              dataKey={item.key}
              name={item.label}
              fill={item.color}
              stackId={
                stacked
                  ? 'total'
                  : undefined
              }
              radius={
                stacked
                  ? [0, 0, 0, 0]
                  : [3, 3, 0, 0]
              }
              maxBarSize={42}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      )}
    </MeasuredChart>
  )
}

// ============================================
// 7. 折れ線グラフ
// ============================================

export function AnalysisLineChart<
  T extends object,
>({
  data,
  series,
  unit = '',
  height = 260,
}: CartesianChartProps<T>) {
  if (data.length === 0) {
    return <EmptyAnalysisChart />
  }

  return (
    <MeasuredChart height={height}>
      {(chartWidth, chartHeight) => (
        <LineChart
          width={chartWidth}
          height={chartHeight}
          data={data}
          margin={{
            top: 12,
            right: 10,
            bottom: 8,
            left: 0,
          }}
        >
          {/* 補助線 */}

          <CartesianGrid
            strokeDasharray="3 3"
            stroke={CHART_STYLE.grid}
            vertical={false}
          />

          {/* 横軸 */}

          <XAxis
            dataKey="label"
            tick={{
              fontSize: 10,
              fill: CHART_STYLE.axis,
            }}
            minTickGap={24}
            stroke={CHART_STYLE.axis}
          />

          {/* 縦軸 */}

          <YAxis
            width={42}
            tick={{
              fontSize: 10,
              fill: CHART_STYLE.axis,
            }}
            stroke={CHART_STYLE.axis}
            domain={[
              'auto',
              'auto',
            ]}
          />

          {/* データ詳細 */}

          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            formatter={(value) =>
              typeof value === 'number'
                ? formatNumber(value, 2) +
                  unit
                : '--'
            }
          />

          {/* 凡例 */}

          {series.length > 1 && (
            <Legend
              wrapperStyle={{
                fontSize: 11,
              }}
            />
          )}

          {/* 折れ線グラフ本体 */}

          {series.map((item) => (
            <Line
              key={item.key}
              type="linear"
              dataKey={item.key}
              name={item.label}
              stroke={item.color}
              strokeWidth={2}
              dot={
                data.length <= 40
                  ? { r: 3 }
                  : false
              }
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      )}
    </MeasuredChart>
  )
}

// ============================================
// 8. ドーナツグラフ
// ============================================

interface DonutItem {
  name: string
  value: number
  color: string
}

export function AnalysisDonutChart({
  data,
}: {
  data: DonutItem[]
}) {
  const total =
    data.reduce(
      (sum, item) =>
        sum + item.value,
      0,
    )

  if (total === 0) {
    return <EmptyAnalysisChart />
  }

  return (
    <div className="analysis-donut-layout">
      <div
        className="analysis-donut-chart"
        style={{ height: 190 }}
      >
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={0}
          minHeight={0}
        >
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="57%"
              outerRadius="86%"
              stroke="none"
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {data.map((item) => (
                <Cell
                  key={item.name}
                  fill={item.color}
                />
              ))}
            </Pie>

            <Tooltip
              formatter={(value) =>
                `${value}回`
              }
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="analysis-donut-center">
          <strong>{total}</strong>
          <span>合計回数</span>
        </div>
      </div>

      <div className="analysis-donut-legend">
        {data.map((item) => (
          <div
            key={item.name}
            className="analysis-donut-row"
          >
            <i
              style={{
                background: item.color,
              }}
            />

            <span>{item.name}</span>

            <strong>
              {formatNumber(
                item.value / total * 100,
              )}%
            </strong>
          </div>
        ))}
      </div>
    </div>
  )
}

// ============================================
// 9. 箱ひげ図
// ============================================

interface BoxPlotItem {
  label: string
  color: string
  statistics: NumericStatistics
}

export function AnalysisBoxPlot({
  items,
}: {
  items: BoxPlotItem[]
}) {
  const valid =
    items.filter(
      (item) =>
        item.statistics.count > 0,
    )

  if (valid.length === 0) {
    return <EmptyAnalysisChart />
  }

  const minimum =
    Math.min(
      ...valid.map(
        (item) =>
          item.statistics.min ?? 0,
      ),
    )

  const maximum =
    Math.max(
      ...valid.map(
        (item) =>
          item.statistics.max ?? 0,
      ),
    )

  const lower =
    Math.floor(minimum / 10) * 10 - 5

  const upper =
    Math.ceil(maximum / 10) * 10 + 5

  const width = 340
  const left = 70
  const right = 325

  const rowHeight = 64

  const height =
    valid.length * rowHeight + 42

  function x(value: number) {
    return (
      left +
      (value - lower) /
        (upper - lower) *
        (right - left)
    )
  }

  return (
    <svg
      className="analysis-boxplot"
      viewBox={
        `0 0 ${width} ${height}`
      }
      role="img"
      aria-label="測定値の箱ひげ図"
    >
      {Array.from(
        { length: 5 },
        (_, index) => {
          const value =
            lower +
            (upper - lower) *
              index / 4

          const position =
            x(value)

          return (
            <g key={index}>
              <line
                x1={position}
                x2={position}
                y1={8}
                y2={height - 30}
                stroke="var(--color-border)"
                strokeDasharray="3 3"
              />

              <text
                x={position}
                y={height - 12}
                textAnchor="middle"
                fontSize={10}
                fill="var(--color-muted)"
              >
                {formatNumber(value, 0)}
              </text>
            </g>
          )
        },
      )}

      {valid.map((item, index) => {
        const stats =
          item.statistics

        const y =
          30 + index * rowHeight

        const min =
          x(stats.min ?? 0)

        const max =
          x(stats.max ?? 0)

        const q1 =
          x(stats.q1 ?? 0)

        const q3 =
          x(stats.q3 ?? 0)

        const median =
          x(stats.median ?? 0)

        return (
          <g key={item.label}>
            <text
              x={4}
              y={y + 4}
              fontSize={11}
              fill="var(--color-text)"
            >
              {item.label}
            </text>

            <line
              x1={min}
              x2={max}
              y1={y}
              y2={y}
              stroke={item.color}
              strokeWidth={2}
            />

            <line
              x1={min}
              x2={min}
              y1={y - 10}
              y2={y + 10}
              stroke={item.color}
              strokeWidth={2}
            />

            <line
              x1={max}
              x2={max}
              y1={y - 10}
              y2={y + 10}
              stroke={item.color}
              strokeWidth={2}
            />

            <rect
              x={q1}
              y={y - 15}
              width={
                Math.max(1, q3 - q1)
              }
              height={30}
              rx={3}
              fill={item.color}
              fillOpacity={0.2}
              stroke={item.color}
              strokeWidth={2}
            />

            <line
              x1={median}
              x2={median}
              y1={y - 15}
              y2={y + 15}
              stroke={item.color}
              strokeWidth={3}
            />

            <text
              x={median}
              y={y + 29}
              textAnchor="middle"
              fontSize={10}
              fill={item.color}
            >
              {
                formatNumber(
                  stats.median,
                )
              }
            </text>
          </g>
        )
      })}
    </svg>
  )
}