'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface NavItem {
  href: string
  label: string
  icon: string
  adminOnly?: boolean
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: '🏠' },
  { href: '/producers', label: 'Productores', icon: '👨‍🌾' },
  { href: '/dds', label: 'DDS / EUDR', icon: '📋' },
  { href: '/audit', label: 'Auditoría', icon: '🔍', adminOnly: true },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 bg-primary-900 min-h-screen flex flex-col text-white">
      {/* Logo / Brand */}
      <div className="px-6 py-5 border-b border-primary-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-adg-gold flex items-center justify-center text-white font-bold text-sm">
            ADG
          </div>
          <div>
            <p className="font-bold text-sm leading-tight">Agro Dignity</p>
            <p className="text-xs text-primary-300 leading-tight">EUDR Platform</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4">
        <ul className="space-y-1">
          {navItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-primary-700 text-white'
                      : 'text-primary-200 hover:bg-primary-800 hover:text-white'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="px-6 py-4 border-t border-primary-800">
        <p className="text-xs text-primary-400">Honduras · EUDR 2023/1115</p>
        <p className="text-xs text-primary-500 mt-0.5">v0.1.0</p>
      </div>
    </aside>
  )
}
