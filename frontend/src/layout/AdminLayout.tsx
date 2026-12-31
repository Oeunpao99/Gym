import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Brand } from '../components/Brand'
import { ChangePasswordModal } from '../components/ChangePasswordModal'
import { InstallApp } from '../components/InstallApp'
import { NewDeviceAlert } from '../components/NewDeviceAlert'
import {
  IconBuilding,
  IconCard,
  IconChat,
  IconDashboard,
  IconDumbbell,
  IconGift,
  IconKey,
  IconLogout,
  IconMenu,
  IconPeople,
  IconScanner,
  IconSearch,
  IconShield,
  IconTag,
  IconUser,
} from '../components/icons'

const NAV_GROUPS: { label: string; items: { label: string; to: string; icon: React.ReactNode }[] }[] = [
  {
    label: 'Front desk',
    items: [
      { label: 'Dashboard', to: '/dashboard', icon: <IconDashboard /> },
      { label: 'Check in', to: '/scanner', icon: <IconScanner /> },
    ],
  },
  {
    label: 'Members',
    items: [
      { label: 'Leads', to: '/leads', icon: <IconChat /> },
      { label: 'Members', to: '/members', icon: <IconPeople /> },
      { label: 'Sales', to: '/sales', icon: <IconCard /> },
    ],
  },
  {
    label: 'Gym',
    items: [
      { label: 'Trainers', to: '/trainers', icon: <IconDumbbell /> },
      { label: 'Packages', to: '/packages', icon: <IconTag /> },
      { label: 'Promotions', to: '/promotions', icon: <IconGift /> },
      { label: 'Branches', to: '/branches', icon: <IconBuilding /> },
    ],
  },
  {
    label: 'System',
    items: [{ label: 'Settings', to: '/settings', icon: <IconShield /> }],
  },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [query, setQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function focusSearch(e: KeyboardEvent) {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select')
      if (e.key !== '/' || typing || document.querySelector('.modal')) return
      e.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    navigate(`/members?search=${encodeURIComponent(query.trim())}`)
  }

  return (
    <div className="flex min-h-screen">
      {menuOpen && <div className="fixed inset-0 z-40 bg-ink/40 desk:hidden" onClick={() => setMenuOpen(false)} />}
      <aside
        className={`sticky top-0 flex h-dvh print:hidden w-58 shrink-0 flex-col gap-5 overflow-y-auto border-r border-line bg-frame px-2.5 pt-5 pb-3 max-desk:fixed max-desk:inset-y-0 max-desk:left-0 max-desk:z-41 max-desk:w-[min(280px,84vw)] max-desk:transition-[translate,visibility] max-desk:duration-180 max-desk:ease-out ${
          menuOpen ? '' : 'max-desk:invisible max-desk:-translate-x-full'
        }`}
      >
        <Brand className="px-2" />
        <nav>
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4 flex flex-col gap-0.5">
              <div className="px-2.5 pb-1.25 text-[12.5px] text-muted">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-lg border px-2.25 py-1.75 text-[13.5px] font-medium ${
                      isActive
                        ? 'border-line bg-surface text-ink shadow-control'
                        : 'border-transparent text-nav hover:bg-tint hover:text-ink'
                    }`
                  }
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="mt-auto">
          <InstallApp />
        </div>
        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-surface py-2.25 pr-2 pl-2.5 shadow-control">
          <span className="flex size-7.5 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-text">
            <IconUser size={17} />
          </span>
          <span className="min-w-0 flex-1 text-[13px] leading-[1.3]">
            <strong className="block truncate font-semibold">{user?.name}</strong>
            <span className="block truncate text-[12px] text-muted">{user?.role}</span>
          </span>
          <button
            className="ghost -mr-2.5 px-1.5"
            onClick={() => {
              setMenuOpen(false)
              setChangingPassword(true)
            }}
            aria-label="Change password"
            title="Change password"
          >
            <IconKey size={17} />
          </button>
          <button className="ghost px-1.5" onClick={logout} aria-label="Sign out" title="Sign out">
            <IconLogout size={17} />
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex print:hidden h-15 items-center justify-between gap-3 border-b border-line bg-surface px-7 max-desk:px-3">
          <button
            className="ghost desk:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <IconMenu size={20} />
          </button>
          <form
            className="flex max-w-105 min-w-0 flex-1 items-center gap-2.25 rounded-lg px-2 text-muted focus-within:ring-2 focus-within:ring-accent"
            role="search"
            onSubmit={handleSearch}
          >
            <IconSearch size={16} />
            <input
              className="w-full flex-1 border-none px-0 py-2 focus:ring-0"
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search members"
              aria-label="Search members"
            />
            <kbd className="rounded-[5px] border border-line px-1.75 py-1 font-sans text-[11.5px] leading-none font-medium max-desk:hidden">
              /
            </kbd>
          </form>
          <button className="primary" onClick={() => navigate('/scanner')}>
            <IconScanner size={16} />
            Check in
          </button>
        </header>
        <main className="px-7 pt-7 pb-12 print:p-0! max-desk:px-4 max-desk:pt-5 max-desk:pb-10">
          <NewDeviceAlert onChangePassword={() => setChangingPassword(true)} />
          <Outlet />
        </main>
      </div>
      {changingPassword && user && (
        <ChangePasswordModal username={user.username} onClose={() => setChangingPassword(false)} />
      )}
    </div>
  )
}
