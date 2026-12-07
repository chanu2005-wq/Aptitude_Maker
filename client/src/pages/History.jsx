import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { Clock, TrendingUp, ArrowRight } from 'lucide-react'

export default function History() {
  const [tests, setTests] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .get('/results')
      .then((res) => setTests(res.data.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Could not load history'))
  }, [])

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Your progress</span>
        <h1 className="mt-1 font-sans text-4xl font-800 tracking-tight text-ink-950 dark:text-white">Test history</h1>
      </div>
      {tests.length === 0 ? (
        <div className="card rounded-4xl border border-teal-100/80 bg-white p-10 text-center dark:border-dark-border dark:bg-dark-800">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300">
            <Clock size={22} />
          </div>
          <p className="text-ink-700 dark:text-slate-400">No submitted tests yet.</p>
          <Link to="/test/configure" className="btn-primary mt-4 inline-flex">
            Start your first test <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-teal-100/80 overflow-hidden rounded-3xl border border-teal-100/80 bg-white dark:divide-dark-border dark:border-dark-border dark:bg-dark-800">
          {tests.map((t) => (
            <li key={t._id} className="flex items-center justify-between px-5 py-4 hover:bg-teal-50/50 transition-colors duration-150 dark:hover:bg-dark-700">
              <div>
                <p className="font-semibold text-ink-950 dark:text-white">{t.title}</p>
                <p className="mt-0.5 text-sm text-ink-700 dark:text-slate-400">
                  {t.score}/{t.numberOfQuestions} ·{' '}
                  <span className="font-medium text-teal-600 dark:text-teal-400">{t.accuracy}%</span>{' '}
                  · {t.status}
                </p>
              </div>
              <Link
                className="rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition-colors duration-150 dark:bg-teal-900/30 dark:text-teal-300 dark:hover:bg-teal-900/50"
                to={`/results/${t._id}`}
              >
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
