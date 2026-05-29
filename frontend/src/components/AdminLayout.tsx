import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { Button } from './ui/button'
import { cn } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

const navItems = [
  { path: '/admin', label: 'nav.dashboard' },
  { path: '/admin/sessions', label: 'nav.sessions' },
  { path: '/admin/buyers', label: 'nav.buyers' },
  { path: '/admin/accounts', label: 'nav.accounts' },
  { path: '/admin/settings', label: 'nav.settings' },
]

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation()
  const location = useLocation()
  const navigate = useNavigate()
  const { admin, logout } = useAuthStore()

  const handleLogout = () => {
    logout()
    navigate('/admin/login')
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      {/* Sidebar */}
      <aside className="w-full md:w-56 border-b md:border-b-0 md:border-r flex-shrink-0">
        <div className="p-4 border-b">
          <h1 className="font-bold text-lg">🍱 Lunchbox</h1>
          <p className="text-xs text-muted-foreground">{admin?.name}</p>
        </div>
        <nav className="p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-x-visible">
          {navItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'px-3 py-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors',
                location.pathname === item.path
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              )}
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>
        <div className="p-2 mt-auto hidden md:block">
          <Button variant="ghost" size="sm" className="w-full" onClick={handleLogout}>
            {t('auth.logout')}
          </Button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
    </div>
  )
}
