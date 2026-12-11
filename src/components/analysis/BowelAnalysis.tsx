import { Link } from 'react-router-dom'
import { BookOpen, ChevronRight } from 'lucide-react'
import BowelAmountAnalysis from './BowelAmountAnalysis'
import { getBowelAmountLabel } from '../../utils/bowelAmountStatistics'
import {
  useEffect,
  useMemo,
  useState,
} from 'react'

import {
  Smile,
  ChevronDown,
  ChevronUp,
  Clock,
} from 'lucide-react'

import {
  format,
  parseISO,
} from 'date-fns'

import {
  BOWEL_CONDITIONS,
} from '../../types/health'

import type {
  BowelRecord,
  BowelDailyStatus,
} from '../../types/health'

import BowelStamp from '../common/BowelStamp'

import {
  CONDITION_KEYS,
  formatNumber,
  formatElapsedTime,
  buildBowelDays,
  summarizeBowelAnalysis,
  buildHistogram,
  buildBowelTimeDistribution,
  buildBowelWeekdayDistribution,
  buildDailyBowelDistribution,
  buildBowelTrend,
} from '../../utils/analysisStatistics'

import type {
  AnalysisAggregation,
  BowelDay,
} from '../../utils/analysisStatistics'

import {
  AnalysisChartPanel,
  AnalysisBarChart,
  AnalysisLineChart,
  AnalysisDonutChart,
} from './AnalysisCharts'

import {
  ANALYSIS_COLORS,
} from './analysisColors'

// ============================================
// 1. 入力情報
// ============================================

interface Props {
  records: BowelRecord[]

  statuses: BowelDailyStatus[]

  latestRecord:
    | BowelRecord
    | null
    | undefined

  startDate: string | null
  endDate: string

  showDetail: boolean

  onToggleDetail: () => void

  weekStartsOn: 0 | 1
}

// ============================================
// 2. 長期推移の集計単位
// ============================================

const AGGREGATIONS = [
  { value: 'day', label: '日別' },
  { value: 'week', label: '週別' },
  { value: 'month', label: '月別' },
  { value: 'year', label: '年別' },
] as const

// ============================================
// 3. 統計表示
// ============================================

function ValueRow({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="analysis-value-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function StatCard({
  label,
  value,
  unit,
}: {
  label: string
  value: number
  unit: string
}) {
  return (
    <div className="analysis-stat-card">
      <span>{label}</span>

      <strong>
        {value}
        <small>{unit}</small>
      </strong>
    </div>
  )
}

// ============================================
// 4. 最終排便日時
// ============================================

function LatestBowelSummary({
  record,
}: {
  record:
    | BowelRecord
    | null
    | undefined
}) {
  const [now, setNow] =
    useState(() => new Date())

  useEffect(() => {
    function refresh() {
      setNow(new Date())
    }

    const timer =
      window.setInterval(
        refresh,
        30000,
      )

    window.addEventListener(
      'focus',
      refresh,
    )

    document.addEventListener(
      'visibilitychange',
      refresh,
    )

    return () => {
      window.clearInterval(timer)

      window.removeEventListener(
        'focus',
        refresh,
      )

      document.removeEventListener(
        'visibilitychange',
        refresh,
      )
    }
  }, [])

  return (
    <section className="panel">
      <div className="panel-heading">
        <Clock size={20} />
        <h3>最終排便</h3>
      </div>

      {record === null ? (
        <p className="muted-text">
          読み込み中...
        </p>
      ) : record === undefined ? (
        <p className="muted-text">
          排便記録はありません。
        </p>
      ) : (
        <div className="analysis-latest-bowel">
          <BowelStamp
            condition={record.condition}
                amount={record.amount}
                scaleAmount
            size={58}
          />

          <div>
            <span
              className="analysis-latest-condition"
              style={{
                color:
                  BOWEL_CONDITIONS[
                    record.condition
                  ].color,
              }}
            >
              {
                BOWEL_CONDITIONS[
                  record.condition
                ].label
              }
            </span>
            <p className="muted-text">量：{getBowelAmountLabel(record.amount)}</p>

            <p className="muted-text">
              {
                format(
                  parseISO(
                    record.occurredAt,
                  ),
                  'yyyy年M月d日 HH:mm',
                )
              }
            </p>

            <strong className="analysis-elapsed-time">
              {
                formatElapsedTime(
                  record.occurredAt,
                  now,
                )
              }前
            </strong>
          </div>
        </div>
      )}

      <p className="muted-text">
        集計期間に関係なく、全記録から
        最終排便日時を取得しています。
      </p>
    </section>
  )
}

// ============================================
// 5. お通じの詳細分析
// ============================================

function BowelDetails({
  records,
  days,
  summary,
  weekStartsOn,
}: {
  records: BowelRecord[]

  days: BowelDay[]

  summary: ReturnType<
    typeof summarizeBowelAnalysis
  >

  weekStartsOn: 0 | 1
}) {
  const [
    aggregation,
    setAggregation,
  ] = useState<AnalysisAggregation>(
    'week',
  )

  const [
    trendMode,
    setTrendMode,
  ] = useState<'count' | 'percentage'>(
    'count',
  )

  const donutData =
    summary.conditions.map(
      (item) => ({
        name:
          BOWEL_CONDITIONS[
            item.condition
          ].label,

        value: item.count,

        color:
          BOWEL_CONDITIONS[
            item.condition
          ].color,
      }),
    )

  const intervalHistogram =
    useMemo(
      () =>
        buildHistogram(
          summary.intervals.intervals,
          12,
        ),
      [summary.intervals.intervals],
    )

  const timeDistribution =
    useMemo(
      () =>
        buildBowelTimeDistribution(
          records,
        ),
      [records],
    )

  const weekdayDistribution =
    useMemo(
      () =>
        buildBowelWeekdayDistribution(
          days,
          weekStartsOn,
        ),
      [days, weekStartsOn],
    )

  const dailyDistribution =
    useMemo(
      () =>
        buildDailyBowelDistribution(
          days,
        ),
      [days],
    )

  const trend =
    useMemo(
      () =>
        buildBowelTrend(
          records,
          days,
          aggregation,
          weekStartsOn,
        ),
      [
        records,
        days,
        aggregation,
        weekStartsOn,
      ],
    )

  const intervalStats =
    summary.intervals.statistics

  return (
    <>
      {/* 詳細統計 */}

      <section className="panel">
        <h3 className="analysis-section-title">
          排便頻度の詳細統計
        </h3>

        <ValueRow
          label="中央値"
          value={
            formatNumber(
              summary.daily.median,
              2,
            ) + '回'
          }
        />

        <ValueRow
          label="標準偏差"
          value={
            formatNumber(
              summary.daily.sd,
              2,
            ) + '回'
          }
        />

        <ValueRow
          label="分散"
          value={
            formatNumber(
              summary.daily.variance,
              2,
            ) + ' 回²'
          }
        />

        <ValueRow
          label="1週間換算の排便回数"
          value={
            formatNumber(
              summary.weeklyEquivalent,
              2,
            ) + '回'
          }
        />

        <ValueRow
          label="排便があった日の割合"
          value={
            formatNumber(
              summary.bowelDayRate,
            ) + '%'
          }
        />

        <ValueRow
          label="排便状態の記録率"
          value={
            formatNumber(
              summary.recordingRate,
            ) + '%'
          }
        />

        <p className="muted-text">
          排便頻度の計算には記録済みの日のみを
          使用しています。記録率の分母は
          集計期間の全日数です。
        </p>
      </section>

      {/* 状態別ドーナツグラフ */}

      <AnalysisChartPanel
        title="お通じの状態別割合"
      >
        <AnalysisDonutChart
          data={donutData}
        />
      </AnalysisChartPanel>

      {/* 連続排便日数 */}

      <section className="panel">
        <h3 className="analysis-section-title">
          連続排便日数
        </h3>

        <div className="analysis-stat-grid">
          <StatCard
            label="最長連続排便"
            value={
              summary.streaks.longestOccurred
            }
            unit="日"
          />

          <StatCard
            label="最長連続排便なし"
            value={
              summary.streaks.longestNone
            }
            unit="日"
          />
        </div>

        <p className="muted-text">
          未記録の日がある場合は連続日数を
          リセットします。
          選択期間内での最長日数です。
        </p>
      </section>

      {/* 排便間隔 */}

      <AnalysisChartPanel
        title="排便間隔の分析"
        description="連続する排便記録の時刻差を時間単位で計算します。"
      >
        <ValueRow
          label="平均排便間隔"
          value={
            formatNumber(
              intervalStats.mean,
            ) + '時間'
          }
        />

        <ValueRow
          label="最大排便間隔"
          value={
            formatNumber(
              intervalStats.max,
            ) + '時間'
          }
        />

        <ValueRow
          label="最小排便間隔"
          value={
            formatNumber(
              intervalStats.min,
            ) + '時間'
          }
        />

        <ValueRow
          label="中央値"
          value={
            formatNumber(
              intervalStats.median,
            ) + '時間'
          }
        />

        <ValueRow
          label="有効な排便間隔"
          value={
            `${intervalStats.count}件`
          }
        />

        <ValueRow
          label="未記録による除外"
          value={
            `${summary.intervals.excludedCount}件`
          }
        />

        <AnalysisBarChart
          data={intervalHistogram}
          series={[
            {
              key: 'count',
              label: '排便間隔の件数',
              color: ANALYSIS_COLORS.primary,
            },
          ]}
          integerAxis
          unit="件"
        />

        <p className="muted-text">
          横軸は時間です。
          区間は下限以上、上限未満です。
          途中に未記録日がある排便間隔は
          集計対象外とします。
        </p>
      </AnalysisChartPanel>

      {/* 時間帯別 */}

      <AnalysisChartPanel
        title="時間帯別の排便頻度"
        description="1日を3時間ごとの8区間に分けて集計します。"
      >
        <AnalysisBarChart
          data={timeDistribution}
          series={[
            {
              key: 'count',
              label: '排便回数',
              color: ANALYSIS_COLORS.primary,
            },
          ]}
          integerAxis
          unit="回"
        />
      </AnalysisChartPanel>

      {/* 曜日別 */}

      <AnalysisChartPanel
        title="曜日別の平均排便回数"
        description="各曜日の合計排便回数を、その曜日の記録済み日数で割って計算します。"
      >
        <AnalysisBarChart
          data={weekdayDistribution}
          series={[
            {
              key: 'average',
              label: '平均排便回数',
              color: ANALYSIS_COLORS.primary,
            },
          ]}
          unit="回/日"
        />

        <table className="statistics-table">
          <thead>
            <tr>
              <th>曜日</th>
              <th>記録日数</th>
              <th>平均排便回数</th>
            </tr>
          </thead>

          <tbody>
            {weekdayDistribution.map(
              (item) => (
                <tr key={item.label}>
                  <td>{item.label}</td>

                  <td>{item.count}日</td>

                  <td>
                    {
                      formatNumber(
                        item.average,
                        2,
                      )
                    }
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </AnalysisChartPanel>

      {/* 1日の排便回数分布 */}

      <AnalysisChartPanel
        title="1日の排便回数の分布"
        description="0回、1回、2回など、それぞれの日数を表示します。未記録日は除外します。"
      >
        <AnalysisBarChart
          data={dailyDistribution}
          series={[
            {
              key: 'count',
              label: '日数',
              color: ANALYSIS_COLORS.primary,
            },
          ]}
          integerAxis
          unit="日"
        />
      </AnalysisChartPanel>

      {/* 長期推移 */}

      <AnalysisChartPanel
        title="お通じの長期推移"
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
            aria-pressed={
              trendMode === 'count'
            }
            className={
              trendMode === 'count'
                ? 'segment-button selected'
                : 'segment-button'
            }
            onClick={() =>
              setTrendMode('count')
            }
          >
            状態別回数
          </button>

          <button
            type="button"
            aria-pressed={
              trendMode === 'percentage'
            }
            className={
              trendMode === 'percentage'
                ? 'segment-button selected'
                : 'segment-button'
            }
            onClick={() =>
              setTrendMode('percentage')
            }
          >
            状態別割合
          </button>
        </div>

        <AnalysisBarChart
          data={trend}
          series={
            CONDITION_KEYS.map(
              (condition) => ({
                key:
                  trendMode === 'count'
                    ? condition
                    : `${condition}Percentage`,

                label:
                  BOWEL_CONDITIONS[
                    condition
                  ].label,

                color:
                  BOWEL_CONDITIONS[
                    condition
                  ].color,
              }),
            )
          }
          stacked
          percentage={
            trendMode === 'percentage'
          }
          integerAxis={
            trendMode === 'count'
          }
          unit={
            trendMode === 'count'
              ? '回'
              : '%'
          }
          height={280}
        />

        <p className="muted-text">
          排便記録がない区間では
          状態別割合を表示しません。
        </p>

        <h4 className="analysis-subtitle">
          1日平均排便回数の推移
        </h4>

        <AnalysisLineChart
          data={trend}
          series={[
            {
              key: 'average',
              label: '平均排便回数',
              color: ANALYSIS_COLORS.primary,
            },
          ]}
          unit="回/日"
        />

        <h4 className="analysis-subtitle">
          記録状況の推移
        </h4>

        <AnalysisBarChart
          data={trend}
          series={[
            {
              key: 'recordedDays',
              label: '記録済み',
              color: ANALYSIS_COLORS.primary,
            },
            {
              key: 'unrecordedDays',
              label: '未記録',
              color: '#b8c2cc',
            },
          ]}
          stacked
          integerAxis
          unit="日"
          height={200}
        />
      </AnalysisChartPanel>
    </>
  )
}

// ============================================
// 6. お通じ分析画面
// ============================================

export default function BowelAnalysis({
  records,
  statuses,
  latestRecord,
  startDate,
  endDate,
  showDetail,
  onToggleDetail,
  weekStartsOn,
}: Props) {
  const days =
    useMemo(
      () =>
        buildBowelDays(
          records,
          statuses,
          startDate,
          endDate,
        ),
      [
        records,
        statuses,
        startDate,
        endDate,
      ],
    )

  const summary =
    useMemo(
      () =>
        summarizeBowelAnalysis(
          records,
          days,
        ),
      [records, days],
    )

  return (
    <>
      <section className="panel">
        <div className="panel-heading">
          <Smile size={21} />
          <h3>お通じの基本統計</h3>
        </div>

        <div className="analysis-stat-grid">
          <StatCard
            label="合計排便回数"
            value={summary.total}
            unit="回"
          />

          <StatCard
            label="排便日数"
            value={summary.occurredDays}
            unit="日"
          />

          <StatCard
            label="排便なしの日数"
            value={summary.noBowelDays}
            unit="日"
          />

          <StatCard
            label="未記録の日数"
            value={summary.unrecordedDays}
            unit="日"
          />
        </div>

        <ValueRow
          label="1日平均排便回数"
          value={
            formatNumber(
              summary.daily.mean,
              2,
            ) + '回'
          }
        />

        <ValueRow
          label="1日の最大排便回数"
          value={
            formatNumber(
              summary.daily.max,
              0,
            ) + '回'
          }
        />

        <ValueRow
          label="1日の最小排便回数"
          value={
            formatNumber(
              summary.daily.min,
              0,
            ) + '回'
          }
        />

        <p className="muted-text">
          {summary.totalDays}日間のうち、
          {summary.recordedDays}日間の
          排便状態が記録されています。
        </p>

        <div className="analysis-divider" />

        <h4 className="analysis-subtitle">
          状態別の記録
        </h4>

        <div className="analysis-condition-list">
          {summary.conditions.map(
            (item) => {
              const information =
                BOWEL_CONDITIONS[
                  item.condition
                ]

              return (
                <div
                  key={item.condition}
                  className="analysis-condition-row"
                >
                  <BowelStamp
                    condition={item.condition}
                    size={38}
                  />

                  <span
                    className="analysis-condition-label"
                    style={{
                      color: information.color,
                    }}
                  >
                    {information.label}
                  </span>

                  <div className="analysis-condition-track">
                    <div
                      style={{
                        background:
                          information.color,

                        width:
                          `${item.percentage ?? 0}%`,
                      }}
                    />
                  </div>

                  <span className="analysis-condition-count">
                    {item.count}回
                  </span>

                  <strong className="analysis-condition-percentage">
                    {
                      formatNumber(
                        item.percentage,
                      )
                    }%
                  </strong>
                </div>
              )
            },
          )}
        </div>
      </section>

      <BowelAmountAnalysis records={records} weekStartsOn={weekStartsOn} />

      <LatestBowelSummary
        record={latestRecord}
      />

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
      <Link className="analysis-detail-guide-link" to="/settings/usage?topic=bowel">
        <BookOpen size={15} aria-hidden="true" />
        グラフの見方
        <ChevronRight size={14} aria-hidden="true" />
      </Link>

      {showDetail && (
        <>
        <BowelDetails
          records={records}
          days={days}
          summary={summary}
          weekStartsOn={weekStartsOn}
        />
        <BowelAmountAnalysis records={records} weekStartsOn={weekStartsOn} detail />
        </>
      )}
    </>
  )
}