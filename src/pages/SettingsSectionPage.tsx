import UsageGuide from '../components/settings/UsageGuide'
import DataManagement from '../components/settings/DataManagement'
import HealthGuide from '../components/settings/HealthGuide'
import PreferencePanels from '../components/settings/PreferencePanels'
import { useAppSettings } from '../hooks/useHealthData'
import { ArrowLeft } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { settingsSections } from '../components/settings/settingsSections'
import '../styles/settings.css'

export default function SettingsSectionPage() {
  const settings = useAppSettings()
  const { section } = useParams()
  const item = settingsSections.find((entry) => entry.path === section)
  if (!item) return <Navigate to="/settings" replace />
  const Icon = item.icon
  return (
    <div className="page-container">
      <Link to="/settings" className="settings-back"><ArrowLeft size={19} />設定に戻る</Link>
      <div className="page-heading">
        <h2>{item.title}</h2>
        <p>{item.description}</p>
      </div>
      <section className="panel">
        <div className="panel-heading"><Icon size={21} /><h3>{item.title}</h3></div>
        {['display', 'blood-pressure', 'notifications'].includes(item.path) ? (settings ? <PreferencePanels key={item.path} settings={settings} section={item.path} /> : <p>読み込み中...</p>) : item.path === 'usage' ? <UsageGuide /> : item.path === 'guide' ? <HealthGuide /> : item.path === 'data' ? <DataManagement /> : item.path === 'about' ? (
          <>
            <div className="information-row"><span>アプリ名</span><strong>まいにち健康記録</strong></div>
            <div className="information-row"><span>バージョン</span><strong>{__APP_VERSION__}</strong></div>
            <div className="information-row"><span>データ保存方式</span><strong>端末内（IndexedDB）</strong></div>
            <p className="muted-text">ブラウザのデータを削除すると記録が失われる場合があります。定期的にバックアップを保存してください。</p>
            <p className="muted-text">記録は端末内に保存され、自動同期されません。保存したバックアップファイルから記録と設定を復元できます。通知はアプリを閉じている間は保証されません。本アプリは診断を行うものではありません。</p>
            <Link className="secondary-button" to="/settings/data">データ管理を開く</Link>
          </>
        ) : (
          <>
            <p className="muted-text">以下の機能は今後実装予定です。現在は変更できません。</p>
            <ul className="settings-planned-list">
              {item.items.map((label) => <li key={label}>{label}</li>)}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
