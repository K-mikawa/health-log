import { getBowelAmountLabel } from '../../utils/bowelAmountStatistics'
import {
  CalendarDays,
  HeartPulse,
  Smile,
  Clock,
  CircleMinus,
} from 'lucide-react'

import {
  format,
  parseISO,
} from 'date-fns'

import { ja } from 'date-fns/locale'

import BowelStamp from '../common/BowelStamp'

import {
  BOWEL_CONDITIONS,
  MEASUREMENT_TIMING_LABELS,
  MEASUREMENT_ARM_LABELS,
} from '../../types/health'

import type {
  BloodPressureRecord,
  BowelRecord,
} from '../../types/health'

import {
  formatStatistic,
} from '../../utils/bloodPressureStatistics'

import type {
  CalendarDayData,
  CalendarFilter,
} from '../../utils/calendarUtils'

// ============================================
// 1. コンポーネントの入力情報
// ============================================

interface CalendarDayDetailProps {
  date: string

  today: string

  data: CalendarDayData

  filter: CalendarFilter
}

// ============================================
// 2. 個々の血圧測定値
// ============================================

function BloodPressureDetailItem({
  record,
}: {
  record: BloodPressureRecord
}) {
  return (
    <div className="calendar-detail-record">
      {/* 測定時刻・時間帯・測定腕 */}

      <div className="calendar-record-header">
        <div className="calendar-record-time">
          <Clock size={14} />

          <time dateTime={record.measuredAt}>
            {format(
              parseISO(record.measuredAt),
              'HH:mm',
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
      </div>

      {/* 測定値 */}

      <div className="calendar-record-values">
        <div>
          <span>最高血圧</span>

          <strong className="systolic">
            {record.systolic}
          </strong>

          <small>mmHg</small>
        </div>

        <div>
          <span>最低血圧</span>

          <strong className="diastolic">
            {record.diastolic}
          </strong>

          <small>mmHg</small>
        </div>

        <div>
          <span>脈拍</span>

          <strong className="pulse">
            {record.pulse ?? '--'}
          </strong>

          <small>bpm</small>
        </div>
      </div>

      {/* メモ */}

      {record.memo && (
        <p className="calendar-detail-memo">
          {record.memo}
        </p>
      )}
    </div>
  )
}

// ============================================
// 3. 血圧の日別詳細
// ============================================

function BloodPressureDayDetail({
  data,
}: {
  data: CalendarDayData
}) {
  const records =
    data.bloodPressureRecords

  const summary =
    data.bloodPressureSummary

  return (
    <div className="calendar-detail-section">
      <div className="calendar-detail-heading">
        <div className="panel-heading">
          <HeartPulse size={19} />
          <h3>血圧</h3>
        </div>

        <span className="calendar-detail-count">
          {records.length}回測定
        </span>
      </div>

      {records.length === 0 ? (
        <p className="calendar-detail-empty">
          この日の血圧記録はありません。
        </p>
      ) : (
        <>
          {/* 日平均 */}

          <div className="calendar-daily-average">
            <h4>日平均</h4>

            <div className="measurement-grid">
              <div className="measurement-item">
                <span className="measurement-label">
                  最高血圧
                </span>

                <strong className="calendar-average-value systolic">
                  {formatStatistic(
                    summary.systolicMean,
                  )}
                </strong>

                <span className="measurement-unit">
                  mmHg
                </span>
              </div>

              <div className="measurement-item">
                <span className="measurement-label">
                  最低血圧
                </span>

                <strong className="calendar-average-value diastolic">
                  {formatStatistic(
                    summary.diastolicMean,
                  )}
                </strong>

                <span className="measurement-unit">
                  mmHg
                </span>
              </div>

              <div className="measurement-item">
                <span className="measurement-label">
                  脈拍
                </span>

                <strong className="calendar-average-value pulse">
                  {formatStatistic(
                    summary.pulseMean,
                  )}
                </strong>

                <span className="measurement-unit">
                  bpm
                </span>
              </div>
            </div>
          </div>

          {/* 個々の測定値 */}

          <div className="calendar-detail-list">
            {records.map((record) => (
              <BloodPressureDetailItem
                key={record.id}
                record={record}
              />
            ))}
          </div>

          {summary.pulseCount <
            summary.measurementCount && (
              <p className="muted-text">
                脈拍の平均は、脈拍が入力された
                {summary.pulseCount}件から
                計算しています。
              </p>
            )}
        </>
      )}
    </div>
  )
}

// ============================================
// 4. 個々のお通じ記録
// ============================================

function BowelDetailItem({
  record,
}: {
  record: BowelRecord
}) {
  const information =
    BOWEL_CONDITIONS[
      record.condition
    ]

  return (
    <div className="calendar-detail-record calendar-bowel-record">
      <BowelStamp
        condition={record.condition}
                amount={record.amount}
                scaleAmount
        size={54}
      />

      <div className="calendar-bowel-record-info">
        <strong
          style={{
            color: information.color,
          }}
        >
          {information.label}
        </strong>
        <span className="muted-text">量：{getBowelAmountLabel(record.amount)}</span>

        <div className="calendar-record-time">
          <Clock size={14} />

          <time dateTime={record.occurredAt}>
            {format(
              parseISO(record.occurredAt),
              'HH:mm',
            )}
          </time>
        </div>

        {record.memo && (
          <p className="calendar-detail-memo">
            {record.memo}
          </p>
        )}
      </div>
    </div>
  )
}

// ============================================
// 5. お通じの日別詳細
// ============================================

function BowelDayDetail({
  data,
}: {
  data: CalendarDayData
}) {
  const records =
    data.bowelRecords

  return (
    <div className="calendar-detail-section">
      <div className="calendar-detail-heading">
        <div className="panel-heading">
          <Smile size={19} />
          <h3>お通じ</h3>
        </div>

        <span className="calendar-detail-count">
          {records.length > 0
            ? `${records.length}回`
            : data.bowelStatus === 'none'
              ? '0回'
              : '未記録'}
        </span>
      </div>

      {records.length > 0 ? (
        <div className="calendar-detail-list">
          {records.map((record) => (
            <BowelDetailItem
              key={record.id}
              record={record}
            />
          ))}
        </div>
      ) : data.bowelStatus === 'none' ? (
        <div className="calendar-bowel-status">
          <CircleMinus
            size={30}
            strokeWidth={1.5}
          />

          <div>
            <strong>排便なし</strong>

            <p className="muted-text">
              この日は排便なしとして
              記録されています。
            </p>
          </div>
        </div>
      ) : (
        <p className="calendar-detail-empty">
          この日のお通じは未記録です。
        </p>
      )}
    </div>
  )
}

// ============================================
// 6. 日別詳細の統合
// ============================================

export default function CalendarDayDetail({
  date,
  today,
  data,
  filter,
}: CalendarDayDetailProps) {
  const isFuture =
    date > today

  const showBloodPressure =
    filter !== 'bowel'

  const showBowel =
    filter !== 'bp'

  const dateLabel =
    format(
      parseISO(date),
      'yyyy年M月d日（EEE）',
      { locale: ja },
    )

  return (
    <section className="panel calendar-day-detail">
      {/* 選択した日付 */}

      <div className="panel-heading">
        <CalendarDays size={21} />

        <h3>{dateLabel}</h3>

        {date === today && (
          <span className="calendar-today-label">
            今日
          </span>
        )}
      </div>

      {isFuture ? (
        <p className="calendar-detail-empty">
          未来の日付です。
          まだ記録はありません。
        </p>
      ) : (
        <>
          {showBloodPressure && (
            <BloodPressureDayDetail
              data={data}
            />
          )}

          {showBloodPressure &&
            showBowel && (
              <div className="calendar-detail-divider" />
            )}

          {showBowel && (
            <BowelDayDetail
              data={data}
            />
          )}
        </>
      )}
    </section>
  )
}