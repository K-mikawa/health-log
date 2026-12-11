import { Link } from 'react-router-dom'
import { BookOpen, ChevronRight } from 'lucide-react'
import {
  useMemo,
  useState,
} from 'react'

import {
  HeartPulse,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'

import type {
  BloodPressureRecord,
} from '../../types/health'

import {
  formatNumber,
  buildBloodPressureSamples,
  summarizeAnalysisBloodPressure,
  compareMorningNight,
  calculateThresholdRates,
  buildHistogram,
  buildBloodPressureTrend,
} from '../../utils/analysisStatistics'

import type {
  AnalysisAggregation,
  AnalysisWeight,
  AnalysisTiming,
  BloodPressureMetric,
  NumericStatistics,
} from '../../utils/analysisStatistics'

import {
  AnalysisChartPanel,
  AnalysisBarChart,
  AnalysisLineChart,
  AnalysisBoxPlot,
} from './AnalysisCharts'

import {
  ANALYSIS_COLORS,
} from './analysisColors'



// ============================================
// 1. 入力情報
// ============================================

interface Props {
  records: BloodPressureRecord[]

  showDetail: boolean

  onToggleDetail: () => void

  systolicThreshold: number
  diastolicThreshold: number

  weekStartsOn: 0 | 1
}

const METRICS = [
  {
    key: 'systolic',
    label: '最高血圧',
    color: ANALYSIS_COLORS.systolic,
  },
  {
    key: 'diastolic',
    label: '最低血圧',
    color: ANALYSIS_COLORS.diastolic,
  },
  {
    key: 'pulse',
    label: '脈拍',
    color: ANALYSIS_COLORS.pulse,
  },
] as const

const AGGREGATIONS = [
  { value: 'day', label: '日別' },
  { value: 'week', label: '週別' },
  { value: 'month', label: '月別' },
  { value: 'year', label: '年別' },
] as const

// ============================================
// 2. 基本・詳細統計テーブル
// ============================================

type StatisticsKey =
  | 'mean'
  | 'max'
  | 'min'
  | 'median'
  | 'variance'
  | 'sd'
  | 'cv'
  | 'q1'
  | 'q3'

function StatisticsTable({
  summary,
  detailed,
}: {
  summary: ReturnType<
    typeof summarizeAnalysisBloodPressure
  >

  detailed: boolean
}) {
  const rows: {
    key: StatisticsKey
    label: string
    digits: number
  }[] = detailed
    ? [
        {
          key: 'median',
          label: '中央値',
          digits: 1,
        },
        {
          key: 'sd',
          label: '標準偏差',
          digits: 2,
        },
        {
          key: 'variance',
          label: '分散',
          digits: 2,
        },
        {
          key: 'cv',
          label: '変動係数 (%)',
          digits: 2,
        },
        {
          key: 'q1',
          label: '第1四分位',
          digits: 1,
        },
        {
          key: 'q3',
          label: '第3四分位',
          digits: 1,
        },
      ]
    : [
        {
          key: 'mean',
          label: '平均値',
          digits: 1,
        },
        {
          key: 'max',
          label: '最大値',
          digits: 1,
        },
        {
          key: 'min',
          label: '最小値',
          digits: 1,
        },
      ]

  return (
    <div className="analysis-table-wrapper">
      <table className="statistics-table analysis-statistics-table">
        <thead>
          <tr>
            <th>統計項目</th>

            {METRICS.map((metric) => (
              <th
                key={metric.key}
                style={{
                  color: metric.color,
                }}
              >
                {metric.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <td>{row.label}</td>

              {METRICS.map((metric) => (
                <td key={metric.key}>
                  {
                    formatNumber(
                      summary[metric.key][row.key],
                      row.digits,
                    )
                  }
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ============================================
// 3. 基準値以上の割合
// ============================================

function ThresholdRow({
  label,
  count,
  total,
  rate,
  color,
}: {
  label: string
  count: number
  total: number
  rate: number | null
  color: string
}) {
  return (
    <div className="analysis-rate-item">
      <div className="analysis-value-row">
        <span>{label}</span>

        <strong>
          {formatNumber(rate)}%
        </strong>
      </div>

      <div className="analysis-rate-track">
        <div
          style={{
            width: `${rate ?? 0}%`,
            background: color,
          }}
        />
      </div>

      <p className="muted-text">
        {total}回中 {count}回
      </p>
    </div>
  )
}

// ============================================
// 4. 詳細分析
// ============================================

function BloodPressureDetails({
  records,
  allRecords,
  weight,
  systolicThreshold,
  diastolicThreshold,
  weekStartsOn,
}: {
  records: BloodPressureRecord[]

  allRecords: BloodPressureRecord[]

  weight: AnalysisWeight

  systolicThreshold: number
  diastolicThreshold: number

  weekStartsOn: 0 | 1
}) {
  const [
    histogramMetric,
    setHistogramMetric,
  ] = useState<BloodPressureMetric>(
    'systolic',
  )

  const [
    aggregation,
    setAggregation,
  ] = useState<AnalysisAggregation>(
    'week',
  )

  const [
    trendMode,
    setTrendMode,
  ] = useState<'mean' | 'sd'>(
    'mean',
  )

  const samples =
    useMemo(
      () =>
        buildBloodPressureSamples(
          records,
          weight,
        ),
      [records, weight],
    )

  const summary =
    useMemo(
      () =>
        summarizeAnalysisBloodPressure(
          samples,
        ),
      [samples],
    )

  const comparison =
    useMemo(
      () =>
        compareMorningNight(
          allRecords,
          weight,
        ),
      [allRecords, weight],
    )

  const thresholds =
    useMemo(
      () =>
        calculateThresholdRates(
          records,
          systolicThreshold,
          diastolicThreshold,
        ),
      [
        records,
        systolicThreshold,
        diastolicThreshold,
      ],
    )

  const histogram =
    useMemo(
      () =>
        buildHistogram(
          samples.map(
            (sample) =>
              sample[histogramMetric],
          ),
          5,
        ),
      [samples, histogramMetric],
    )

  const trend =
    useMemo(
      () =>
        buildBloodPressureTrend(
          samples,
          aggregation,
          weekStartsOn,
        ),
      [
        samples,
        aggregation,
        weekStartsOn,
      ],
    )

  const histogramColor =
    histogramMetric === 'pulsePressure'
      ? ANALYSIS_COLORS.purple
      : ANALYSIS_COLORS[histogramMetric]

  const pulsePressureRows: {
    label: string
    key: keyof NumericStatistics
  }[] = [
    { label: '平均値', key: 'mean' },
    { label: '最大値', key: 'max' },
    { label: '最小値', key: 'min' },
    { label: '中央値', key: 'median' },
    { label: '標準偏差', key: 'sd' },
  ]

  return (
    <>
      {/* 詳細統計 */}

      <section className="panel">
        <h3 className="analysis-section-title">
          血圧・脈拍の詳細統計
        </h3>

        <StatisticsTable
          summary={summary}
          detailed
        />

        <p className="muted-text">
          標準偏差は母標準偏差を使用しています。
          脈拍の未入力データは除外します。
        </p>
      </section>

      {/* 脈圧 */}

      <section className="panel">
        <h3 className="analysis-section-title">
          脈圧の統計
        </h3>

        {pulsePressureRows.map(
          (row) => (
            <div
              key={row.key}
              className="analysis-value-row"
            >
              <span>{row.label}</span>

              <strong>
                {
                  formatNumber(
                    summary.pulsePressure[
                      row.key
                    ],
                    row.key === 'sd'
                      ? 2
                      : 1,
                  )
                } mmHg
              </strong>
            </div>
          ),
        )}

        <p className="muted-text">
          脈圧 = 最高血圧 − 最低血圧
        </p>
      </section>

      {/* 朝晩の比較 */}

      <AnalysisChartPanel
        title="朝・夜の平均値比較"
        description="選択期間内の朝と夜の全記録を比較します。上部の時間帯フィルターには依存しません。"
      >
        <AnalysisBarChart
          data={comparison}
          series={[
            {
              key: 'systolic',
              label: '最高血圧',
              color: ANALYSIS_COLORS.systolic,
            },
            {
              key: 'diastolic',
              label: '最低血圧',
              color: ANALYSIS_COLORS.diastolic,
            },
          ]}
          unit=" mmHg"
        />

        <table className="statistics-table">
          <thead>
            <tr>
              <th>時間帯</th>
              <th>測定回数</th>
              <th>最高血圧</th>
              <th>最低血圧</th>
              <th>脈拍</th>
            </tr>
          </thead>

          <tbody>
            {comparison.map((item) => (
              <tr key={item.label}>
                <td>{item.label}</td>

                <td>{item.count}</td>

                <td>
                  {formatNumber(item.systolic)}
                </td>

                <td>
                  {formatNumber(item.diastolic)}
                </td>

                <td>
                  {formatNumber(item.pulse)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </AnalysisChartPanel>

      {/* ヒストグラム */}

      <AnalysisChartPanel
        title="測定値のヒストグラム"
        description="各範囲に含まれる集計データの数を表示します。"
      >
        <div className="analysis-option-grid">
          {[
            ...METRICS,
            {
              key: 'pulsePressure',
              label: '脈圧',
            },
          ].map((metric) => (
            <button
              key={metric.key}
              type="button"
              aria-pressed={
                histogramMetric === metric.key
              }
              className={
                histogramMetric === metric.key
                  ? 'period-button selected'
                  : 'period-button'
              }
              onClick={() =>
                setHistogramMetric(
                  metric.key as BloodPressureMetric,
                )
              }
            >
              {metric.label}
            </button>
          ))}
        </div>

        <AnalysisBarChart
          data={histogram}
          series={[
            {
              key: 'count',
              label: 'データ数',
              color: histogramColor,
            },
          ]}
          integerAxis
          unit={
            weight === 'daily'
              ? '日'
              : '回'
          }
        />

        <p className="muted-text">
          横軸の各区間は下限以上、上限未満です。
          基本の区間幅は5です。
        </p>
      </AnalysisChartPanel>

      {/* 箱ひげ図 */}

      <AnalysisChartPanel
        title="血圧の箱ひげ図"
        description="最小値・第1四分位・中央値・第3四分位・最大値を表示します。"
      >
        <AnalysisBoxPlot
          items={[
            {
              label: '最高血圧',
              color: ANALYSIS_COLORS.systolic,
              statistics: summary.systolic,
            },
            {
              label: '最低血圧',
              color: ANALYSIS_COLORS.diastolic,
              statistics: summary.diastolic,
            },
          ]}
        />
      </AnalysisChartPanel>

      <AnalysisChartPanel
        title="脈拍・脈圧の箱ひげ図"
      >
        <AnalysisBoxPlot
          items={[
            {
              label: '脈拍',
              color: ANALYSIS_COLORS.pulse,
              statistics: summary.pulse,
            },
            {
              label: '脈圧',
              color: ANALYSIS_COLORS.purple,
              statistics: summary.pulsePressure,
            },
          ]}
        />

        <p className="muted-text">
          脈拍の単位はbpm、脈圧はmmHgです。
          横軸は数値の比較用です。
        </p>
      </AnalysisChartPanel>

      {/* 基準値以上の割合 */}

      <section className="panel">
        <h3 className="analysis-section-title">
          基準値以上の測定割合
        </h3>

        <div className="analysis-note">
          設定基準値：
          {systolicThreshold} /
          {diastolicThreshold} mmHg
        </div>

        <ThresholdRow
          label="最高血圧"
          count={thresholds.systolicCount}
          total={thresholds.count}
          rate={thresholds.systolicRate}
          color={ANALYSIS_COLORS.systolic}
        />

        <ThresholdRow
          label="最低血圧"
          count={thresholds.diastolicCount}
          total={thresholds.count}
          rate={thresholds.diastolicRate}
          color={ANALYSIS_COLORS.diastolic}
        />

        <ThresholdRow
          label="いずれかが基準値以上"
          count={thresholds.eitherCount}
          total={thresholds.count}
          rate={thresholds.eitherRate}
          color={ANALYSIS_COLORS.purple}
        />

        <p className="muted-text">
          この割合は個々の測定値を基準に計算します。
          医学的な診断を行うものではありません。
        </p>
      </section>

      {/* 長期推移 */}

      <AnalysisChartPanel
        title="血圧・脈拍の長期推移"
      >
        <div className="analysis-option-grid">
          {AGGREGATIONS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={
                aggregation === item.value
              }
              className={
                aggregation === item.value
                  ? 'period-button selected'
                  : 'period-button'
              }
              onClick={() =>
                setAggregation(item.value)
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="segmented-control">
          <button
            type="button"
            className={
              trendMode === 'mean'
                ? 'segment-button selected'
                : 'segment-button'
            }
            aria-pressed={
              trendMode === 'mean'
            }
            onClick={() =>
              setTrendMode('mean')
            }
          >
            平均値
          </button>

          <button
            type="button"
            className={
              trendMode === 'sd'
                ? 'segment-button selected'
                : 'segment-button'
            }
            aria-pressed={
              trendMode === 'sd'
            }
            onClick={() =>
              setTrendMode('sd')
            }
          >
            標準偏差
          </button>
        </div>

        <h4 className="analysis-subtitle">
          血圧（mmHg）
        </h4>

        <AnalysisLineChart
          data={trend}
          series={[
            {
              key:
                trendMode === 'mean'
                  ? 'systolic'
                  : 'systolicSD',

              label: '最高血圧',

              color:
                ANALYSIS_COLORS.systolic,
            },
            {
              key:
                trendMode === 'mean'
                  ? 'diastolic'
                  : 'diastolicSD',

              label: '最低血圧',

              color:
                ANALYSIS_COLORS.diastolic,
            },
          ]}
          unit=" mmHg"
        />

        <h4 className="analysis-subtitle">
          脈拍（bpm）
        </h4>

        <AnalysisLineChart
          data={trend}
          series={[
            {
              key:
                trendMode === 'mean'
                  ? 'pulse'
                  : 'pulseSD',

              label: '脈拍',

              color:
                ANALYSIS_COLORS.pulse,
            },
          ]}
          unit=" bpm"
          height={200}
        />

        <p className="muted-text">
          選択期間内に記録がある集計区間を表示します。
          週別の日付は週の開始日です。
        </p>
      </AnalysisChartPanel>
    </>
  )
}

// ============================================
// 5. 血圧分析画面
// ============================================

export default function BloodPressureAnalysis({
  records,
  showDetail,
  onToggleDetail,
  systolicThreshold,
  diastolicThreshold,
  weekStartsOn,
}: Props) {
  const [
    timing,
    setTiming,
  ] = useState<AnalysisTiming>(
    'all',
  )

  const [
    weight,
    setWeight,
  ] = useState<AnalysisWeight>(
    'measurement',
  )

  const filtered =
    useMemo(
      () =>
        timing === 'all'
          ? records
          : records.filter(
              (record) =>
                record.timing === timing,
            ),
      [records, timing],
    )

  const samples =
    useMemo(
      () =>
        buildBloodPressureSamples(
          filtered,
          weight,
        ),
      [filtered, weight],
    )

  const summary =
    useMemo(
      () =>
        summarizeAnalysisBloodPressure(
          samples,
        ),
      [samples],
    )

  const measurementDays =
    new Set(
      filtered.map(
        (record) => record.date,
      ),
    ).size

  const pulseCount =
    filtered.filter(
      (record) =>
        record.pulse !== null,
    ).length

  return (
    <>
      <section className="panel">
        <h3 className="analysis-section-title">
          集計条件
        </h3>

        <div className="segmented-control analysis-three-options">
          {[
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
          ].map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={
                timing === item.value
              }
              className={
                timing === item.value
                  ? 'segment-button selected'
                  : 'segment-button'
              }
              onClick={() =>
                setTiming(
                  item.value as AnalysisTiming,
                )
              }
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="segmented-control">
          <button
            type="button"
            aria-pressed={
              weight === 'measurement'
            }
            className={
              weight === 'measurement'
                ? 'segment-button selected'
                : 'segment-button'
            }
            onClick={() =>
              setWeight('measurement')
            }
          >
            測定値基準
          </button>

          <button
            type="button"
            aria-pressed={
              weight === 'daily'
            }
            className={
              weight === 'daily'
                ? 'segment-button selected'
                : 'segment-button'
            }
            onClick={() =>
              setWeight('daily')
            }
          >
            日平均基準
          </button>
        </div>

        <p className="muted-text">
          {weight === 'measurement'
            ? 'すべての測定値を同じ重みで集計します。'
            : '日ごとの平均値を同じ重みで集計します。'}
        </p>
      </section>

      <section className="panel">
        <div className="panel-heading">
          <HeartPulse size={21} />
          <h3>血圧の基本統計</h3>
        </div>

        <StatisticsTable
          summary={summary}
          detailed={false}
        />

        <p className="muted-text">
          血圧：mmHg　脈拍：bpm
        </p>

        <div className="analysis-stat-grid">
          <div className="analysis-stat-card">
            <span>測定回数</span>

            <strong>
              {filtered.length}
              <small>回</small>
            </strong>
          </div>

          <div className="analysis-stat-card">
            <span>測定日数</span>

            <strong>
              {measurementDays}
              <small>日</small>
            </strong>
          </div>
        </div>

        <p className="muted-text">
          脈拍入力：{pulseCount}件
          ／ {filtered.length}件
        </p>

        <button
          type="button"
          className="secondary-button"
          aria-expanded={showDetail}
          onClick={onToggleDetail}
        >
          {showDetail
            ? '詳細分析を閉じる'
            : '詳細分析を表示'}

          {showDetail
            ? <ChevronUp size={20} />
            : <ChevronDown size={20} />}
        </button>
      <Link className="analysis-detail-guide-link" to="/settings/guide?topic=bloodPressure">
        <BookOpen size={15} aria-hidden="true" />
        グラフの見方
        <ChevronRight size={14} aria-hidden="true" />
      </Link>
      </section>

      {showDetail && (
        <BloodPressureDetails
          records={filtered}
          allRecords={records}
          weight={weight}
          systolicThreshold={
            systolicThreshold
          }
          diastolicThreshold={
            diastolicThreshold
          }
          weekStartsOn={weekStartsOn}
        />
      )}
    </>
  )
}