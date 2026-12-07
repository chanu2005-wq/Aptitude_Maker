import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
  CartesianGrid
} from 'recharts'
import api from '../api/client'
import { useAuth } from '../context/AuthContext'
import { TrendingUp, Target, CheckCircle2, BookOpen, Flame, ArrowRight } from 'lucide-react'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [daily, setDaily] = useState(null)
  const [dailyLoading, setDailyLoading] = useState(true)
  const [error, setError] = useState('')
  const [dailyError, setDailyError] = useState('')

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load dashboard'))
  }, [])

  useEffect(() => {
    let cancelled = false
    api
      .get('/daily-test/today')
      .then((res) => { if (cancelled) return; setDaily(res.data.data) })
      .catch((err) => { if (cancelled) return; setDailyError(err.response?.data?.message || 'Could not load daily challenge') })
      .finally(() => { if (cancelled) return; setDailyLoading(false) })
    return () => { cancelled = true }
  }, [])

  const startDaily = async () => {
    setDailyError('')
    try {
      if (daily && daily.activeTestId) { navigate(`/exam/${daily.activeTestId}`); return }
      const res = await api.post(`/daily-test/${daily._id}/start`)
      setDaily({ ...daily, activeTestId: res.data.testId, status: 'started' })
      navigate(`/exam/${res.data.testId}`)
    } catch (err) {
      setDailyError(err.response?.data?.message || 'Could not start daily test')
    }
  }

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
  if (!data) return <p className="text-ink-700">Loading dashboard…</p>

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Student dashboard</span>
        <h1 className="mt-1 font-sans text-4xl font-800 tracking-tight text-ink-950 dark:text-white">
          Hello, {user?.name?.split(' ')[0] || 'there'} 👋
        </h1>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Tests attempted" value={data.totalTests} icon={<BookOpen size={18} />} />
        <Stat label="Average score" value={data.averageScore} icon={<TrendingUp size={18} />} highlight />
        <Stat label="Accuracy" value={`${data.averageAccuracy}%`} icon={<Target size={18} />} />
        <Stat label="Questions attempted" value={data.totalQuestionsAttempted} icon={<CheckCircle2 size={18} />} />
      </div>

      {/* Daily Challenge */}
      <section className="card rounded-4xl border border-teal-100/80 bg-white p-6 dark:border-dark-border dark:bg-dark-800">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400">
                <Flame size={15} />
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Daily challenge</span>
            </div>
            <h2 className="mt-2 font-sans text-2xl font-700 tracking-tight text-ink-950 dark:text-white">
              {daily?.title || "Today's Mock Test"}
            </h2>
            <p className="mt-1 text-sm text-ink-700 dark:text-slate-400">
              {daily?.date ? `Date: ${daily.date}` : 'Loading…'} · {daily?.topicCount} topics
            </p>
          </div>
          {dailyLoading && <p className="text-sm text-ink-700 dark:text-slate-400">Generating…</p>}
          {dailyError && <p className="text-xs text-red-500">{dailyError}</p>}
        </div>

        {!dailyLoading && daily && !dailyError && (
          <>
            <div className="mt-5 grid gap-3 sm:grid-cols-4 text-center">
              {[
                { label: 'Questions', value: daily.numberOfQuestions },
                { label: 'Duration', value: `${daily.durationMinutes} min` },
                { label: 'Difficulty', value: daily.difficulty },
                {
                  label: 'Status',
                  value: daily.status === 'submitted' ? 'Completed' : daily.status === 'started' ? 'In progress' : 'Ready',
                  color: daily.status === 'submitted' ? 'text-green-600' : 'text-ink-900',
                },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-2xl border border-teal-100/80 bg-surface p-3.5 dark:border-dark-border dark:bg-dark-700">
                  <p className="text-xs font-medium text-ink-700 dark:text-slate-400">{label}</p>
                  <p className={`mt-1 font-sans text-lg font-700 ${color || 'text-ink-950 dark:text-white'}`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <p className="text-xs text-ink-700 dark:text-slate-400 mb-3">Topics: {daily.topics.join(', ')}</p>
              <div className="flex flex-wrap gap-3">
                {daily.status === 'submitted' ? (
                  <Link to="/history" className="btn-primary">View history <ArrowRight size={14} /></Link>
                ) : (
                  <>
                    <button
                      onClick={startDaily}
                      disabled={daily.status === 'started'}
                      className={daily.status === 'started' ? 'btn-secondary' : 'btn-primary'}
                    >
                      {daily.status === 'started' ? 'Resume test' : 'Start today\'s test'}
                      <ArrowRight size={14} />
                    </button>
                    {dailyError && <p className="text-xs text-red-500 mt-2">{dailyError}</p>}
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Charts + Focus */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card rounded-4xl border border-teal-100/80 bg-white p-6 dark:border-dark-border dark:bg-dark-800">
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Topic performance</h2>
          {data.topicPerformance?.length ? (
            <div className="mt-5 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.topicPerformance} barCategoryGap="30%">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(13,148,136,0.08)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5a6484', fontFamily: 'Inter' }} interval={0} angle={-18} textAnchor="end" height={60} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5a6484', fontFamily: 'Inter' }} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: '1px solid rgba(13,148,136,0.15)', fontSize: '13px', fontFamily: 'Inter' }}
                    cursor={{ fill: 'rgba(13,148,136,0.06)' }}
                  />
                  <Bar dataKey="accuracy" fill="url(#barGrad)" radius={[8, 8, 0, 0]} />
                  <defs>
                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0D9488" />
                      <stop offset="100%" stopColor="#0F766E" stopOpacity={0.7} />
                    </linearGradient>
                  </defs>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="mt-4 text-ink-700 dark:text-slate-400">Complete a mock test to see topic-wise charts.</p>
          )}
        </section>

        <section className="card rounded-4xl border border-teal-100/80 bg-white p-6 dark:border-dark-border dark:bg-dark-800">
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Focus next</h2>
          <p className="mt-2 text-ink-700 dark:text-slate-400">
            Strongest: <strong className="text-ink-950 dark:text-white">{data.strongestTopic || '—'}</strong>.{' '}
            Recommended: <strong className="text-ink-950 dark:text-white">{data.recommendedTopics?.[0] || data.weakestTopic || 'Take a mixed mock first.'}</strong>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/test/configure" className="btn-primary">Start a mock test <ArrowRight size={14} /></Link>
            <Link to="/practice" className="btn-secondary">Practice a topic</Link>
          </div>
        </section>
      </div>

      {/* Recent tests */}
      <section>
        <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Recent tests</h2>
        {data.recentTests?.length ? (
          <ul className="mt-4 divide-y divide-teal-100/80 overflow-hidden rounded-3xl border border-teal-100/80 bg-white dark:divide-dark-border dark:border-dark-border dark:bg-dark-800">
            {data.recentTests.map((t) => (
              <li key={t._id} className="flex items-center justify-between px-5 py-4 hover:bg-teal-50/50 transition-colors duration-150 dark:hover:bg-dark-700">
                <div>
                  <p className="font-semibold text-ink-950 dark:text-white">{t.title}</p>
                  <p className="mt-0.5 text-sm text-ink-700 dark:text-slate-400">
                    {t.correctAnswers}/{t.numberOfQuestions} · {t.accuracy}%
                  </p>
                </div>
                <Link
                  className="rounded-full bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition-colors duration-150 dark:bg-teal-900/30 dark:text-teal-300 dark:hover:bg-teal-900/50"
                  to={`/results/${t._id}`}
                >
                  Review
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-ink-700 dark:text-slate-400">No tests yet.</p>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value, icon, highlight }) {
  return (
    <div className={`card group cursor-default rounded-4xl border p-5 dark:bg-dark-800 ${
      highlight
        ? 'border-teal-200 bg-gradient-to-br from-teal-50 to-white dark:border-teal-700/40 dark:from-teal-900/20 dark:to-dark-800'
        : 'border-teal-100/80 bg-white dark:border-dark-border'
    }`}>
      <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${
        highlight ? 'bg-teal-600 text-white' : 'bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300'
      }`}>
        {icon}
      </div>
      <p className="text-sm text-ink-700 dark:text-slate-400">{label}</p>
      <p className={`mt-1 font-sans text-3xl font-800 tracking-tight ${
        highlight ? 'text-teal-600 dark:text-teal-400' : 'text-ink-950 dark:text-white'
      }`}>
        {value}
      </p>
    </div>
  )
}
