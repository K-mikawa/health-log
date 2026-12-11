import { useSearchParams } from 'react-router-dom'
import {
  useRef,
  useState,
} from 'react'

import {
  HeartPulse,
  Smile,
  CheckCircle2,
} from 'lucide-react'

import BloodPressureForm from '../components/record/BloodPressureForm'

import BowelForm from '../components/record/BowelForm'

import BowelDayStatusForm from '../components/record/BowelDayStatusForm'

import BloodPressureRecordList from '../components/record/BloodPressureRecordList'

import BowelRecordList from '../components/record/BowelRecordList'

import type {
  BloodPressureRecord,
  BowelRecord,
} from '../types/health'

import '../styles/record.css'

// ============================================
// 1. 記録画面の種類
// ============================================

type RecordType =
  | 'bloodPressure'
  | 'bowel'

// ============================================
// 2. 記録画面
// ============================================

export default function RecordPage() {
  const [params] = useSearchParams()
  const [recordType, setRecordType] =
    useState<RecordType>(params.get('type') === 'bowel' ? 'bowel' : 'bloodPressure')

  const [
    editingBloodPressure,
    setEditingBloodPressure,
  ] = useState<BloodPressureRecord | null>(
    null,
  )

  const [
    editingBowel,
    setEditingBowel,
  ] = useState<BowelRecord | null>(
    null,
  )

  const [message, setMessage] =
    useState('')

  const formRef =
    useRef<HTMLDivElement>(null)

  // ==========================================
  // 3. 入力フォームまでスクロール
  // ==========================================

  function scrollToForm() {
    formRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  // ==========================================
  // 4. タブの切り替え
  // ==========================================

  function changeRecordType(
    nextType: RecordType,
  ) {
    if (nextType === recordType) {
      return
    }

    if (
      editingBloodPressure !== null ||
      editingBowel !== null
    ) {
      const confirmed = window.confirm(
        '編集中の内容を破棄して切り替えますか？',
      )

      if (!confirmed) {
        return
      }
    }

    setEditingBloodPressure(null)
    setEditingBowel(null)

    setMessage('')

    setRecordType(nextType)
  }

  // ==========================================
  // 5. 血圧の編集開始
  // ==========================================

  function handleEditBloodPressure(
    record: BloodPressureRecord,
  ) {
    if (record.id === undefined) {
      return
    }

    if (editingBloodPressure !== null) {
      if (
        editingBloodPressure.id === record.id
      ) {
        scrollToForm()
        return
      }

      const confirmed = window.confirm(
        '現在編集中の内容を破棄しますか？',
      )

      if (!confirmed) {
        return
      }
    }

    setMessage('')

    setEditingBloodPressure(record)

    scrollToForm()
  }

  // ==========================================
  // 6. お通じの編集開始
  // ==========================================

  function handleEditBowel(
    record: BowelRecord,
  ) {
    if (record.id === undefined) {
      return
    }

    if (editingBowel !== null) {
      if (editingBowel.id === record.id) {
        scrollToForm()
        return
      }

      const confirmed = window.confirm(
        '現在編集中の内容を破棄しますか？',
      )

      if (!confirmed) {
        return
      }
    }

    setMessage('')

    setEditingBowel(record)

    scrollToForm()
  }

  // ==========================================
  // 7. 血圧の保存完了
  // ==========================================

  function handleBloodPressureSaved() {
    if (editingBloodPressure !== null) {
      setEditingBloodPressure(null)

      setMessage(
        '血圧記録を更新しました',
      )
    }
  }

  // ==========================================
  // 8. お通じの保存完了
  // ==========================================

  function handleBowelSaved() {
    if (editingBowel !== null) {
      setEditingBowel(null)

      setMessage(
        'お通じ記録を更新しました',
      )
    }
  }

  // ==========================================
  // 9. 編集のキャンセル
  // ==========================================

  function cancelBloodPressureEdit() {
    setEditingBloodPressure(null)
    setMessage('')
  }

  function cancelBowelEdit() {
    setEditingBowel(null)
    setMessage('')
  }

  // ==========================================
  // 10. 削除完了
  // ==========================================

  function handleBloodPressureDeleted(
    id: number,
  ) {
    if (
      editingBloodPressure?.id === id
    ) {
      setEditingBloodPressure(null)
    }

    setMessage(
      '血圧記録を削除しました',
    )
  }

  function handleBowelDeleted(
    id: number,
  ) {
    if (editingBowel?.id === id) {
      setEditingBowel(null)
    }

    setMessage(
      'お通じ記録を削除しました',
    )
  }

  // ==========================================
  // 11. 画面表示
  // ==========================================

  return (
    <div className="page-container">
      <div className="page-heading">
        <h2>記録</h2>

        <p>
          今日の健康状態を記録
        </p>
      </div>

      {/* 血圧・お通じの切り替え */}

      <div
        className="segmented-control"
        role="group"
        aria-label="記録の種類"
      >
        <button
          type="button"
          className={
            recordType === 'bloodPressure'
              ? 'segment-button selected'
              : 'segment-button'
          }
          aria-pressed={
            recordType === 'bloodPressure'
          }
          onClick={() =>
            changeRecordType(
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
            recordType === 'bowel'
              ? 'segment-button selected'
              : 'segment-button'
          }
          aria-pressed={
            recordType === 'bowel'
          }
          onClick={() =>
            changeRecordType('bowel')
          }
        >
          <Smile size={19} />
          お通じ
        </button>
      </div>

      {/* 更新・削除結果 */}

      {message && (
        <div
          className="form-message success-message"
          role="status"
        >
          <CheckCircle2 size={18} />

          <span>{message}</span>

          <button
            type="button"
            className="message-close-button"
            aria-label="メッセージを閉じる"
            onClick={() => setMessage('')}
          >
            ×
          </button>
        </div>
      )}

      {/* 血圧の記録画面 */}

      {recordType === 'bloodPressure' && (
        <>
          <div
            ref={formRef}
            className="record-form-anchor"
          >
            <BloodPressureForm
              key={
                editingBloodPressure?.id ??
                'new-blood-pressure'
              }
              record={editingBloodPressure}
              onSaved={handleBloodPressureSaved}
              onCancel={cancelBloodPressureEdit}
            />
          </div>

          <BloodPressureRecordList
            onEdit={handleEditBloodPressure}
            onDeleted={handleBloodPressureDeleted}
            editingId={editingBloodPressure?.id}
          />
        </>
      )}

      {/* お通じの記録画面 */}

      {recordType === 'bowel' && (
        <>
          <div
            ref={formRef}
            className="record-form-anchor"
          >
            <BowelForm
              key={
                editingBowel?.id ??
                'new-bowel'
              }
              record={editingBowel}
              onSaved={handleBowelSaved}
              onCancel={cancelBowelEdit}
            />
          </div>

          <BowelDayStatusForm />

          <BowelRecordList
            onEdit={handleEditBowel}
            onDeleted={handleBowelDeleted}
            editingId={editingBowel?.id}
          />
        </>
      )}
    </div>
  )
}