import { Link, useSearchParams } from 'react-router-dom'
import {
  useState,
} from 'react'

import {
  HeartPulse,
  Smile,
  CalendarDays,
  BookOpen,
} from 'lucide-react'

import {
  format,
  parseISO,
} from 'date-fns'

import {
  PERIOD_OPTIONS,
} from '../types/health'

import type {
  Period,
} from '../types/health'

import {
  useCurrentDate,
  useAppSettings,
  useBloodPressureByPeriod,
  useBowelRecordsByPeriod,
  useBowelDayStatusesByPeriod,
  useLatestBowelRecord,
} from '../hooks/useHealthData'

import {
  getPeriodRange,
} from '../utils/dateUtils'

import BloodPressureAnalysis from '../components/analysis/BloodPressureAnalysis'

import BowelAnalysis from '../components/analysis/BowelAnalysis'

import '../styles/analysis.css'

// ============================================
// 1. 型定義
// ============================================

type AnalysisType =
  | 'bloodPressure'
  | 'bowel'

// ============================================
// 2. 分析画面本体
// ============================================

export default function AnalysisPage() {
  const [params] = useSearchParams()
  const initialType = params.get('type') === 'bowel' ? 'bowel' : 'bloodPressure'
  const initialDetail = params.get('detail') === 'true'
  const settings =
    useAppSettings()

  const today =
    useCurrentDate()

  const [
    analysisType,
    setAnalysisType,
  ] = useState<AnalysisType>(
    initialType,
  )

  const [
    selectedPeriod,
    setSelectedPeriod,
  ] = useState<Period | null>(
    null,
  )

  const [
    showBloodPressureDetail,
    setShowBloodPressureDetail,
  ] = useState(initialDetail && initialType === 'bloodPressure')

  const [
    showBowelDetail,
    setShowBowelDetail,
  ] = useState(initialDetail && initialType === 'bowel')

  // ==========================================
  // 3. 集計期間
  // ==========================================

  const period =
    selectedPeriod ??
    settings?.defaultPeriod ??
    '30'

  const range =
    getPeriodRange(
      period,
      parseISO(`${today}T12:00:00`),
    )

  // ==========================================
  // 4. データベースから記録を取得
  // ==========================================

  const bloodPressureRecords =
    useBloodPressureByPeriod(period)

  const bowelRecords =
    useBowelRecordsByPeriod(period)

  const bowelStatuses =
    useBowelDayStatusesByPeriod(period)

  const latestBowelRecord =
    useLatestBowelRecord()

  // ==========================================
  // 5. 期間変更時の表示データを制限
  // ==========================================

  function isInRange(
    date: string,
  ) {
    return (
      date <= range.endDate &&
      (
        range.startDate === null ||
        date >= range.startDate
      )
    )
  }

  const filteredBloodPressure =
    (bloodPressureRecords ?? [])
      .filter(
        (record) =>
          isInRange(record.date),
      )

  const filteredBowel =
    (bowelRecords ?? [])
      .filter(
        (record) =>
          isInRange(record.date),
      )

  const filteredStatuses =
    (bowelStatuses ?? [])
      .filter(
        (status) =>
          isInRange(status.date),
      )

  // ==========================================
  // 6. 集計期間の表示
  // ==========================================

  const startLabel =
    range.startDate
      ? format(
          parseISO(range.startDate),
          'yyyy/MM/dd',
        )
      : '最初の記録'

  const endLabel =
    format(
      parseISO(range.endDate),
      'yyyy/MM/dd',
    )

  const isBloodPressure =
    analysisType === 'bloodPressure'

  const isLoading =
    settings === undefined ||
    (
      isBloodPressure
        ? bloodPressureRecords === undefined
        : bowelRecords === undefined ||
          bowelStatuses === undefined
    )

  // ==========================================
  // 7. 画面表示
  // ==========================================

  return (
    <div className="page-container analysis-page">
      {/* ページ見出し */}

      <div className="page-heading">
        <div className="analysis-guide-heading"><h2>分析</h2><Link className="analysis-guide-link" to={`/settings/guide?topic=${analysisType}`}><BookOpen size={17} />グラフの見方</Link></div>

        <p>
          健康記録の統計と傾向を確認
        </p>
      </div>

      {/* 血圧・お通じの切り替え */}

      <div className="segmented-control">
        <button
          type="button"
          className={
            isBloodPressure
              ? 'segment-button selected'
              : 'segment-button'
          }
          aria-pressed={isBloodPressure}
          onClick={() =>
            setAnalysisType(
              'bloodPressure',
            )
          }
        >
          <HeartPulse size={19} />
          血圧
        </button>

        <button
          type="button"
          className={
            !isBloodPressure
              ? 'segment-button selected'
              : 'segment-button'
          }
          aria-pressed={!isBloodPressure}
          onClick={() =>
            setAnalysisType('bowel')
          }
        >
          <Smile size={19} />
          お通じ
        </button>
      </div>

      {/* 集計期間 */}

      <section className="panel">
        <div className="panel-heading">
          <CalendarDays size={20} />

          <h3>集計期間</h3>
        </div>

        <div className="period-selector">
          {PERIOD_OPTIONS.map(
            (option) => (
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
                  setSelectedPeriod(
                    option.value,
                  )
                }
              >
                {option.label}
              </button>
            ),
          )}
        </div>

        <p className="analysis-date-range">
          {startLabel} ～ {endLabel}
        </p>
      </section>

      {/* =====================================
          分析内容
          選択中の分析画面のみ描画する
          ===================================== */}

      {isLoading ? (
        <section className="panel">
          <p
            className="muted-text"
            role="status"
          >
            分析データを読み込み中...
          </p>
        </section>
      ) : isBloodPressure ? (
        <div className="analysis-content">
          <BloodPressureAnalysis
            records={filteredBloodPressure}

            showDetail={
              showBloodPressureDetail
            }

            onToggleDetail={() =>
              setShowBloodPressureDetail(
                (previous) => !previous,
              )
            }

            systolicThreshold={
              settings?.systolicThreshold ??
              135
            }

            diastolicThreshold={
              settings?.diastolicThreshold ??
              85
            }

            weekStartsOn={
              settings?.weekStartsOn ?? 0
            }
          />
        </div>
      ) : (
        <div className="analysis-content">
          <BowelAnalysis
            records={filteredBowel}

            statuses={filteredStatuses}

            latestRecord={
              latestBowelRecord
            }

            startDate={range.startDate}
            endDate={range.endDate}

            showDetail={showBowelDetail}

            onToggleDetail={() =>
              setShowBowelDetail(
                (previous) => !previous,
              )
            }

            weekStartsOn={
              settings?.weekStartsOn ?? 0
            }
          />
        </div>
      )}
    </div>
  )
}