import appIcon from '../../assets/app-icon.png'

export default function Header() {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-brand">
          <div className="header-logo">
            <img src={appIcon} alt="" width={42} height={42} />
          </div>

          <div>
            <h1 className="header-title">まいにち健康記録</h1>

            <p className="header-subtitle">
              血圧・お通じ管理
            </p>
          </div>
        </div>
      </div>
    </header>
  )
}