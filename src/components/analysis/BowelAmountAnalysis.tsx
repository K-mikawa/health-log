import { useState } from 'react'
import { BOWEL_AMOUNT_OPTIONS, BOWEL_AMOUNTS } from '../../types/health'
import type { BowelRecord } from '../../types/health'
import { summarizeBowelAmounts, summarizeBowelConditionAmounts } from '../../utils/bowelAmountStatistics'
import { getAggregationKey } from '../../utils/analysisStatistics'
import type { AnalysisAggregation } from '../../utils/analysisStatistics'
import { AnalysisBarChart, AnalysisChartPanel, AnalysisDonutChart } from './AnalysisCharts'

interface Props {
  records: BowelRecord[]
  weekStartsOn: 0 | 1
  detail?: boolean
}

const series = BOWEL_AMOUNT_OPTIONS.map(({ value, label }) => ({ key: value, label, color: BOWEL_AMOUNTS[value].color }))
const aggregations: { value: AnalysisAggregation; label: string }[] = [
  { value: 'day', label: '日別' }, { value: 'week', label: '週別' },
  { value: 'month', label: '月別' }, { value: 'year', label: '年別' },
]

export default function BowelAmountAnalysis({ records, weekStartsOn, detail = false }: Props) {
  const [aggregation, setAggregation] = useState<AnalysisAggregation>('week')
  const summary = summarizeBowelAmounts(records)
  if (!detail) {
    return (
      <section className="panel">
        <h3 className="analysis-section-title">お通じの量</h3>
        <table className="statistics-table">
          <thead><tr><th>量</th><th>回数</th><th>割合</th></tr></thead>
          <tbody>{summary.distribution.map(item => (
            <tr key={item.amount}><td>{item.label}</td><td>{item.count}回</td>
              <td>{summary.recordedCount ? `${item.percentage.toFixed(1)}%` : '--'}</td></tr>
          ))}</tbody>
        </table>
        <p className="muted-text">量の記録あり：{summary.recordedCount}回 ／ 未設定：{summary.unknownCount}回</p>
      </section>
    )
  }
  const groups = new Map<string, BowelRecord[]>()
  for (const record of records) {
    const key = getAggregationKey(record.date, aggregation, weekStartsOn)
    const group = groups.get(key) ?? []
    group.push(record)
    groups.set(key, group)
  }
  const trend = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([label, group]) => {
    const stats = summarizeBowelAmounts(group)
    return { label, small: stats.distribution[0].count, medium: stats.distribution[1].count,
      large: stats.distribution[2].count, known: stats.recordedCount }
  }).filter(item => item.known > 0)
  const percentages = trend.map(item => ({ label: item.label, small: item.small / item.known * 100,
    medium: item.medium / item.known * 100, large: item.large / item.known * 100 }))
  return (
    <>
      <AnalysisChartPanel title="排便量の割合" description="量を記録した排便のみを集計します。">
        <AnalysisDonutChart data={summary.distribution.map(item => ({ name: item.label, value: item.count, color: item.color }))} />
      </AnalysisChartPanel>
      <AnalysisChartPanel title="排便量の推移" description="量の記録がある期間のみ表示します。">
        <div className="bowel-amount-options" style={{ gridTemplateColumns: 'repeat(4,minmax(0,1fr))' }}>
          {aggregations.map(item => <button key={item.value} type="button" aria-pressed={aggregation === item.value}
            className={`option-button ${aggregation === item.value ? 'selected' : ''}`} onClick={() => setAggregation(item.value)}>{item.label}</button>)}
        </div>
        <AnalysisBarChart data={trend} series={series} stacked integerAxis unit="回" />
      </AnalysisChartPanel>
      <AnalysisChartPanel title="排便量の割合の推移">
        <AnalysisBarChart data={percentages} series={series} stacked percentage unit="%" />
      </AnalysisChartPanel>
      <AnalysisChartPanel title="お通じの状態と量の関係" description="状態ごとの量の内訳です。未設定は除外します。">
        <AnalysisBarChart data={summary.recordedCount ? summarizeBowelConditionAmounts(records) : []} series={series} stacked integerAxis unit="回" />
      </AnalysisChartPanel>
    </>
  )
}
