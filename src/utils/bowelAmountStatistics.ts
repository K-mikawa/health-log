import {
  BOWEL_AMOUNTS,
  BOWEL_AMOUNT_OPTIONS,
  BOWEL_CONDITIONS,
  DEFAULT_BOWEL_AMOUNT,
} from '../types/health'

import type {
  BowelAmount,
  BowelCondition,
  BowelRecord,
} from '../types/health'

export function isValidBowelAmount(
  value: unknown,
): value is BowelAmount {
  return (
    value === 'small' ||
    value === 'medium' ||
    value === 'large'
  )
}

export function getBowelAmountLabel(
  amount?: BowelAmount | null,
): string {
  if (!isValidBowelAmount(amount)) {
    return '未設定'
  }

  return BOWEL_AMOUNTS[amount].label
}

export function getBowelAmountScale(
  amount?: BowelAmount | null,
): number {
  const resolvedAmount = isValidBowelAmount(amount)
    ? amount
    : DEFAULT_BOWEL_AMOUNT

  return BOWEL_AMOUNTS[resolvedAmount].scale
}

export function getBowelStampSize(
  baseSize: number,
  amount?: BowelAmount | null,
): number {
  return Math.round(
    baseSize * getBowelAmountScale(amount),
  )
}

// 同じ状態の記録が複数ある場合の代表サイズ
export function getLargestBowelAmount(
  records: BowelRecord[],
  condition?: BowelCondition,
): BowelAmount | null {
  const filteredRecords = condition
    ? records.filter(
        (record) => record.condition === condition,
      )
    : records

  const amounts = filteredRecords
    .map((record) => record.amount)
    .filter(isValidBowelAmount)

  if (amounts.includes('large')) {
    return 'large'
  }

  if (amounts.includes('medium')) {
    return 'medium'
  }

  if (amounts.includes('small')) {
    return 'small'
  }

  return null
}

export interface BowelAmountStatistics {
  totalCount: number
  recordedCount: number
  unknownCount: number

  distribution: {
    amount: BowelAmount
    label: string
    color: string
    count: number
    percentage: number
  }[]
}

export function summarizeBowelAmounts(
  records: BowelRecord[],
): BowelAmountStatistics {
  const counts: Record<BowelAmount, number> = {
    small: 0,
    medium: 0,
    large: 0,
  }

  let unknownCount = 0

  for (const record of records) {
    if (isValidBowelAmount(record.amount)) {
      counts[record.amount] += 1
    } else {
      unknownCount += 1
    }
  }

  const recordedCount =
    records.length - unknownCount

  return {
    totalCount: records.length,
    recordedCount,
    unknownCount,

    distribution: BOWEL_AMOUNT_OPTIONS.map(
      ({ value, label }) => ({
        amount: value,
        label,
        color: BOWEL_AMOUNTS[value].color,
        count: counts[value],

        percentage:
          recordedCount > 0
            ? (counts[value] / recordedCount) * 100
            : 0,
      }),
    ),
  }
}

export function summarizeBowelConditionAmounts(
  records: BowelRecord[],
) {
  const conditions = Object.keys(
    BOWEL_CONDITIONS,
  ) as BowelCondition[]

  return conditions.map((condition) => {
    const filteredRecords = records.filter(
      (record) => record.condition === condition,
    )

    const statistics =
      summarizeBowelAmounts(filteredRecords)

    return {
      condition,
      label: BOWEL_CONDITIONS[condition].label,
      color: BOWEL_CONDITIONS[condition].color,

      small: statistics.distribution[0].count,
      medium: statistics.distribution[1].count,
      large: statistics.distribution[2].count,

      unknown: statistics.unknownCount,
      total: statistics.totalCount,
    }
  })
}