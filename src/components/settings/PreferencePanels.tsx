import { isNativeNotifications, requestNativeNotificationPermission } from '../../services/nativeNotifications'
import { useState } from 'react'
import type { AppSettings, Period, Theme, FontSize } from '../../types/health'
import { PERIOD_OPTIONS } from '../../types/health'
import { updateSettings, type SettingsUpdate } from '../../database/settingsRepository'
import { defaultReminders, reminderKeys, reminderLabels } from '../../services/reminders'

export default function PreferencePanels({ settings, section }: { settings: AppSettings; section: string }) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [sys, setSys] = useState(String(settings.systolicThreshold))
  const [dia, setDia] = useState(String(settings.diastolicThreshold))
  const [permission, setPermission] = useState('')
  const reminders = settings.reminders ?? defaultReminders()
  async function save(updates: SettingsUpdate) {
    setBusy(true); setMessage('')
    try { await updateSettings(updates); setMessage('保存しました') }
    catch (error) { setMessage(error instanceof Error ? error.message : '保存できませんでした') }
    finally { setBusy(false) }
  }
  async function requestPermission() {
    if (isNativeNotifications) {
      try { setPermission(await requestNativeNotificationPermission() ? '通知を許可しました' : '端末の設定から通知を許可してください。') } catch { setPermission('通知権限を確認できませんでした。') }
      return
    }
    if (!('Notification' in window) || !window.isSecureContext) { setPermission('この環境ではOS通知を利用できません。アプリ内通知は利用できます。'); return }
    try { const result = await Notification.requestPermission(); setPermission(result === 'granted' ? '通知を許可しました' : '通知が許可されていません。アプリ内通知は利用できます。') }
    catch { setPermission('OS通知を利用できません。アプリ内通知は利用できます。') }
  }
  return <fieldset className="preferences" disabled={busy}>
    {section === 'display' && <>
      <label>テーマ<select value={settings.theme} onChange={e => void save({theme: e.target.value as Theme})}><option value="system">端末に合わせる</option><option value="light">ライト</option><option value="dark">ダーク</option></select></label>
      <label>文字サイズ<select value={settings.fontSize} onChange={e => void save({fontSize: e.target.value as FontSize})}><option value="small">小</option><option value="medium">中</option><option value="large">大</option></select></label>
      <label>初期表示期間<select value={settings.defaultPeriod} onChange={e => void save({defaultPeriod: e.target.value as Period})}>{PERIOD_OPTIONS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}</select></label>
      <label>週の開始曜日<select value={settings.weekStartsOn} onChange={e => void save({weekStartsOn: e.target.value === '1' ? 1 : 0})}><option value="0">日曜日</option><option value="1">月曜日</option></select></label>
      <label>日付変更時刻<select value={settings.dayBoundaryHour} onChange={e => { const hour = Number(e.target.value); if (window.confirm('過去の記録日も再計算します。排便なしと排便記録が重なる場合は排便記録を優先します。変更しますか？')) void save({dayBoundaryHour: hour}) }}>{Array.from({length:24}, (_,h) => <option key={h} value={h}>{String(h).padStart(2,'0')}:00</option>)}</select></label>
      <p className="muted-text">この時刻より前の記録は前日扱いになります。実際の測定日時は変わりません。</p>
      <label>脈拍を初期表示<input type="checkbox" checked={settings.showPulse} onChange={e => void save({showPulse:e.target.checked})}/></label>
      <label>移動平均を初期表示<input type="checkbox" checked={settings.showMovingAverage} onChange={e => void save({showMovingAverage:e.target.checked})}/></label>
    </>}
    {section === 'blood-pressure' && <>
      <p className="muted-text">分析で基準値以上の測定回数を集計するための設定です。診断や個人の治療目標ではありません。</p>
      <label>収縮期血圧（mmHg）<input type="number" min="1" max="400" step="1" value={sys} onChange={e => setSys(e.target.value)}/></label>
      <label>拡張期血圧（mmHg）<input type="number" min="1" max="400" step="1" value={dia} onChange={e => setDia(e.target.value)}/></label>
      <button className="primary-button" onClick={() => void save({systolicThreshold:Number(sys),diastolicThreshold:Number(dia)})}>保存する</button>
      <button className="secondary-button" onClick={() => {setSys('135');setDia('85');void save({systolicThreshold:135,diastolicThreshold:85})}}>初期値に戻す（135 / 85）</button>
    </>}
    {section === 'notifications' && <>
      <p className="muted-text">{isNativeNotifications ? '未記録の項目を指定時刻に通知します。今後30日分を予約し、アプリを開くたびに更新します。端末の省電力設定などにより遅れる場合があります。' : '未記録の場合のみ、各項目につき記録日ごとに1回お知らせします。アプリを閉じている間やバックグラウンドでは通知を保証できません。開いた際に未通知の項目を確認します。'}</p>
      {reminderKeys.map(key => <div className="reminder-rule" key={key}>
        <label>{reminderLabels[key]}<input type="checkbox" checked={reminders[key].enabled} onChange={e => void save({reminders:{...reminders,[key]:{...reminders[key],enabled:e.target.checked}}})}/></label>
        <label>通知時刻<input type="time" value={reminders[key].time} onChange={e => {if(e.target.value) void save({reminders:{...reminders,[key]:{...reminders[key],time:e.target.value}}})}}/></label>
        <p className="muted-text">{key==='morning'?'起床後、排尿後、朝食・服薬前に。':key==='night'?'就寝前に、毎日なるべく同じ条件で。':'排便後に記録し、夜に記録漏れを確認しましょう。'}</p>
      </div>)}
      <button className="secondary-button" onClick={() => void requestPermission()}>OS通知を許可する</button>
      <p role="status" className="muted-text">{permission}</p>
    </>}
    <p role="status" className="muted-text">{message}</p>
  </fieldset>
}
