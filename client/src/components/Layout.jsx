import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import FormulaChat from './FormulaChat'

export default function Layout() {
  return (
    <div className="min-h-screen bg-surface text-ink-950 dark:bg-dark-950 dark:text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10">
        <Outlet />
      </main>
      <FormulaChat />
    </div>
  )
}
