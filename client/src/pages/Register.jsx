import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Zap } from 'lucide-react'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await register(form.name, form.email, form.password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.message || 'Unable to register')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-500 text-white shadow-[0_8px_24px_rgba(13,148,136,0.4)]">
          <Zap size={22} strokeWidth={2.5} />
        </div>
        <h1 className="font-sans text-3xl font-800 tracking-tight text-ink-950 dark:text-white">Create your account</h1>
        <p className="mt-2 text-ink-700 dark:text-slate-400">Student accounts start on the dashboard. Admin access is seeded separately.</p>
      </div>
      <div className="card rounded-4xl border border-violet-100/80 bg-white p-8 dark:border-dark-border dark:bg-dark-800">
        <form className="space-y-5" onSubmit={submit}>
          <label className="block text-sm font-medium text-ink-900 dark:text-slate-200">
            Name
            <input
              required
              minLength={2}
              className="input-base mt-1.5"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="block text-sm font-medium text-ink-900 dark:text-slate-200">
            Email
            <input
              type="email"
              required
              className="input-base mt-1.5"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </label>
          <label className="block text-sm font-medium text-ink-900 dark:text-slate-200">
            Password
            <input
              type="password"
              required
              minLength={6}
              className="input-base mt-1.5"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 dark:bg-red-900/20 dark:text-red-400">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="btn-primary w-full justify-center py-3 text-base"
          >
            {busy ? 'Creating…' : 'Register'}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-ink-700 dark:text-slate-400">
          Already registered?{' '}
          <Link className="font-semibold text-teal-600 hover:underline dark:text-teal-400" to="/login">
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
