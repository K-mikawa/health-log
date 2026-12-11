import { describe, expect, it } from 'vitest'
import { getDateFromDateTime, getToday, getRecordDayEndTimestamp, validateDayBoundaryHour } from './dateUtils'

describe('記録日の切り替え', () => {
  it.each([
    ['2026-12-12T00:00', '2026-12-11'],
    ['2026-12-12T01:00', '2026-12-11'],
    ['2026-12-12T02:59', '2026-12-11'],
    ['2026-12-12T03:00', '2026-12-12'],
    ['2027-01-01T02:59', '2026-12-31'],
    ['2028-03-01T01:00', '2028-02-29'],
  ])('%s → %s', (input, expected) => {
    expect(getDateFromDateTime(input)).toBe(expected)
  })
  it('設定変更', () => {
    expect(getDateFromDateTime('2026-12-12T01:00', 0)).toBe('2026-12-12')
    expect(getDateFromDateTime('2026-12-12T04:00', 5)).toBe('2026-12-11')
  })
  it('現在の記録日', () => {
    expect(getToday(3, new Date(2026, 11, 12, 2, 59))).toBe('2026-12-11')
  })
  it('記録日の終了時刻', () => {
    expect(getRecordDayEndTimestamp('2026-12-11', 3)).toBe(new Date(2026, 11, 12, 2, 59, 59, 999).getTime())
  })
  it('不正な時刻を拒否', () => {
    for (const hour of [-1, 24, 1.5, NaN]) expect(() => validateDayBoundaryHour(hour)).toThrow()
  })
})
