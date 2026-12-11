import { useState } from 'react'

import {
  CalendarDays,
  CheckCircle2,
  AlertCircle,
  Undo2,
} from 'lucide-react'

import {
  useCurrentDate,
  useBowelDayStatus,
  useBowelRecordsByDate,
} from '../../hooks/useHealthData'

import {
  markNoBowel,
  clearNoBowel,
} from '../../database/bowelRepository'


// ============================================
// 1. 日別排便状態フォーム
// ============================================

export default function BowelDayStatusForm() {
  const today = useCurrentDate()

  const [selectedDate, setDate] =
    useState<string | null>(null)

  const date = selectedDate ?? today

  const [isSaving, setIsSaving] =
    useState(false)

  const [error, setError] =
    useState('')

  const [success, setSuccess] =
    useState('')

  const records =
    useBowelRecordsByDate(date)

  const status =
    useBowelDayStatus(date)

  const isLoading =
    records === undefined ||
    status === null

  const recordCount =
    records?.length ?? 0

  const hasBowel =
    recordCount > 0

  const hasNoBowel =
    !hasBowel &&
    status?.status === 'none'

  // ==========================================
  // 2. 排便なしを登録
  // ==========================================

  async function handleMarkNoBowel() {
    if (isSaving || isLoading) {
      return
    }

    setError('')
    setSuccess('')

    setIsSaving(true)

    try {
      await markNoBowel(date)

      setSuccess(
        '排便なしとして記録しました',
      )
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : String(caughtError),
      )
    } finally {
      setIsSaving(false)
    }
  }

  // ==========================================
  // 3. 排便なしを解除
  // ==========================================

  async function handleClearNoBowel() {
    if (isSaving || isLoading) {
      return
    }

    setError('')
    setSuccess('')

    setIsSaving(true)

    try {
      await clearNoBowel(date)

      setSuccess(
        '排便なしの記録を解除しました',
      )
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : String(caughtError),
      )
    } finally {
      setIsSaving(false)
    }
  }

  // ==========================================
  // 4. 状態の表示
  // ==========================================

  const statusLabel = isLoading
    ? '読み込み中...'
    : hasBowel
      ? `排便あり（${recordCount}回）`
      : hasNoBowel
        ? '排便なし'
        : '未記録'

  // ==========================================
  // 5. 画面表示
  // ==========================================

  return (
    <section className="panel">
      <div className="panel-heading">
        <CalendarDays size={21} />
        <h3>日別排便状態</h3>
      </div>

      <div className="form-field">
        <label htmlFor="bowel-status-date">
          対象の日付
        </label>

        <input
          id="bowel-status-date"
          className="form-input"
          type="date"
          value={date}
          max={today}
          disabled={isSaving}
          onChange={(event) => {
            const nextDate =
              event.target.value

            if (!nextDate) {
              return
            }

            setDate(nextDate)

            setError('')
            setSuccess('')
          }}
        />
      </div>

      <div className="day-status-summary">
        <span>現在の状態</span>

        <strong
          className={
            hasBowel
              ? 'day-status-occurred'
              : hasNoBowel
                ? 'day-status-none'
                : 'day-status-unknown'
          }
        >
          {statusLabel}
        </strong>
      </div>

      {hasNoBowel ? (
        <button
          type="button"
          className="secondary-button"
          disabled={isSaving || isLoading}
          onClick={handleClearNoBowel}
        >
          <Undo2 size={18} />

          {isSaving
            ? '処理中...'
            : '排便なしの記録を解除'}
        </button>
      ) : (
        <button
          type="button"
          className="secondary-button"
          disabled={
            isSaving ||
            isLoading ||
            hasBowel ||
            date > today
          }
          onClick={handleMarkNoBowel}
        >
          <CheckCircle2 size={18} />

          {isSaving
            ? '保存中...'
            : '排便なしとして記録'}
        </button>
      )}

      <p className="muted-text">
        {hasBowel
          ? 'この日には既にお通じの記録があります。'
          : '排便がなかった日を登録することで、未記録の日と区別して分析できます。'}
      </p>

      {error && (
        <div
          className="form-message error-message"
          role="alert"
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          className="form-message success-message"
          role="status"
        >
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}
    </section>
  )
}