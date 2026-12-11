import type { ReminderSettings } from '../services/reminders'

export type MeasurementTiming =
  | 'morning'
  | 'afternoon'
  | 'evening'
  | 'night'
  | 'other'

export type MeasurementArm =
  | 'left'
  | 'right'
  | 'unknown'

export interface BloodPressureInput {
  measuredAt: string
  systolic: number
  diastolic: number
  pulse: number | null
  timing: MeasurementTiming
  arm: MeasurementArm
  memo: string
}

export interface BloodPressureRecord
  extends BloodPressureInput {
  id?: number
  date: string
  createdAt: string
  updatedAt: string
}

export type BowelCondition =
  | 'excellent'
  | 'normal'
  | 'hard'
  | 'diarrhea'

// 排便量
export type BowelAmount =
  | 'small'
  | 'medium'
  | 'large'

export interface BowelInput {
  occurredAt: string
  condition: BowelCondition

  // 過去の記録との互換性を維持
  amount?: BowelAmount | null

  memo: string
}

export interface BowelRecord extends BowelInput {
  id?: number
  date: string
  createdAt: string
  updatedAt: string
}

export type BowelDayStatus =
  | 'occurred'
  | 'none'

export interface BowelDailyStatus {
  date: string
  status: BowelDayStatus
  updatedAt: string
}

export type Period =
  | '7'
  | '14'
  | '30'
  | '90'
  | '180'
  | '365'
  | 'all'

export const PERIOD_OPTIONS: {
  value: Period
  label: string
}[] = [
  { value: '7', label: '7日' },
  { value: '14', label: '14日' },
  { value: '30', label: '30日' },
  { value: '90', label: '90日' },
  { value: '180', label: '180日' },
  { value: '365', label: '1年' },
  { value: 'all', label: '全期間' },
]

export type Theme =
  | 'light'
  | 'dark'
  | 'system'

export type FontSize =
  | 'small'
  | 'medium'
  | 'large'

export interface AppSettings {
  id: number
  theme: Theme
  fontSize: FontSize
  defaultPeriod: Period
  reminders?: ReminderSettings
  dayBoundaryHour: number
  weekStartsOn: 0 | 1
  systolicThreshold: number
  diastolicThreshold: number
  showPulse: boolean
  showMovingAverage: boolean
  updatedAt: string
}

export const MEASUREMENT_TIMING_LABELS: Record<
  MeasurementTiming,
  string
> = {
  morning: '朝',
  afternoon: '昼',
  evening: '夕方',
  night: '夜',
  other: 'その他',
}

export const MEASUREMENT_ARM_LABELS: Record<
  MeasurementArm,
  string
> = {
  left: '左腕',
  right: '右腕',
  unknown: '指定なし',
}

export const BOWEL_CONDITIONS: Record<
  BowelCondition,
  {
    label: string
    emoji: string
    color: string
  }
> = {
  excellent: {
    label: '快便',
    emoji: '😄',
    color: '#e45b65',
  },

  normal: {
    label: '普通',
    emoji: '🙂',
    color: '#e99a36',
  },

  hard: {
    label: '硬め',
    emoji: '😣',
    color: '#4bafd6',
  },

  diarrhea: {
    label: '下痢',
    emoji: '😩',
    color: '#9870c9',
  },
}

// 排便量の選択肢
export const BOWEL_AMOUNT_OPTIONS: {
  value: BowelAmount
  label: string
}[] = [
  { value: 'small', label: '小' },
  { value: 'medium', label: '中' },
  { value: 'large', label: '大' },
]

// 排便量ごとの表示設定
export const BOWEL_AMOUNTS: Record<
  BowelAmount,
  {
    label: string
    scale: number
    color: string
  }
> = {
  small: {
    label: '小',
    scale: 0.75,
    color: '#a9d9d2',
  },

  medium: {
    label: '中',
    scale: 1.0,
    color: '#268b80',
  },

  large: {
    label: '大',
    scale: 1.25,
    color: '#195f57',
  },
}

export const DEFAULT_BOWEL_AMOUNT: BowelAmount =
  'medium'