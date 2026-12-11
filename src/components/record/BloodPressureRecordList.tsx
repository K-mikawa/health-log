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

import type {
  BloodPressureRecord,
} from '../../types/health'

import {
  MEASUREMENT_TIMING_LABELS,
  MEASUREMENT_ARM_LABELS,
} from '../../types/health'

import {
  useAllBloodPressure,
} from '../../hooks/useHealthData'

import {
  deleteBloodPressure,
} from '../../database/bloodPressureRepository'

// ============================================
// 1. 入力情報
// ============================================

interface BloodPressureRecordListProps {
  onEdit: (
    record: BloodPressureRecord,
  ) => void

  onDeleted?: (
    id: number,
  ) => void

  editingId?: number
}

// ============================================
// 2. 一覧表示
// ============================================

export default function BloodPressureRecordList({
  onEdit,
  onDeleted,
  editingId,
}: BloodPressureRecordListProps) {
  const records =
    useAllBloodPressure()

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
    record: BloodPressureRecord,
  ) {
    if (
      record.id === undefined ||
      deletingId !== null
    ) {
      return
    }

    const confirmed = window.confirm(
      `${record.measuredAt.replace('T', ' ')}\n` +
      `血圧：${record.systolic}/${record.diastolic} mmHg\n\n` +
      'この記録を削除しますか？',
    )

    if (!confirmed) {
      return
    }

    setError('')

    setDeletingId(record.id)

    try {
      await deleteBloodPressure(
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
          <h3>血圧の記録一覧</h3>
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
          まだ血圧の記録がありません。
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
                    dateTime={record.measuredAt}
                  >
                    {format(
                      parseISO(record.measuredAt),
                      'yyyy/MM/dd（EEE） HH:mm',
                      { locale: ja },
                    )}
                  </time>

                  <div className="record-actions">
                    <button
                      type="button"
                      className="record-icon-button"
                      aria-label="血圧記録を編集"
                      title="編集"
                      disabled={deletingId !== null}
                      onClick={() => onEdit(record)}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      className="record-icon-button delete-button"
                      aria-label="血圧記録を削除"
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

                <div className="bp-record-values">
                  <div className="bp-record-pressure">
                    <strong className="systolic">
                      {record.systolic}
                    </strong>

                    <span className="pressure-separator">
                      /
                    </span>

                    <strong className="diastolic">
                      {record.diastolic}
                    </strong>

                    <span className="input-unit">
                      mmHg
                    </span>
                  </div>

                  <div className="bp-record-pulse">
                    <span className="input-unit">
                      脈拍
                    </span>

                    <strong className="pulse">
                      {record.pulse ?? '--'}
                    </strong>

                    <span className="input-unit">
                      bpm
                    </span>
                  </div>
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

                  {editingId !== undefined &&
                    editingId === record.id && (
                      <span className="record-tag editing-tag">
                        編集中
                      </span>
                    )}
                </div>

                {record.memo && (
                  <p className="record-memo">
                    {record.memo}
                  </p>
                )}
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