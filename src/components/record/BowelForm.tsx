import { useActualDateTime } from '../../hooks/useHealthData'
import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  Smile,
  Save,
  Clock,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import BowelStamp from '../common/BowelStamp'

import type {
  BowelCondition,
  BowelAmount,
  BowelInput,
  BowelRecord,
} from '../../types/health'

import {
  BOWEL_CONDITIONS,
  BOWEL_AMOUNT_OPTIONS,
  DEFAULT_BOWEL_AMOUNT,
} from '../../types/health'

import {
  addBowelRecord,
  updateBowelRecord,
  validateBowelInput,
} from '../../database/bowelRepository'

import {
  getLocalDateTime,
} from '../../utils/dateUtils'


// ============================================
// 1. 入力情報
// ============================================

interface BowelFormProps {
  record?: BowelRecord | null
  onSaved?: () => void
  onCancel?: () => void
}

// ============================================
// 2. フォーム用の型
// ============================================

interface FormValues {
  occurredAt: string

  condition: BowelCondition | null
  amount: BowelAmount | null

  memo: string
}

// ============================================
// 3. 初期値の作成
// ============================================

function createInitialValues(
  record?: BowelRecord | null,
): FormValues {
  if (record) {
    return {
      occurredAt: record.occurredAt,

      condition: record.condition,
      amount: record.amount ?? null,

      memo: record.memo,
    }
  }

  return {
    occurredAt: getLocalDateTime(),

    condition: null,
    amount: DEFAULT_BOWEL_AMOUNT,

    memo: '',
  }
}

// ============================================
// 4. お通じの入力フォーム
// ============================================

export default function BowelForm({
  record,
  onSaved,
  onCancel,
}: BowelFormProps) {
  const actualDateTime = useActualDateTime()
  const [values, setValues] =
    useState<FormValues>(
      () => createInitialValues(record),
    )

  const [isSaving, setIsSaving] =
    useState(false)

  const [error, setError] =
    useState('')

  const [success, setSuccess] =
    useState('')



  const isEditing = record !== null &&
    record !== undefined

  // ==========================================
  // 5. 入力値の更新
  // ==========================================

  function updateField<
    K extends keyof FormValues
  >(
    key: K,
    value: FormValues[K],
  ) {
    setValues((previous) => ({
      ...previous,
      [key]: value,
    }))

    setError('')
    setSuccess('')
  }

  // ==========================================
  // 6. 現在日時を設定
  // ==========================================

  function setCurrentDateTime() {
    updateField(
      'occurredAt',
      getLocalDateTime(),
    )
  }

  // ==========================================
  // 7. 保存処理
  // ==========================================

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault()

    if (isSaving) {
      return
    }

    setError('')
    setSuccess('')

    setIsSaving(true)

    try {
      if (values.condition === null) {
        throw new Error(
          'お通じの状態を選択してください',
        )
      }

      const input: BowelInput = {
        occurredAt: values.occurredAt,

        condition: values.condition,
        amount: values.amount,

        memo: values.memo,
      }

      validateBowelInput(input)

      if (isEditing) {
        if (record.id === undefined) {
          throw new Error(
            '編集対象のIDが見つかりません',
          )
        }

        await updateBowelRecord(
          record.id,
          input,
        )

        setSuccess(
          'お通じ記録を更新しました',
        )
      } else {
        await addBowelRecord(input)

        setValues(
          createInitialValues(),
        )

        setSuccess(
          'お通じを記録しました',
        )
      }

      onSaved?.()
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
  // 8. 画面表示
  // ==========================================

  return (
    <section className="panel">
      <div className="panel-heading">
        <Smile size={21} />

        <h3>
          {isEditing
            ? 'お通じ記録の編集'
            : 'お通じの記録'}
        </h3>
      </div>

      <form
        className="record-form"
        onSubmit={handleSubmit}
        noValidate
      >
        <fieldset
          className="record-fieldset"
          disabled={isSaving}
        >
          {/* 排便日時 */}

          <div className="form-field">
            <div className="form-label-row">
              <label htmlFor="bowel-datetime">
                排便日時
              </label>

              <button
                type="button"
                className="small-action-button"
                onClick={setCurrentDateTime}
              >
                <Clock size={14} />
                現在日時
              </button>
            </div>

            <input
              id="bowel-datetime"
              className="form-input"
              type="datetime-local"
              max={actualDateTime}
              value={values.occurredAt}
              
              onChange={(event) =>
                updateField(
                  'occurredAt',
                  event.target.value,
                )
              }
              required
            />
          </div>

          {/* お通じの状態 */}

          <div className="form-field">
            <span className="form-label">
              お通じの状態
            </span>

            <div
              className="bowel-condition-grid"
              role="group"
              aria-label="お通じの状態"
            >
              {(
                Object.keys(
                  BOWEL_CONDITIONS,
                ) as BowelCondition[]
              ).map((condition) => (
                <button
                  key={condition}
                  type="button"
                  aria-pressed={
                    values.condition === condition
                  }
                  className={
                    values.condition === condition
                      ? 'bowel-condition-button selected'
                      : 'bowel-condition-button'
                  }
                  onClick={() =>
                    updateField(
                      'condition',
                      condition,
                    )
                  }
                >
                  <BowelStamp
                    condition={condition}
                    size={68}
                    showLabel={true}
                  />

                  {values.condition === condition && (
                    <CheckCircle2
                      className="stamp-selected-icon"
                      size={18}
                    />
                  )}
                </button>
              ))}
            </div>

            <span className="field-help">
              今回のお通じの状態に最も近いものを
              選択してください。
            </span>
          </div>

          <div className="bowel-amount-field">
            <span id="bowel-amount-label">お通じの量</span>
            <div className="bowel-amount-options" role="group" aria-labelledby="bowel-amount-label">
              {BOWEL_AMOUNT_OPTIONS.map(({ value, label }) => (
                <button key={value} type="button"
                  className={`option-button ${values.amount === value ? 'selected' : ''}`}
                  aria-pressed={values.amount === value}
                  onClick={() => updateField('amount', value)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {values.amount === null && <span className="field-help">以前の記録のため量は未設定です。</span>}

          {/* メモ */}

          <div className="form-field">
            <label htmlFor="bowel-memo">
              メモ
              <span className="optional-label">
                （任意）
              </span>
            </label>

            <textarea
              id="bowel-memo"
              className="form-input form-textarea"
              rows={3}
              maxLength={1000}
              placeholder="量や体調、気になったことなど"
              value={values.memo}
              onChange={(event) =>
                updateField(
                  'memo',
                  event.target.value,
                )
              }
            />
          </div>

          {/* 保存ボタン */}

          <button
            type="submit"
            className="primary-button"
            disabled={isSaving}
          >
            <Save size={19} />

            {isSaving
              ? '保存中...'
              : isEditing
                ? '変更を保存'
                : 'お通じを記録する'}
          </button>

          {/* 編集キャンセル */}

          {isEditing && (
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
            >
              <X size={18} />
              編集をキャンセル
            </button>
          )}
        </fieldset>

        {/* エラー表示 */}

        {error && (
          <div
            className="form-message error-message"
            role="alert"
          >
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {/* 成功表示 */}

        {success && (
          <div
            className="form-message success-message"
            role="status"
          >
            <CheckCircle2 size={18} />
            <span>{success}</span>
          </div>
        )}
      </form>
    </section>
  )
}