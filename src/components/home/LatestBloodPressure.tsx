import {
  HeartPulse,
  Clock,
} from 'lucide-react'

import {
  format,
  parseISO,
} from 'date-fns'

import { ja } from 'date-fns/locale'

import {
  useLatestBloodPressure,
} from '../../hooks/useHealthData'

import {
  MEASUREMENT_TIMING_LABELS,
  MEASUREMENT_ARM_LABELS,
} from '../../types/health'

// ============================================
// 最新の血圧
// ============================================

export default function LatestBloodPressure() {
  const record =
    useLatestBloodPressure()

  const isLoading =
    record === null

  return (
    <section className="panel">
      <div className="panel-heading">
        <HeartPulse size={21} />
        <h3>最新の血圧</h3>
      </div>

      <div className="measurement-grid">
        <div className="measurement-item">
          <span className="measurement-label">
            最高血圧
          </span>

          <strong className="measurement-value systolic">
            {record?.systolic ?? '--'}
          </strong>

          <span className="measurement-unit">
            mmHg
          </span>
        </div>

        <div className="measurement-item">
          <span className="measurement-label">
            最低血圧
          </span>

          <strong className="measurement-value diastolic">
            {record?.diastolic ?? '--'}
          </strong>

          <span className="measurement-unit">
            mmHg
          </span>
        </div>

        <div className="measurement-item">
          <span className="measurement-label">
            脈拍
          </span>

          <strong className="measurement-value pulse">
            {record?.pulse ?? '--'}
          </strong>

          <span className="measurement-unit">
            bpm
          </span>
        </div>
      </div>

      {isLoading ? (
        <p className="muted-text">
          読み込み中...
        </p>
      ) : record ? (
        <div className="latest-measurement-info">
          <div className="latest-measurement-date">
            <Clock size={15} />

            <time dateTime={record.measuredAt}>
              {format(
                parseISO(record.measuredAt),
                'yyyy/MM/dd（EEE） HH:mm',
                { locale: ja },
              )}
            </time>
          </div>

          <div className="record-tags">
            <span className="record-tag">
              {
                MEASUREMENT_TIMING_LABELS[
                  record.timing
                ]
              }
            </span>

            {record.arm !== 'unknown' && (
              <span className="record-tag">
                {
                  MEASUREMENT_ARM_LABELS[
                    record.arm
                  ]
                }
              </span>
            )}
          </div>

          {record.memo && (
            <p className="record-memo">
              {record.memo}
            </p>
          )}
        </div>
      ) : (
        <p className="muted-text">
          まだ血圧の記録がありません。
        </p>
      )}
    </section>
  )
}