import {
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom'

import AppLayout from './components/layout/AppLayout'

import HomePage from './pages/HomePage'
import CalendarPage from './pages/CalendarPage'
import RecordPage from './pages/RecordPage'
import AnalysisPage from './pages/AnalysisPage'
import SettingsPage from './pages/SettingsPage'
import SettingsSectionPage from './pages/SettingsSectionPage'

// ============================================
// アプリケーション
// ============================================

export default function App() {
  const location = useLocation()
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route
          index
          element={<HomePage />}
        />

        <Route
          path="calendar"
          element={<CalendarPage />}
        />

        <Route
          path="record"
          element={<RecordPage key={location.search} />}
        />

        <Route
          path="analysis"
          element={<AnalysisPage key={location.search} />}
        />

        <Route
          path="settings"
          element={<SettingsPage />}
        />

        <Route path="settings/:section" element={<SettingsSectionPage />} />

        {/* 存在しないURLへの対応 */}

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Route>
    </Routes>
  )
}