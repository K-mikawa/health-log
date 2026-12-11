import { getCurrentRecordDate } from '../database/settingsRepository'
import {
  db,
  HealthDatabase,
} from '../database/db'

import {
  addBloodPressure,
  getAllBloodPressure,
  getBloodPressureById,
  updateBloodPressure,
  deleteBloodPressure,
} from '../database/bloodPressureRepository'

import {
  addBowelRecord,
  getAllBowelRecords,
  getBowelRecordById,
  updateBowelRecord,
  deleteBowelRecord,
  markNoBowel,
  clearNoBowel,
  getBowelDayStatus,
} from '../database/bowelRepository'

import {
  getSettings,
  updateSettings,
} from '../database/settingsRepository'

import {
  getLocalDateTime,
  getDateFromDateTime,
  getCurrentTimestamp,
  getMeasurementTiming,
} from './dateUtils'

// ============================================
// 1. テスト結果の型
// ============================================

interface TestResult {
  test: string
  result: 'PASS' | 'FAIL'
  detail: string
}

// ============================================
// 2. 基本動作の自動テスト
// ============================================

export async function runDatabaseTest():
  Promise<TestResult[]> {
    const testDb = new HealthDatabase(
    `HealthLogTest-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    )

  const results: TestResult[] = []

  async function runTest(
    name: string,
    action: () => Promise<void>,
  ) {
    try {
      await action()

      results.push({
        test: name,
        result: 'PASS',
        detail: '',
      })
    } catch (error) {
      results.push({
        test: name,
        result: 'FAIL',

        detail:
          error instanceof Error
            ? error.message
            : String(error),
      })
    }
  }

  function assert(
    condition: boolean,
    message: string,
  ) {
    if (!condition) {
      throw new Error(message)
    }
  }

  try {
    await testDb.open()

    const measuredAt = getLocalDateTime()

    const date = getDateFromDateTime(
      measuredAt,
    )

    const now = getCurrentTimestamp()

    // ========================================
    // 血圧の保存・取得
    // ========================================

    await runTest(
      '血圧データの保存・取得',

      async () => {
        const id =
          await testDb.bloodPressureRecords.add({
            measuredAt,
            date,

            systolic: 125,
            diastolic: 78,
            pulse: 65,

            timing: 'morning',
            arm: 'left',

            memo: 'テスト',

            createdAt: now,
            updatedAt: now,
          })

        const record =
          await testDb.bloodPressureRecords.get(id)

        assert(
          record?.systolic === 125,
          '最高血圧が一致しません',
        )

        assert(
          record?.diastolic === 78,
          '最低血圧が一致しません',
        )
      },
    )

    // ========================================
    // 血圧の更新
    // ========================================

    await runTest(
      '血圧データの更新',

      async () => {
        const record =
        await testDb.bloodPressureRecords
            .toCollection()
            .first()

        if (record?.id === undefined) {
          throw new Error(
            '更新対象が見つかりません',
          )
        }

        await testDb.bloodPressureRecords.update(
          record.id,
          {
            systolic: 130,
          },
        )

        const updated =
          await testDb.bloodPressureRecords.get(
            record.id,
          )

        assert(
          updated?.systolic === 130,
          '更新後の値が一致しません',
        )
      },
    )

    // ========================================
    // 日付検索
    // ========================================

    await runTest(
      '日付による検索',

      async () => {
        const records =
          await testDb.bloodPressureRecords
            .where('date')
            .equals(date)
            .toArray()

        assert(
          records.length === 1,
          '検索件数が一致しません',
        )
      },
    )

    // ========================================
    // お通じの保存
    // ========================================

    await runTest(
      'お通じデータの保存',

      async () => {
        const id =
          await testDb.bowelRecords.add({
            occurredAt: measuredAt,
            date,

            condition: 'excellent',

            memo: 'テスト',

            createdAt: now,
            updatedAt: now,
          })

        const record =
          await testDb.bowelRecords.get(id)

        assert(
          record?.condition === 'excellent',
          'お通じの状態が一致しません',
        )
      },
    )

    // ========================================
    // 日別排便状態
    // ========================================

    await runTest(
      '日別排便状態の保存',

      async () => {
        await testDb.bowelDailyStatus.put({
          date,
          status: 'occurred',
          updatedAt: now,
        })

        const status =
          await testDb.bowelDailyStatus.get(date)

        assert(
          status?.status === 'occurred',
          '日別排便状態が一致しません',
        )
      },
    )

    // ========================================
    // 設定の保存
    // ========================================

    await runTest(
      'アプリ設定の保存',

      async () => {
        await testDb.settings.put({
          id: 1,

          theme: 'system',
          fontSize: 'medium',

          defaultPeriod: '30',

          dayBoundaryHour: 3,
          weekStartsOn: 0,

          systolicThreshold: 135,
          diastolicThreshold: 85,

          showPulse: true,
          showMovingAverage: false,

          updatedAt: now,
        })

        const settings =
          await testDb.settings.get(1)

        assert(
          settings?.defaultPeriod === '30',
          '設定値が一致しません',
        )
      },
    )

    // ========================================
    // トランザクションの取り消し
    // ========================================

    await runTest(
      'トランザクションのロールバック',

      async () => {
        const before =
          await testDb.bowelRecords.count()

        const expectedError =
          new Error('意図的なテストエラー')

        let rollbackDetected = false

        try {
          await testDb.transaction(
            'rw',

            testDb.bowelRecords,
            testDb.bowelDailyStatus,

            async () => {
              await testDb.bowelRecords.add({
                occurredAt: measuredAt,
                date,

                condition: 'normal',

                memo: 'ロールバックテスト',

                createdAt: now,
                updatedAt: now,
              })

              throw expectedError
            },
          )
        } catch (error) {
          if (error !== expectedError) {
            throw error
          }

          rollbackDetected = true
        }

        const after =
          await testDb.bowelRecords.count()

        assert(
          rollbackDetected && before === after,
          '変更が取り消されていません',
        )
      },
    )

    // ========================================
    // データベース再接続後の保持
    // ========================================

    await runTest(
      '再接続後のデータ保持',

      async () => {
        const before =
          await testDb.bloodPressureRecords.count()

        assert(
          before > 0,
          '確認対象のデータがありません',
        )

        testDb.close()

        await testDb.open()

        const after =
          await testDb.bloodPressureRecords.count()

        assert(
          before === after,
          'データが保持されていません',
        )
      },
    )

    // ========================================
    // データの削除
    // ========================================

    await runTest(
      'データの削除',

      async () => {
        const record =
        await testDb.bloodPressureRecords
            .toCollection()
            .first()

        if (record?.id === undefined) {
          throw new Error(
            '削除対象が見つかりません',
          )
        }

        await testDb.bloodPressureRecords.delete(
          record.id,
        )

        const deleted =
          await testDb.bloodPressureRecords.get(
            record.id,
          )

        assert(
          deleted === undefined,
          'データが削除されていません',
        )
      },
    )
  } finally {
    testDb.close()

    await testDb.delete()
  }

  console.table(results)

  return results
}

// ============================================
// 3. 開発者ツール用の操作
// ============================================

export function installDatabaseDebug(): void {
  if (!import.meta.env.DEV) {
    return
  }

  const debugApi = {
    runTests: runDatabaseTest,

    // ========================================
    // 血圧
    // ========================================

    addBloodPressure,

    getBloodPressure:
      getAllBloodPressure,

    getBloodPressureById,

    updateBloodPressure,

    deleteBloodPressure,

    // ========================================
    // お通じ
    // ========================================

    addBowelRecord,

    getBowelRecords:
      getAllBowelRecords,

    getBowelRecordById,

    updateBowelRecord,

    deleteBowelRecord,

    markNoBowel,

    clearNoBowel,

    getBowelDayStatus,

    // ========================================
    // 設定
    // ========================================

    getSettings,

    updateSettings,

    // ========================================
    // テスト用血圧データの追加
    // ========================================

    async addSampleBloodPressure() {
      const measuredAt = getLocalDateTime()

      return await addBloodPressure({
        measuredAt,

        systolic: 125,
        diastolic: 78,
        pulse: 65,

        timing:
          getMeasurementTiming(measuredAt),

        arm: 'left',

        memo: '[TEST] サンプル血圧',
      })
    },

    // ========================================
    // テスト用お通じデータの追加
    // ========================================

    async addSampleBowel() {
      return await addBowelRecord({
        occurredAt: getLocalDateTime(),

        condition: 'excellent',

        memo: '[TEST] サンプルお通じ',
      })
    },

    // ========================================
    // テスト用データのみ削除
    // ========================================

    async removeSampleData() {
      const bloodPressureRecords =
        await db.bloodPressureRecords
          .filter(
            (record) =>
              record.memo.startsWith('[TEST]'),
          )
          .toArray()

      for (
        const record of bloodPressureRecords
      ) {
        if (record.id !== undefined) {
          await deleteBloodPressure(
            record.id,
          )
        }
      }

      const bowelRecords =
        await db.bowelRecords
          .filter(
            (record) =>
              record.memo.startsWith('[TEST]'),
          )
          .toArray()

      for (const record of bowelRecords) {
        if (record.id !== undefined) {
          await deleteBowelRecord(
            record.id,
          )
        }
      }

      return {
        removedBloodPressure:
          bloodPressureRecords.length,

        removedBowel:
          bowelRecords.length,
      }
    },

    // ========================================
    // 今日の日付
    // ========================================

    today: getCurrentRecordDate,

    // ========================================
    // データ件数
    // ========================================

    async counts() {
      return {
        bloodPressure:
          await db.bloodPressureRecords.count(),

        bowel:
          await db.bowelRecords.count(),

        bowelDailyStatus:
          await db.bowelDailyStatus.count(),

        settings:
          await db.settings.count(),
      }
    },
  }

  Object.assign(window, {
    healthDebug: debugApi,
  })

  console.info(
    '健康記録：データベースデバッグ機能が有効です',
  )

  console.info(
    'healthDebug.runTests() で基本テストを実行できます',
  )
}