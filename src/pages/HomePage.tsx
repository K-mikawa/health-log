import {
  CalendarDays,
  Plus,
  HeartPulse,
  Smile,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import { format, parseISO } from 'date-fns'
import { ja } from 'date-fns/locale'

import LatestBloodPressure from '../components/home/LatestBloodPressure'
import TodayBowelSummary from '../components/home/TodayBowelSummary'
import TodayRecordStatus from '../components/home/TodayRecordStatus'
import BloodPressureChart from '../components/home/BloodPressureChart'

import {
  useCurrentDate,
  useAppSettings,
} from '../hooks/useHealthData'

import '../styles/home.css'

export default function HomePage() {
  const currentDate = useCurrentDate()
  const settings = useAppSettings()

  const formattedDate = format(
    parseISO(currentDate),
    'yyyy年M月d日（EEEE）',
    {
      locale: ja,
    },
  )

  return (
    <div className="page-container">
      {/* ホーム見出し・日付・記録ボタン */}
      <div className="home-page-heading">
        <div className="home-heading-information">
          <h2 className="home-heading-title">
            ホーム
          </h2>

          <div className="home-heading-date">
            <CalendarDays
              size={15}
              strokeWidth={1.8}
              aria-hidden="true"
            />

            <span>{formattedDate}</span>
          </div>
        </div>

        <Link
          to="/record"
          className="home-record-button"
        >
          <Plus
            size={23}
            strokeWidth={2.2}
            aria-hidden="true"
          />

          <span>記録する</span>
        </Link>
      </div>

      {/* 最新の血圧 */}
      <LatestBloodPressure />

      {/* 今日のお通じ */}
      <TodayBowelSummary />

      {/* 今日の記録状況 */}
      <TodayRecordStatus />

      {/* 血圧の推移 */}
      {settings ? (
        <BloodPressureChart key={`${settings.defaultPeriod}-${settings.showPulse}-${settings.showMovingAverage}`} settings={settings} />
      ) : (
        <section className="panel">
          <p className="muted-text">
            グラフを読み込んでいます...
          </p>
        </section>
      )}

      {/* 詳細分析へのリンク */}
      <section className="panel">
        <div className="panel-heading">
          <HeartPulse size={21} />

          <h3>健康データの分析</h3>
        </div>

        <p className="muted-text">
          血圧やお通じの記録を統計データやグラフで確認できます。
        </p>

        <Link
          to="/analysis"
          className="secondary-button"
        >
          詳細分析を見る
        </Link>
      </section>

      {/* カレンダーへのリンク */}
      <section className="panel">
        <div className="panel-heading">
          <Smile size={21} />

          <h3>毎日の健康記録</h3>
        </div>

        <p className="muted-text">
          カレンダーから過去の血圧やお通じの記録を確認できます。
        </p>

        <Link
          to="/calendar"
          className="secondary-button"
        >
          カレンダーを見る
        </Link>
      </section>
    </div>
  )
}