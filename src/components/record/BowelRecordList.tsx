import { getBowelAmountLabel } from '../../utils/bowelAmountStatistics'
import { useState } from 'react'

import {
  Pencil,
  Trash2,
  History,
  ChevronDown,
  AlertCircle,
} from 'lucide-react'

import {
  format,
  parseISO,
} from 'date-fns'

import { ja } from 'date-fns/locale'

import BowelStamp from '../common/BowelStamp'

import type {
  BowelRecord,
} from '../../types/health'

import {
  BOWEL_CONDITIONS,
} from '../../types/health'

import {
  useAllBowelRecords,
} from '../../hooks/useHealthData'

import {
  deleteBowelRecord,
} from '../../database/bowelRepository'

// ============================================
// 1. 入力情報
// ============================================

interface BowelRecordListProps {
  onEdit: (
    record: BowelRecord,
  ) => void

  onDeleted?: (
    id: number,
  ) => void

  editingId?: number
}

// ============================================
// 2. 一覧表示
// ============================================

export default function BowelRecordList({
  onEdit,
  onDeleted,
  editingId,
}: BowelRecordListProps) {
  const records =
    useAllBowelRecords()

  const [visibleCount, setVisibleCount] =
    useState(10)

  const [deletingId, setDeletingId] =
    useState<number | null>(null)

  const [error, setError] =
    useState('')

  // ==========================================
  // 3. 記録の削除
  // ==========================================

  async function handleDelete(
    record: BowelRecord,
  ) {
    if (
      record.id === undefined ||
      deletingId !== null
    ) {
      return
    }

    const conditionLabel =
      BOWEL_CONDITIONS[
        record.condition
      ].label

    const confirmed = window.confirm(
      `${record.occurredAt.replace('T', ' ')}\n` +
      `お通じ：${conditionLabel}\n\n` +
      'この記録を削除しますか？',
    )

    if (!confirmed) {
      return
    }

    setError('')

    setDeletingId(record.id)

    try {
      await deleteBowelRecord(
        record.id,
      )

      onDeleted?.(record.id)
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : String(caughtError),
      )
    } finally {
      setDeletingId(null)
    }
  }

  // ==========================================
  // 4. 画面表示
  // ==========================================

  return (
    <section className="panel">
      <div className="record-list-heading">
        <div className="panel-heading">
          <History size={21} />
          <h3>お通じの記録一覧</h3>
        </div>

        <span className="record-count">
          {records?.length ?? 0}件
        </span>
      </div>

      {records === undefined ? (
        <p className="record-empty">
          読み込み中...
        </p>
      ) : records.length === 0 ? (
        <p className="record-empty">
          まだお通じの記録がありません。
        </p>
      ) : (
        <div className="record-list">
          {records
            .slice(0, visibleCount)
            .map((record) => (
              <article
                key={record.id}
                className={
                  record.id !== undefined &&
                  editingId === record.id
                    ? 'record-list-item editing'
                    : 'record-list-item'
                }
              >
                <div className="record-item-top">
                  <time
                    className="record-date"
                    dateTime={record.occurredAt}
                  >
                    {format(
                      parseISO(record.occurredAt),
                      'yyyy/MM/dd（EEE） HH:mm',
                      { locale: ja },
                    )}
                  </time>

                  <div className="record-actions">
                    <button
                      type="button"
                      className="record-icon-button"
                      aria-label="お通じ記録を編集"
                      title="編集"
                      disabled={deletingId !== null}
                      onClick={() =>
                        onEdit(record)
                      }
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      className="record-icon-button delete-button"
                      aria-label="お通じ記録を削除"
                      title="削除"
                      disabled={deletingId !== null}
                      onClick={() =>
                        void handleDelete(record)
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <div className="bowel-record-content">
                  <BowelStamp
                    condition={record.condition}
                amount={record.amount}
                scaleAmount
                    size={54}
                  />

                  <div className="bowel-record-description">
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

                    <span className="muted-text">量：{getBowelAmountLabel(record.amount)}</span>
                {record.memo && (
                      <p className="record-memo">
                        {record.memo}
                      </p>
                    )}
                  </div>

                  {editingId !== undefined &&
                    editingId === record.id && (
                      <span className="record-tag editing-tag">
                        編集中
                      </span>
                    )}
                </div>
              </article>
            ))}
        </div>
      )}

      {records &&
        records.length > visibleCount && (
          <button
            type="button"
            className="secondary-button"
            onClick={() =>
              setVisibleCount(
                (previous) => previous + 10,
              )
            }
          >
            <ChevronDown size={18} />
            さらに表示
            （残り{records.length - visibleCount}件）
          </button>
        )}

      {error && (
        <div
          className="form-message error-message"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}
    </section>
  )
}