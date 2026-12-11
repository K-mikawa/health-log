import {
  HeartPulse,
  Sunrise,
  Moon,
  Smile,
  CheckCircle2,
  Circle,
} from 'lucide-react'

import {
  useTodayBloodPressure,
  useTodayBowelRecords,
  useTodayBowelDayStatus,
} from '../../hooks/useHealthData'

interface StatusIndicatorProps {
  completed: boolean
  loading: boolean
}

function StatusIndicator({
  completed,
  loading,
}: StatusIndicatorProps) {
  if (loading) {
    return (
      <span
        className="today-status-indicator today-status-loading"
        aria-label="確認中"
        title="確認中"
      >
        …
      </span>
    )
  }

  if (completed) {
    return (
      <CheckCircle2
        size={15}
        strokeWidth={2.3}
        className="today-status-indicator today-status-completed"
        aria-label="記録済み"
      />
    )
  }

  return (
    <Circle
      size={15}
      strokeWidth={1.8}
      className="today-status-indicator today-status-pending"
      aria-label="未記録"
    />
  )
}

export default function TodayRecordStatus() {
  const bloodPressureRecords = useTodayBloodPressure()
  const bowelRecords = useTodayBowelRecords()
  const bowelDayStatus = useTodayBowelDayStatus()

  const bloodPressureLoading =
    bloodPressureRecords === undefined

  const bowelLoading =
    bowelRecords === undefined ||
    bowelDayStatus === null

  const morningCompleted =
    bloodPressureRecords?.some(
      (record) => record.timing === 'morning',
    ) ?? false

  const nightCompleted =
    bloodPressureRecords?.some(
      (record) => record.timing === 'night',
    ) ?? false

  const bowelCompleted =
    (bowelRecords?.length ?? 0) > 0 ||
    bowelDayStatus?.status === 'none'

  return (
    <section
      className="today-record-status"
      aria-label="今日の記録状況"
    >
      <span className="today-status-title">
        今日の記録
      </span>

      <div className="today-status-bp-group">
        <div className="today-status-item today-status-bp-label">
          <HeartPulse
            size={18}
            strokeWidth={1.9}
            className="today-status-heart-icon"
            aria-hidden="true"
          />

          <span>血圧</span>
        </div>

        <div
          className="today-status-item"
          title={
            morningCompleted
              ? '朝の血圧：記録済み'
              : '朝の血圧：未記録'
          }
        >
          <Sunrise
            size={18}
            strokeWidth={1.9}
            className="today-status-morning-icon"
            aria-hidden="true"
          />

          <span>朝</span>

          <StatusIndicator
            completed={morningCompleted}
            loading={bloodPressureLoading}
          />
        </div>

        <div
          className="today-status-item"
          title={
            nightCompleted
              ? '夜の血圧：記録済み'
              : '夜の血圧：未記録'
          }
        >
          <Moon
            size={18}
            strokeWidth={1.9}
            className="today-status-night-icon"
            aria-hidden="true"
          />

          <span>夜</span>

          <StatusIndicator
            completed={nightCompleted}
            loading={bloodPressureLoading}
          />
        </div>
      </div>

      <span
        className="today-status-divider"
        aria-hidden="true"
      />

      <div
        className="today-status-item today-status-bowel-group"
        title={
          bowelCompleted
            ? 'お通じ：記録済み'
            : 'お通じ：未記録'
        }
      >
        <Smile
          size={18}
          strokeWidth={1.9}
          className="today-status-bowel-icon"
          aria-hidden="true"
        />

        <span>お通じ</span>

        <StatusIndicator
          completed={bowelCompleted}
          loading={bowelLoading}
        />
      </div>
    </section>
  )
}