import { defaultReminders, reminderKeys } from '../services/reminders'
import { db } from './db'
import { reclassifyRecordDays } from './dayBoundary'
import { DEFAULT_DAY_BOUNDARY_HOUR, validateDayBoundaryHour, getToday } from '../utils/dateUtils'

import type {
  AppSettings,
} from '../types/health'

import {
  PERIOD_OPTIONS,
} from '../types/health'

import {
  getCurrentTimestamp,
} from '../utils/dateUtils'

// ============================================
// 1. 設定データの固定ID
// ============================================

const SETTINGS_ID = 1

// ============================================
// 2. 初期設定
// ============================================

export function createDefaultSettings():
  AppSettings {
  return {
    id: SETTINGS_ID,

    reminders: defaultReminders(),
    theme: 'light',
    fontSize: 'medium',

    defaultPeriod: '30',

    dayBoundaryHour: DEFAULT_DAY_BOUNDARY_HOUR,
    weekStartsOn: 0,

    systolicThreshold: 135,
    diastolicThreshold: 85,

    showPulse: true,
    showMovingAverage: false,

    updatedAt: getCurrentTimestamp(),
  }
}

// ============================================
// 3. 設定データの検証
// ============================================

export function validateSettings(
  settings: AppSettings,
): void {
  validateDayBoundaryHour(settings.dayBoundaryHour)
  if (settings.reminders) {
    for (const key of reminderKeys) {
      const rule = settings.reminders[key]
      if (!rule || typeof rule.enabled !== 'boolean' || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rule.time)) throw new Error('通知設定が正しくありません')
    }
  }
  if (
    ![
      'light',
      'dark',
      'system',
    ].includes(settings.theme)
  ) {
    throw new Error(
      'テーマの設定が正しくありません',
    )
  }

  if (
    ![
      'small',
      'medium',
      'large',
    ].includes(settings.fontSize)
  ) {
    throw new Error(
      '文字サイズの設定が正しくありません',
    )
  }

  if (
    !PERIOD_OPTIONS.some(
      (option) =>
        option.value === settings.defaultPeriod,
    )
  ) {
    throw new Error(
      '初期表示期間が正しくありません',
    )
  }

  if (
    settings.weekStartsOn !== 0 &&
    settings.weekStartsOn !== 1
  ) {
    throw new Error(
      '週の開始曜日が正しくありません',
    )
  }

  if (
    !Number.isInteger(
      settings.systolicThreshold,
    ) ||
    !Number.isInteger(
      settings.diastolicThreshold,
    ) ||
    settings.diastolicThreshold < 1 ||
    settings.systolicThreshold > 400 ||
    settings.systolicThreshold <=
      settings.diastolicThreshold
  ) {
    throw new Error(
      '血圧の基準値が正しくありません',
    )
  }

  if (
    typeof settings.showPulse !== 'boolean' ||
    typeof settings.showMovingAverage !== 'boolean'
  ) {
    throw new Error(
      'グラフの表示設定が正しくありません',
    )
  }
}

// ============================================
// 4. 設定の初期化
// ============================================

export async function initializeSettings():
  Promise<AppSettings> {
  return await db.transaction(
    'rw',

    db.settings,

    async () => {
      const existingSettings =
        await db.settings.get(SETTINGS_ID)

      if (existingSettings) {
        return existingSettings
      }

      const defaultSettings =
        createDefaultSettings()

      await db.settings.add(
        defaultSettings,
      )

      return defaultSettings
    },
  )
}

// ============================================
// 5. 設定の取得
// ============================================

export async function getSettings():
  Promise<AppSettings> {
  const settings =
    await db.settings.get(SETTINGS_ID)

  return settings ?? createDefaultSettings()
}

// ============================================
// 6. 設定の部分更新
// ============================================

export type SettingsUpdate = Partial<
  Omit<AppSettings, 'id' | 'updatedAt'>
>

export async function updateSettings(
  updates: SettingsUpdate,
): Promise<AppSettings> {
  return await db.transaction(
    'rw',

    [db.settings, db.bloodPressureRecords, db.bowelRecords, db.bowelDailyStatus],

    async () => {
      const currentSettings =
        await db.settings.get(SETTINGS_ID) ??
        createDefaultSettings()

      const newSettings: AppSettings = {
        ...currentSettings,
        ...updates,

        id: SETTINGS_ID,

        updatedAt: getCurrentTimestamp(),
      }

      validateSettings(newSettings)

      if (newSettings.dayBoundaryHour !== currentSettings.dayBoundaryHour) {
        await reclassifyRecordDays(db, newSettings.dayBoundaryHour)
      }
      await db.settings.put(newSettings)

      return newSettings
    },
  )
}

// ============================================
// 7. 設定の初期化・リセット
// ============================================

export async function resetSettings():
  Promise<AppSettings> {
  const defaultSettings =
    createDefaultSettings()

  return updateSettings(defaultSettings)
}

export async function getCurrentRecordDate(): Promise<string> {
  return getToday((await getSettings()).dayBoundaryHour)
}
