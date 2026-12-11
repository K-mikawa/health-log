import { createRoot } from 'react-dom/client'

import ChartTest from './ChartTest'

// ============================================
// 既存アプリのCSSを読み込む
// ============================================

import './index.css'
import './styles/home.css'
import './styles/record.css'
import './styles/calendar.css'
import './styles/analysis.css'

// ============================================
// テスト画面の起動
// ============================================

const rootElement =
  document.getElementById('root')

if (!rootElement) {
  throw new Error('root element not found')
}

createRoot(rootElement).render(
  <ChartTest />,
)