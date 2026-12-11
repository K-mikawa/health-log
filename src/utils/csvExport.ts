import type { HealthBackup } from '../database/backupRepository'
import { BOWEL_CONDITIONS, BOWEL_AMOUNTS, MEASUREMENT_ARM_LABELS, MEASUREMENT_TIMING_LABELS } from '../types/health'
export function encodeCsv(rows: (string | number | null | undefined)[][]): string {
  return '\uFEFF' + rows.map(row => row.map(value => {
    let s = String(value ?? '')
    if (typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s
    return '"' + s.replace(/"/g, '""') + '"'
  }).join(',')).join('\r\n') + '\r\n'
}
export function bloodPressureCsv(b: HealthBackup) {
  return encodeCsv([['記録日','測定日時','収縮期血圧(mmHg)','拡張期血圧(mmHg)','脈拍(bpm)','時間帯','測定腕','メモ'], ...b.bloodPressureRecords.map(r => [r.date,r.measuredAt,r.systolic,r.diastolic,r.pulse,MEASUREMENT_TIMING_LABELS[r.timing],MEASUREMENT_ARM_LABELS[r.arm],r.memo])])
}
export function bowelCsv(b: HealthBackup) {
  return encodeCsv([['記録日','排便日時','記録状態','お通じの状態','量','メモ'], ...b.bowelRecords.map(r => [r.date,r.occurredAt,'排便あり',BOWEL_CONDITIONS[r.condition].label,r.amount ? BOWEL_AMOUNTS[r.amount].label : '',r.memo]), ...b.bowelDailyStatus.filter(s => s.status === 'none').map(s => [s.date,'','排便なし','','',''])])
}
export function downloadFile(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }))
  const a = document.createElement('a'); a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 30000)
}
