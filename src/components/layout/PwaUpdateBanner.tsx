import { useRegisterSW } from 'virtual:pwa-register/react'
import { useState } from 'react'

export default function PwaUpdateBanner() {
  const { needRefresh: [needRefresh, setNeedRefresh], offlineReady: [offlineReady, setOfflineReady], updateServiceWorker } = useRegisterSW({
    onRegisterError(error) { console.error('オフライン機能の登録に失敗しました', error) },
  })
  const [error, setError] = useState(false)
  if (!needRefresh && !offlineReady) return null
  return <section className="panel pwa-update" role="status">
    <strong>{needRefresh ? '新しいバージョンがあります' : 'オフラインで利用できます'}</strong>
    <p className="muted-text">{needRefresh ? '入力途中の記録を保存してから更新してください。' : '通信がなくても、この端末で記録を続けられます。'}</p>
    {error && <p>更新できませんでした。通信状態を確認してください。</p>}
    <div className="pwa-update-actions">
      {needRefresh && <button className="primary-button" onClick={() => { if (window.confirm('入力途中の内容は失われます。更新しますか？')) void updateServiceWorker(true).catch(() => setError(true)) }}>更新する</button>}
      <button className="secondary-button" onClick={() => { setNeedRefresh(false); setOfflineReady(false) }}>{needRefresh ? 'あとで' : '閉じる'}</button>
    </div>
  </section>
}
