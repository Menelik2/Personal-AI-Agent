import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  MessageSquare,
  Bot,
  Brain,
  Search,
  CalendarClock,
  History,
  Plug,
  Bell,
  Key,
  Shield,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useState } from 'react'

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
  { to: '/chat', icon: MessageSquare, label: 'AI Chat' },
  { to: '/agents', icon: Bot, label: 'Agent Builder' },
  { to: '/memory', icon: Brain, label: 'Memory Center' },
  { to: '/research', icon: Search, label: 'Research' },
  { to: '/tasks', icon: CalendarClock, label: 'Automation' },
  { to: '/activity', icon: History, label: 'Activity' },
  { to: '/integrations', icon: Plug, label: 'Apps' },
  { to: '/notifications', icon: Bell, label: 'Notifications' },
  { to: '/providers', icon: Key, label: 'API Providers' },
  { to: '/privacy', icon: Shield, label: 'Privacy' },
  { to: '/usage', icon: BarChart3, label: 'Usage' },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={cn(
        'flex flex-col h-screen border-r border-border bg-surface transition-all duration-300',
        collapsed ? 'w-[72px]' : 'w-64'
      )}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gold-gradient flex items-center justify-center">
              <span className="text-background font-bold text-sm">N</span>
            </div>
            <span className="font-semibold text-lg tracking-tight text-gold-gradient">NEXA</span>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-md hover:bg-muted text-muted-foreground"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-text'
              )
            }
          >
            <item.icon size={20} className="shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-border">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-text"
        >
          <Settings size={20} />
          {!collapsed && <span>Settings</span>}
        </NavLink>
      </div>
    </aside>
  )
}
