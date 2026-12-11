import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'

import App from './App'

import { db } from './database/db'

import {
  initializeSettings,
} from './database/settingsRepository'

import {
  installDatabaseDebug,
} from './utils/databaseTest'

import './index.css'

// ============================================
// 1. Reactの表示領域
// ============================================

const rootElement =
  document.getElementById('root')

if (!rootElement) {
  throw new Error(
    'Reactの表示領域が見つかりません',
  )
}

const root = createRoot(rootElement)

// ============================================
// 2. アプリの初期化
// ============================================

async function initializeApp() {
  try {
    // データベースを開く

    await db.open()

    // アプリ設定を初期化

    await initializeSettings()

    // 開発時のみデバッグ機能を有効化

    if (import.meta.env.DEV) {
      installDatabaseDebug()
    }

    // Reactを起動

    root.render(
      <StrictMode>
        <HashRouter>
          <App />
        </HashRouter>
      </StrictMode>,
    )
  } catch (error) {
    console.error(
      'アプリの初期化に失敗しました',
      error,
    )

    root.render(
      <div className="app-shell">
        <main className="app-main">
          <section className="panel">
            <h2>
              アプリを起動できませんでした
            </h2>

            <p className="muted-text">
              データベースを開けない可能性があります。
              ブラウザの設定や空き容量を確認してください。
            </p>

            <p className="muted-text">
              {
                error instanceof Error
                  ? error.message
                  : String(error)
              }
            </p>

            <button
              type="button"
              className="primary-button"
              onClick={() =>
                window.location.reload()
              }
            >
              再読み込み
            </button>
          </section>
        </main>
      </div>,
    )
  }
}

// ============================================
// 3. アプリ起動
// ============================================

void initializeApp()