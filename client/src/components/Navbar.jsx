import { Link, NavLink, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X, Zap } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'

const linkClass = ({ isActive }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition-all duration-150 ${
    isActive
      ? 'bg-teal-600 text-white shadow-sm'
      : 'text-ink-700 hover:bg-teal-50 hover:text-teal-700 dark:text-slate-300 dark:hover:bg-dark-700 dark:hover:text-teal-300'
  }`

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const onLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b border-teal-100 bg-white/80 backdrop-blur-md dark:border-dark-border dark:bg-dark-900/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2 font-sans text-lg font-800 text-ink-950 tracking-tight dark:text-white">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-teal-600 to-teal-500 text-white">
            <Zap size={14} strokeWidth={2.5} />
          </span>
          AptiPrep
        </Link>
        <button
          className="rounded-lg p-2 text-ink-700 hover:bg-teal-50 transition-colors duration-150 md:hidden dark:text-slate-300 dark:hover:bg-dark-700"
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
        <nav className="hidden items-center gap-1 md:flex">
          {user ? (
            <>
              <NavLink to="/dashboard" className={linkClass}>Dashboard</NavLink>
              <NavLink to="/practice" className={linkClass}>Practice</NavLink>
              <NavLink to="/test/configure" className={linkClass}>Mock Test</NavLink>
              <NavLink to="/history" className={linkClass}>History</NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={linkClass}>Admin</NavLink>
              )}
              <button
                onClick={onLogout}
                className="ml-3 inline-flex items-center gap-1.5 rounded-full border-1.5 border-teal-200 px-3.5 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50 hover:border-teal-400 transition-all duration-150 dark:border-dark-border dark:text-teal-300 dark:hover:bg-dark-700"
              >
                <LogOut size={14} /> Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Login</NavLink>
              <Link
                to="/register"
                className="btn-primary ml-2"
              >
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
      {open && (
        <div className="flex flex-col gap-1 border-t border-teal-100 px-4 py-3 md:hidden dark:border-dark-border">
          {user ? (
            <>
              <Link to="/dashboard" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">Dashboard</Link>
              <Link to="/practice" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">Practice</Link>
              <Link to="/test/configure" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">Mock Test</Link>
              <Link to="/history" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">History</Link>
              {isAdmin && (
                <Link to="/admin" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">Admin</Link>
              )}
              <button className="mt-1 rounded-lg px-3 py-2 text-left text-sm font-medium text-teal-700 hover:bg-teal-50 dark:text-teal-300 dark:hover:bg-dark-700" onClick={onLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">Login</Link>
              <Link to="/register" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-700 hover:bg-teal-50 dark:text-slate-300 dark:hover:bg-dark-700">Register</Link>
            </>
          )}
        </div>
      )}
    </header>
  )
}
