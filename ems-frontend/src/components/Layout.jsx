import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { ROLES } from '../config.js'

// Each link lists the roles that can see it. Route guards in App.jsx enforce access;
// this list only controls what appears in the navigation.
const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true, roles: [ROLES.STUDENT, ROLES.MANAGER, ROLES.ADMIN] },
  { to: '/events', label: 'Events', roles: [ROLES.STUDENT, ROLES.MANAGER, ROLES.ADMIN] },
  { to: '/venues', label: 'Venues', roles: [ROLES.MANAGER, ROLES.ADMIN] },
  { to: '/schedule', label: 'Schedule', roles: [ROLES.MANAGER, ROLES.ADMIN] },
  { to: '/admin', label: 'Admin', roles: [ROLES.ADMIN] },
]

export default function Layout() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  function handleSignOut() {
    signOut()
    navigate('/login', { replace: true })
  }

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role))

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <span className="font-bold text-blue-600">Campus EMS</span>

          <nav className="flex gap-4 text-sm">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  isActive ? 'text-blue-600 font-semibold' : 'text-gray-600 hover:text-gray-900'
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500 hidden sm:inline">{user.name}</span>
            <button
              onClick={handleSignOut}
              className="border rounded px-3 py-1 hover:bg-gray-100"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4">
        <Outlet />
      </main>
    </div>
  )
}
