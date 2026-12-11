import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { settingsSections } from '../components/settings/settingsSections'
import '../styles/settings.css'

export default function SettingsPage() {
  return (
    <div className="page-container">
      <div className="page-heading">
        <h2>設定</h2>
        <p>アプリの表示とデータを管理</p>
      </div>
      <section className="panel settings-panel" aria-label="設定カテゴリー">
        {settingsSections.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.path} to={`/settings/${item.path}`} className="setting-item">
              <div className="setting-icon"><Icon size={22} /></div>
              <div className="setting-content">
                <strong>{item.title}</strong>
                <span>{item.description}</span>
              </div>
              <ChevronRight size={18} className="settings-chevron" />
            </Link>
          )
        })}
      </section>
      <p className="settings-footer muted-text">まいにち健康記録　Version {__APP_VERSION__}</p>
    </div>
  )
}
