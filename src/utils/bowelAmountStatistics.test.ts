import { describe, expect, it } from 'vitest'
import type { BowelRecord } from '../types/health'
import { summarizeBowelAmounts, getLargestBowelAmount, getBowelStampSize } from './bowelAmountStatistics'
const record = (amount?: BowelRecord['amount']): BowelRecord => ({ occurredAt: '2026-12-11T08:00', date: '2026-12-11', condition: 'normal', amount, memo: '', createdAt: '', updatedAt: '' })
describe('排便量', () => {
  it('未設定を割合から除外する', () => {
    const result = summarizeBowelAmounts([record('small'), record('large'), record()])
    expect(result.unknownCount).toBe(1)
    expect(result.distribution.map(x => x.percentage)).toEqual([50, 0, 50])
  })
  it('最大の量を選ぶ', () => expect(getLargestBowelAmount([record('small'), record('large')])).toBe('large'))
  it('未設定は中サイズで表示する', () => expect(getBowelStampSize(40)).toBe(40))
  it('サイズを変える', () => expect(['small', 'medium', 'large'].map(x => getBowelStampSize(40, x as BowelRecord['amount']))).toEqual([30,40,50]))
})
