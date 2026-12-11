import { getBowelAmountLabel } from '../../utils/bowelAmountStatistics'
import {
  Smile,
  CalendarCheck,
  CircleMinus,
} from 'lucide-react'

import {
  format,
  parseISO,
} from 'date-fns'

import BowelStamp from '../common/BowelStamp'

import {
  useTodayBowelRecords,
  useTodayBowelDayStatus,
} from '../../hooks/useHealthData'

import {
  BOWEL_CONDITIONS,
} from '../../types/health'

// ============================================
// 今日のお通じ
// ============================================

export default function TodayBowelSummary() {
  const records =
    useTodayBowelRecords()

  const status =
    useTodayBowelDayStatus()

  const isLoading =
    records === undefined ||
    status === null

  const count =
    records?.length ?? 0

  const hasBowel =
    count > 0

  const hasNoBowel =
    !hasBowel &&
    status?.status === 'none'

  return (
    <section className="panel">
      <div className="home-panel-heading">
        <div className="panel-heading">
          <Smile size={21} />
          <h3>今日のお通じ</h3>
        </div>

        {!isLoading && hasBowel && (
          <span className="home-bowel-count">
            {count}回
          </span>
        )}
      </div>

      {isLoading ? (
        <p className="muted-text">
          読み込み中...
        </p>
      ) : hasBowel ? (
        <div className="home-bowel-list">
          {records?.map((record) => (
            <div
              key={record.id}
              className="home-bowel-item"
            >
              <BowelStamp
                condition={record.condition}
                amount={record.amount}
                scaleAmount
                size={54}
              />

              <div className="home-bowel-information">
                <strong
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
                </strong>

                <time
                  className="muted-text"
                  dateTime={record.occurredAt}
                >
                  {format(
                    parseISO(record.occurredAt),
                    'HH:mm',
                  )}
                </time>

                <span className="muted-text">量：{getBowelAmountLabel(record.amount)}</span>
                {record.memo && (
                  <p className="record-memo">
                    {record.memo}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : hasNoBowel ? (
        <div className="bowel-summary">
          <div className="bowel-empty-icon home-no-bowel-icon">
            <CircleMinus
              size={30}
              strokeWidth={1.5}
            />
          </div>

          <div>
            <p className="summary-title">
              排便なし
            </p>

            <p className="muted-text">
              今日は排便なしとして
              記録されています。
            </p>
          </div>
        </div>
      ) : (
        <div className="bowel-summary">
          <div className="bowel-empty-icon">
            <CalendarCheck
              size={30}
              strokeWidth={1.5}
            />
          </div>

          <div>
            <p className="summary-title">
              未記録
            </p>

            <p className="muted-text">
              今日のお通じは
              まだ記録されていません。
            </p>
          </div>
        </div>
      )}
    </section>
  )
}