import { useActualDateTime } from '../../hooks/useHealthData'
import { useState } from 'react'
import type { FormEvent } from 'react'

import {
  HeartPulse,
  Save,
  Clock,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'

import type {
  BloodPressureInput,
  BloodPressureRecord,
  MeasurementTiming,
  MeasurementArm,
} from '../../types/health'

import {
  MEASUREMENT_TIMING_LABELS,
  MEASUREMENT_ARM_LABELS,
} from '../../types/health'

import {
  addBloodPressure,
  updateBloodPressure,
  validateBloodPressureInput,
} from '../../database/bloodPressureRepository'

import {
  getLocalDateTime,
  getMeasurementTiming,
} from '../../utils/dateUtils'


// ============================================
// 1. 入力情報
// ============================================

interface BloodPressureFormProps {
  record?: BloodPressureRecord | null
  onSaved?: () => void
  onCancel?: () => void
}

// ============================================
// 2. フォーム用の型
// ============================================

interface FormValues {
  measuredAt: string

  systolic: string
  diastolic: string
  pulse: string

  timing: MeasurementTiming
  arm: MeasurementArm

  memo: string
}

// ============================================
// 3. 初期値の作成
// ============================================

const LAST_ARM_KEY = 'health-log:last-measurement-arm'

function getLastMeasurementArm(): MeasurementArm {
  try {
    const arm = localStorage.getItem(LAST_ARM_KEY)
    if (arm === 'left' || arm === 'right' || arm === 'unknown') {
      return arm
    }
  } catch {
    // 保存領域を利用できない場合は初期値を使用する。
  }
  return 'left'
}

function rememberMeasurementArm(arm: MeasurementArm): void {
  try {
    localStorage.setItem(LAST_ARM_KEY, arm)
  } catch {
    // 記録自体の保存成功には影響させない。
  }
}

function createInitialValues(
  record?: BloodPressureRecord | null,
  defaultArm: MeasurementArm = getLastMeasurementArm(),
): FormValues {
  if (record) {
    return {
      measuredAt: record.measuredAt,

      systolic: String(record.systolic),
      diastolic: String(record.diastolic),

      pulse:
        record.pulse === null
          ? ''
          : String(record.pulse),

      timing: record.timing,
      arm: record.arm,

      memo: record.memo,
    }
  }

  const measuredAt = getLocalDateTime()

  return {
    measuredAt,

    systolic: '',
    diastolic: '',
    pulse: '',

    timing:
      getMeasurementTiming(measuredAt),

    arm: defaultArm,

    memo: '',
  }
}

// ============================================
// 4. 血圧入力フォーム
// ============================================

export default function BloodPressureForm({
  record,
  onSaved,
  onCancel,
}: BloodPressureFormProps) {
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
  // 6. 測定日時の変更
  // ==========================================

  function updateDateTime(
    dateTime: string,
  ) {
    setValues((previous) => ({
      ...previous,

      measuredAt: dateTime,

      timing:
        getMeasurementTiming(dateTime),
    }))

    setError('')
    setSuccess('')
  }

  // ==========================================
  // 7. 現在日時を設定
  // ==========================================

  function setCurrentDateTime() {
    updateDateTime(
      getLocalDateTime(),
    )
  }

  // ==========================================
  // 8. 保存処理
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
      if (
        values.systolic.trim() === '' ||
        values.diastolic.trim() === ''
      ) {
        throw new Error(
          '最高血圧と最低血圧を入力してください',
        )
      }

      const input: BloodPressureInput = {
        measuredAt: values.measuredAt,

        systolic: Number(values.systolic),

        diastolic: Number(values.diastolic),

        pulse:
          values.pulse.trim() === ''
            ? null
            : Number(values.pulse),

        timing: values.timing,

        arm: values.arm,

        memo: values.memo,
      }

      validateBloodPressureInput(input)

      if (isEditing) {
        if (record.id === undefined) {
          throw new Error(
            '編集対象のIDが見つかりません',
          )
        }

        await updateBloodPressure(
          record.id,
          input,
        )

        setSuccess(
          '血圧記録を更新しました',
        )
      } else {
        await addBloodPressure(input)
        rememberMeasurementArm(input.arm)

        setValues(
          createInitialValues(null, input.arm),
        )

        setSuccess(
          '血圧を記録しました',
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
  // 9. 画面表示
  // ==========================================

  return (
    <section className="panel">
      <div className="panel-heading">
        <HeartPulse size={21} />

        <h3>
          {isEditing
            ? '血圧記録の編集'
            : '血圧の記録'}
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
          {/* 測定日時 */}

          <div className="form-field">
            <div className="form-label-row">
              <label htmlFor="bp-datetime">
                測定日時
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
              id="bp-datetime"
              className="form-input"
              type="datetime-local"
              max={actualDateTime}
              value={values.measuredAt}
              
              onChange={(event) =>
                updateDateTime(
                  event.target.value,
                )
              }
              required
            />
          </div>

          {/* 血圧・脈拍 */}

          <div className="bp-input-grid">
            <div className="form-field">
              <label
                htmlFor="bp-systolic"
                className="systolic"
              >
                最高血圧
              </label>

              <input
                id="bp-systolic"
                className="form-input bp-number-input systolic"
                type="number"
                inputMode="numeric"
                min={1}
                max={400}
                step={1}
                placeholder="--"
                value={values.systolic}
                onChange={(event) =>
                  updateField(
                    'systolic',
                    event.target.value,
                  )
                }
                required
              />

              <span className="input-unit">
                mmHg
              </span>
            </div>

            <div className="form-field">
              <label
                htmlFor="bp-diastolic"
                className="diastolic"
              >
                最低血圧
              </label>

              <input
                id="bp-diastolic"
                className="form-input bp-number-input diastolic"
                type="number"
                inputMode="numeric"
                min={1}
                max={400}
                step={1}
                placeholder="--"
                value={values.diastolic}
                onChange={(event) =>
                  updateField(
                    'diastolic',
                    event.target.value,
                  )
                }
                required
              />

              <span className="input-unit">
                mmHg
              </span>
            </div>

            <div className="form-field">
              <label
                htmlFor="bp-pulse"
                className="pulse"
              >
                脈拍
              </label>

              <input
                id="bp-pulse"
                className="form-input bp-number-input pulse"
                type="number"
                inputMode="numeric"
                min={1}
                max={400}
                step={1}
                placeholder="--"
                value={values.pulse}
                onChange={(event) =>
                  updateField(
                    'pulse',
                    event.target.value,
                  )
                }
              />

              <span className="input-unit">
                bpm・任意
              </span>
            </div>
          </div>

          {/* 測定時間帯 */}

          <div className="form-field">
            <span className="form-label">
              測定時間帯
            </span>

            <div
              className="option-grid timing-options"
              role="group"
              aria-label="測定時間帯"
            >
              {(
                Object.keys(
                  MEASUREMENT_TIMING_LABELS,
                ) as MeasurementTiming[]
              ).map((timing) => (
                <button
                  key={timing}
                  type="button"
                  aria-pressed={
                    values.timing === timing
                  }
                  className={
                    values.timing === timing
                      ? 'option-button selected'
                      : 'option-button'
                  }
                  onClick={() =>
                    updateField(
                      'timing',
                      timing,
                    )
                  }
                >
                  {
                    MEASUREMENT_TIMING_LABELS[
                      timing
                    ]
                  }
                </button>
              ))}
            </div>

            <span className="field-help">
              測定日時から自動設定されます。
              手動変更も可能です。
            </span>
          </div>

          {/* 測定した腕 */}

          <div className="form-field">
            <span className="form-label">
              測定した腕
            </span>

            <div
              className="option-grid arm-options"
              role="group"
              aria-label="測定した腕"
            >
              {(
                Object.keys(
                  MEASUREMENT_ARM_LABELS,
                ) as MeasurementArm[]
              ).map((arm) => (
                <button
                  key={arm}
                  type="button"
                  aria-pressed={
                    values.arm === arm
                  }
                  className={
                    values.arm === arm
                      ? 'option-button selected'
                      : 'option-button'
                  }
                  onClick={() =>
                    updateField(
                      'arm',
                      arm,
                    )
                  }
                >
                  {
                    MEASUREMENT_ARM_LABELS[arm]
                  }
                </button>
              ))}
            </div>
          </div>

          {/* メモ */}

          <div className="form-field">
            <label htmlFor="bp-memo">
              メモ
              <span className="optional-label">
                （任意）
              </span>
            </label>

            <textarea
              id="bp-memo"
              className="form-input form-textarea"
              rows={3}
              maxLength={1000}
              placeholder="起床後、服薬前、運動後など"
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
                : '血圧を記録する'}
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