import { NavLink } from 'react-router-dom'

import {
  House,
  CalendarDays,
  CirclePlus,
  ChartNoAxesCombined,
  Settings,
} from 'lucide-react'

const navigationItems = [
  {
    path: '/',
    label: 'ホーム',
    icon: House,
  },
  {
    path: '/calendar',
    label: 'カレンダー',
    icon: CalendarDays,
  },
  {
    path: '/record',
    label: '記録',
    icon: CirclePlus,
  },
  {
    path: '/analysis',
    label: '分析',
    icon: ChartNoAxesCombined,
  },
  {
    path: '/settings',
    label: '設定',
    icon: Settings,
  },
]

export default function BottomNavigation() {
  return (
    <nav
      className="bottom-navigation"
      aria-label="メインナビゲーション"
    >
      <div className="navigation-inner">
        {navigationItems.map((item) => {
          const Icon = item.icon

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `navigation-item ${isActive ? 'active' : ''}`
              }
            >
              <Icon size={24} strokeWidth={1.8} />

              <span className="navigation-label">
                {item.label}
              </span>
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}