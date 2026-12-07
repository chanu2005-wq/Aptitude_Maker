import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import api from '../api/client'
import { CheckCircle2, XCircle, Minus, ArrowRight, RotateCcw } from 'lucide-react'
import {
  RadialBarChart, RadialBar, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from 'recharts'

export default function Results() {
  const { testId } = useParams()
  const location = useLocation()
  const [result, setResult] = useState(location.state?.result || null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (result?.questions) return
    api
      .get(`/results/${testId}`)
      .then((res) => {
        const t = res.data.data
        setResult({
          testId: t._id,
          total: t.numberOfQuestions,
          correct: t.correctAnswers,
          incorrect: t.incorrectAnswers,
          unattempted: t.unattempted,
          score: t.score,
          accuracy: t.accuracy,
          timeTakenSeconds: t.timeTakenSeconds,
          topicWisePerformance: t.topicWisePerformance,
          questions: (t.review || t.answers || []).map((a) => ({
            questionId: a.questionId,
            questionText: a.questionText,
            options: a.options,
            correctAnswer: a.correctAnswer,
            selectedAnswer: a.selectedAnswer,
            isCorrect: a.isCorrect,
            explanation: a.explanation,
          })),
        })
      })
      .catch((err) => setError(err.response?.data?.message || 'Could not load result'))
  }, [testId, result])

  const retryIncorrect = async () => {
    const ids = (result.questions || []).filter((q) => q.selectedAnswer && !q.isCorrect).map((q) => q.questionId)
    if (!ids.length) return
    const res = await api.post('/mocktest/configure', {
      questionIds: ids,
      title: 'Retry incorrect',
      durationMinutes: Math.max(10, ids.length * 2),
    })
    sessionStorage.setItem(`am_test_${res.data.testId}`, JSON.stringify(res.data))
    window.location.href = `/exam/${res.data.testId}`
  }

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
  if (!result) return <p className="text-ink-700">Loading results…</p>

  const mins = Math.floor((result.timeTakenSeconds || 0) / 60)
  const secs = (result.timeTakenSeconds || 0) % 60

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Result & Analysis</span>
        <h1 className="mt-1 font-sans text-4xl font-800 tracking-tight text-ink-950 dark:text-white">Results</h1>
        <p className="mt-2 text-ink-700 dark:text-slate-400">
          {result.correct} correct · {result.incorrect} incorrect · {result.unattempted} unattempted
        </p>
      </div>

      {/* Score cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <ResultCard label="Score" value={result.score} icon={<CheckCircle2 size={18} />} highlight />
        <ResultCard label="Accuracy" value={`${result.accuracy}%`} icon={<CheckCircle2 size={18} />} />
        <ResultCard label="Time taken" value={`${mins}m ${secs}s`} icon={<XCircle size={18} />} />
        <ResultCard label="Total questions" value={result.total} icon={<Minus size={18} />} />
      </div>

      {/* Topic chart */}
      {result.topicWisePerformance?.length > 0 && (
        <section className="card rounded-4xl border border-teal-100/80 bg-white p-6 dark:border-dark-border dark:bg-dark-800">
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Topic-wise performance</h2>
          <div className="mt-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={result.topicWisePerformance} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(13,148,136,0.08)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5a6484', fontFamily: 'Inter' }} angle={-18} textAnchor="end" height={55} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#5a6484', fontFamily: 'Inter' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid rgba(13,148,136,0.15)', fontSize: '13px', fontFamily: 'Inter' }}
                  cursor={{ fill: 'rgba(13,148,136,0.06)' }}
                />
                <Bar dataKey="accuracy" fill="url(#barGrad2)" radius={[8, 8, 0, 0]} />
                <defs>
                  <linearGradient id="barGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0D9488" />
                    <stop offset="100%" stopColor="#0F766E" stopOpacity={0.7} />
                  </linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* CTA */}
      <div className="flex flex-wrap gap-3">
        <button onClick={retryIncorrect} className="btn-primary">
          <RotateCcw size={14} /> Retry incorrect
        </button>
        <Link to="/test/configure" className="btn-secondary">
          New mock <ArrowRight size={14} />
        </Link>
      </div>

      {/* Solution review */}
      <section className="space-y-4">
        <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Question review</h2>
        {(result.questions || []).map((q, i) => {
          const isCorrect   = q.isCorrect
          const isWrong     = q.selectedAnswer && !q.isCorrect
          const isSkipped   = !q.selectedAnswer

          return (
            <article
              key={q.questionId || i}
              className={`rounded-3xl border p-6 dark:bg-dark-800 ${
                isCorrect
                  ? 'border-green-200 bg-green-50/60 dark:border-green-800/50 dark:bg-green-900/10'
                  : isWrong
                    ? 'border-red-200 bg-red-50/60 dark:border-red-800/50 dark:bg-red-900/10'
                    : 'border-teal-100/80 bg-white dark:border-dark-border'
              }`}
            >
              <div className="flex items-center gap-2">
                {isCorrect
                  ? <CheckCircle2 size={16} className="text-green-600 shrink-0" />
                  : isWrong
                    ? <XCircle size={16} className="text-red-600 shrink-0" />
                    : <Minus size={16} className="text-ink-500 shrink-0" />}
                <p className="text-sm font-semibold text-ink-700 dark:text-slate-400">
                  Q{i + 1} · {isCorrect ? 'Correct' : isWrong ? 'Incorrect' : 'Unattempted'}
                </p>
              </div>
              <p className="math-text mt-3 text-ink-950 dark:text-white">{q.questionText}</p>
              <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                <div className="rounded-xl bg-white/80 px-4 py-2.5 dark:bg-dark-700">
                  <span className="text-xs font-medium text-ink-600 dark:text-slate-500">Your answer</span>
                  <p className={`mt-0.5 font-semibold ${isCorrect ? 'text-green-700 dark:text-green-400' : isWrong ? 'text-red-700 dark:text-red-400' : 'text-ink-700 dark:text-slate-300'}`}>
                    {q.selectedAnswer || '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-white/80 px-4 py-2.5 dark:bg-dark-700">
                  <span className="text-xs font-medium text-ink-600 dark:text-slate-500">Correct answer</span>
                  <p className="mt-0.5 font-semibold text-green-700 dark:text-green-400">
                    {q.correctAnswer || 'Pending verification'}
                  </p>
                </div>
              </div>
              {q.explanation && (
                <p className="mt-3 rounded-xl bg-teal-50 px-4 py-3 text-sm text-ink-700 leading-relaxed dark:bg-teal-900/20 dark:text-slate-300">
                  {q.explanation}
                </p>
              )}
            </article>
          )
        })}
      </section>
    </div>
  )
}

function ResultCard({ label, value, icon, highlight }) {
  return (
    <div className={`card rounded-4xl border p-5 dark:bg-dark-800 ${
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
