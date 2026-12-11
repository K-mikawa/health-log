import { describe, expect, it } from 'vitest'
import { defaultReminders, reminderDue, reminderToken } from './reminders'
import type { AppSettings } from '../types/health'
const settings: AppSettings = { id:1, theme:'system', fontSize:'medium', defaultPeriod:'30', dayBoundaryHour:3, weekStartsOn:0, systolicThreshold:135, diastolicThreshold:85, showPulse:true, showMovingAverage:false, updatedAt:'', reminders:defaultReminders() }
describe('reminders', () => {
  it('defaults to disabled', () => expect(reminderDue(settings,'morning',new Date(2026,11,11,10))).toBe(false))
  it('uses the record day across midnight', () => {
    const enabled = {...settings, reminders:{...defaultReminders(),night:{enabled:true,time:'22:00'}}}
    expect(reminderDue(enabled,'night',new Date(2026,11,12,1))).toBe(true)
    expect(reminderDue(enabled,'night',new Date(2026,11,12,3))).toBe(false)
    expect(reminderToken(enabled,'night',new Date(2026,11,12,1))).toContain('2026-12-11')
  })
})
