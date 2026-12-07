import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Clock, Layers, Target, TrendingUp, Users, Award } from 'lucide-react'
import api from '../api/client'

export default function Landing() {
  const [topics, setTopics] = useState([])

  useEffect(() => {
    api
      .get('/topics')
      .then((res) => setTopics(res.data.data || []))
      .catch(() => setTopics([]))
  }, [])

  return (
    <div className="space-y-20">
      {/* ── Hero ── */}
      <section className="relative grid items-center gap-12 md:grid-cols-2">
        {/* Gradient mesh background */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-teal-200/40 blur-3xl dark:bg-teal-900/20" />
          <div className="absolute top-8 right-0 h-72 w-72 rounded-full bg-teal-300/30 blur-3xl dark:bg-teal-800/15" />
        </div>

        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-teal-700 ring-1 ring-teal-200 dark:bg-teal-900/40 dark:text-teal-300 dark:ring-teal-700">
            Quantitative Aptitude
          </span>
          <h1 className="mt-4 font-sans text-5xl font-800 leading-[1.1] tracking-tight text-ink-950 dark:text-white md:text-6xl">
            Practice the six topics that decide{' '}
            <span className="bg-gradient-to-r from-teal-600 to-teal-500 bg-clip-text text-transparent">
              placement tests.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-700 dark:text-slate-400">
            Timed mock exams, untimed practice, and review drawn from the original
            question banks — not generated filler.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn-primary text-base px-6 py-3">
              Start practicing <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn-secondary text-base px-6 py-3">
              Login
            </Link>
          </div>

          {/* Floating stat badges */}
          <div className="mt-8 flex flex-wrap gap-3">
            <StatBadge icon={<Users size={14} />} label="Students" value="2,400+" />
            <StatBadge icon={<Award size={14} />} label="Questions" value="12,000+" />
            <StatBadge icon={<TrendingUp size={14} />} label="Avg improvement" value="38%" />
          </div>
        </div>

        {/* Hero card */}
        <div className="relative rounded-4xl bg-gradient-to-br from-teal-600 to-teal-700 p-8 text-white shadow-[0_24px_64px_rgba(13,148,136,0.4)] dark:shadow-[0_24px_64px_rgba(13,148,136,0.3)]">
          {/* Subtle inner glow */}
          <div aria-hidden className="absolute inset-0 rounded-4xl bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
          <p className="text-sm font-semibold text-teal-200 uppercase tracking-widest">Mock test highlights</p>
          <ul className="mt-5 space-y-5">
            <li className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Clock size={18} />
              </span>
              <div>
                <p className="font-semibold">Timed Mocks</p>
                <p className="mt-0.5 text-sm text-teal-200">Quick, Standard, and Full mocks with auto-submit</p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Target size={18} />
              </span>
              <div>
                <p className="font-semibold">Instant Scoring</p>
                <p className="mt-0.5 text-sm text-teal-200">Server-side scoring and question-by-question review</p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <Layers size={18} />
              </span>
              <div>
                <p className="font-semibold">Flexible Topics</p>
                <p className="mt-0.5 text-sm text-teal-200">Mix any of the six topics; never more questions than exist</p>
              </div>
            </li>
          </ul>
        </div>
      </section>

      {/* ── Topics ── */}
      <section>
        <div className="mb-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Topic Library</span>
        </div>
        <h2 className="font-sans text-3xl font-700 tracking-tight text-ink-950 dark:text-white">Topics</h2>
        <p className="mt-2 text-ink-700 dark:text-slate-400">Imported from the source Markdown banks.</p>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(topics.length ? topics : fallbackTopics).map((t) => (
            <article
              key={t._id || t.name}
              className="card group cursor-default rounded-4xl border border-teal-100/80 bg-white p-6 dark:border-dark-border dark:bg-dark-800"
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300">
                <Target size={18} strokeWidth={2} />
              </div>
              <h3 className="font-sans text-lg font-700 tracking-tight text-ink-950 dark:text-white">{t.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700 dark:text-slate-400">
                {t.description || 'Source-bank questions for mock tests and practice.'}
              </p>
              {typeof t.questionCount === 'number' && (
                <p className="mt-4 text-xs font-semibold text-teal-600 dark:text-teal-400">
                  {t.questionCount} approved questions
                </p>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}

function StatBadge({ icon, label, value }) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-teal-100 bg-white px-4 py-2 shadow-sm dark:border-dark-border dark:bg-dark-800">
      <span className="text-teal-600 dark:text-teal-400">{icon}</span>
      <span className="text-sm font-semibold text-ink-950 dark:text-white">{value}</span>
      <span className="text-xs text-ink-600 dark:text-slate-400">{label}</span>
    </div>
  )
}

const fallbackTopics = [
  { name: 'Problems on Ages' },
  { name: 'Averages' },
  { name: 'Percentages' },
  { name: 'Simple Interest' },
  { name: 'Compound Interest' },
  { name: 'Time and Work' },
]
