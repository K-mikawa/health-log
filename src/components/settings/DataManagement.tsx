import { isNativeBackup, shareBackup } from '../../services/nativeBackup'
import { useState } from 'react'
import BackupGuide from './BackupGuide'
import { DatabaseBackup, Upload } from 'lucide-react'
import { createBackup, parseBackup, restoreBackup } from '../../database/backupRepository'
import type { HealthBackup } from '../../database/backupRepository'
import { downloadFile } from '../../utils/downloadFile'
import { getLocalDateTime } from '../../utils/dateUtils'

export default function DataManagement() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState<{ text: string; data: HealthBackup; name: string } | null>(null)
  async function run(action: () => Promise<void>) {
    setBusy(true); setError(''); setMessage('')
    try { await action() } catch (e) { setError(e instanceof Error ? e.message : '処理に失敗しました') } finally { setBusy(false) }
  }
  function saveBackup() {
    void run(async () => {
      const b = await createBackup()
      const stamp = getLocalDateTime().replace(/:/g, '-').replace('T','_')
      const name = `health-log_${stamp}.json`
      const text = JSON.stringify(b, null, 2)
      if (isNativeBackup) {
        await shareBackup(name, text)
        setMessage('共有先でファイルが保存されたことをご確認ください。')
      } else {
        downloadFile(name, text, 'application/json')
        setMessage('ファイルの保存を開始しました。保存先をご確認ください。')
      }
    })
  }
  return <div className="data-management">
    <BackupGuide/>
    <h3><DatabaseBackup size={19}/> バックアップ</h3>
    <p className="muted-text">血圧・お通じ・設定をひとつのファイルに保存します。</p>
    <button className="primary-button" disabled={busy} onClick={saveBackup}>{isNativeBackup ? 'バックアップを保存・共有' : 'バックアップを保存'}</button>
    <hr/>
    <h3><Upload size={19}/> データ復元</h3>
    <p className="muted-text">以前保存したバックアップファイルを選んでください。復元すると今の記録と設定は置き換わります。先に今の記録も保存してください。</p>
    <input aria-label="バックアップファイルを選択" type="file" accept=".json,application/json" disabled={busy} onChange={e => {
      const file = e.currentTarget.files?.[0]; e.currentTarget.value = ''; setPending(null)
      if (file) void run(async () => { if (file.size > 50 * 1024 * 1024) throw new Error('ファイルは50MB以下にしてください'); const text = await file.text(); setPending({text, data: parseBackup(text), name: file.name}) })
    }}/>
    {pending && <div className="data-preview">
      <strong>復元内容の確認</strong><p>{pending.name}</p>
      <p>血圧：{pending.data.bloodPressureRecords.length}件</p><p>お通じ：{pending.data.bowelRecords.length}件</p>
      <p>排便なし：{pending.data.bowelDailyStatus.filter(s => s.status === 'none').length}日</p>
      <p>日付変更時刻：{pending.data.settings.dayBoundaryHour}:00</p>
      <button className="primary-button" disabled={busy} onClick={() => {
        if (!window.confirm('現在の記録と設定をすべて置き換えます。復元しますか？')) return
        void run(async () => { await restoreBackup(pending.text); setPending(null); setMessage('復元しました。') })
      }}>現在のデータを置き換えて復元</button>
      <button className="secondary-button" disabled={busy} onClick={() => setPending(null)}>キャンセル</button>
    </div>}
    {message && <p role="status" className="form-message success">{message}</p>}
    {error && <p role="alert" className="form-message error">{error}</p>}
  </div>
}
