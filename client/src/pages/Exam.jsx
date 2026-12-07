import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api/client'
import { Clock, ChevronLeft, ChevronRight, Flag, Eraser, CheckCircle2 } from 'lucide-react'

const storageKey = (id) => `am_exam_${id}`

export default function Exam() {
  const { testId } = useParams()
  const navigate = useNavigate()
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [marked, setMarked] = useState({})
  const [index, setIndex] = useState(0)
  const [remaining, setRemaining] = useState(null)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      const cached = sessionStorage.getItem(`am_test_${testId}`)
      let payload = cached ? JSON.parse(cached) : null
      const res = await api.get(`/mocktest/${testId}`)
      if (res.data.expired) { navigate(`/results/${testId}`, { replace: true }); return }
      const server = res.data.data
      payload = { questions: server.questions || payload?.questions || [], remainingSeconds: server.remainingSeconds }
      if (cancelled) return
      setQuestions(payload.questions)
      setRemaining(payload.remainingSeconds)
      const local = JSON.parse(localStorage.getItem(storageKey(testId)) || '{}')
      const nextAnswers = { ...local.answers }
      const nextMarked = { ...local.marked }
      ;(server.answers || []).forEach((a) => {
        const id = a.questionId
        if (a.selectedAnswer != null && a.selectedAnswer !== '') nextAnswers[id] = a.selectedAnswer
        if (a.markedForReview) nextMarked[id] = true
      })
      setAnswers(nextAnswers)
      setMarked(nextMarked)
    }
    boot().catch((err) => setError(err.response?.data?.message || 'Could not load exam'))
    return () => { cancelled = true }
  }, [testId, navigate])

  useEffect(() => {
    if (remaining === null) return
    const t = setInterval(() => {
      setRemaining((s) => {
        if (s === null) return s
        if (s <= 1) { clearInterval(t); return 0 }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [remaining === null])

  const persistLocal = useCallback(
    (nextAnswers, nextMarked) => {
      localStorage.setItem(storageKey(testId), JSON.stringify({ answers: nextAnswers, marked: nextMarked }))
    },
    [testId]
  )

  const save = async (questionId, selectedAnswer, markedForReview) => {
    try {
      await api.post(`/mocktest/${testId}/answer`, { questionId, selectedAnswer, markedForReview })
    } catch (err) {
      if (err.response?.data?.expired) navigate(`/results/${testId}`, { replace: true })
    }
  }

  const current = questions[index]
  const currentId = current?._id

  const selectAnswer = (value) => {
    const next = { ...answers, [currentId]: value }
    setAnswers(next)
    persistLocal(next, marked)
    save(currentId, value, Boolean(marked[currentId]))
  }

  const clear = async () => {
    const next = { ...answers }
    delete next[currentId]
    setAnswers(next)
    persistLocal(next, marked)
    await api.post(`/mocktest/${testId}/clear`, { questionId: currentId })
  }

  const toggleMark = () => {
    const next = { ...marked, [currentId]: !marked[currentId] }
    setMarked(next)
    persistLocal(answers, next)
    save(currentId, answers[currentId] ?? '', Boolean(next[currentId]))
  }

  const submit = async () => {
    setBusy(true)
    try {
      const res = await api.post(`/mocktest/${testId}/submit`)
      localStorage.removeItem(storageKey(testId))
      sessionStorage.removeItem(`am_test_${testId}`)
      navigate(`/results/${testId}`, { state: { result: res.data } })
    } catch (err) {
      setError(err.response?.data?.message || 'Submit failed')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    if (remaining === 0 && questions.length) submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining])

  const clock = useMemo(() => {
    if (remaining === null) return '--:--'
    const m = Math.floor(remaining / 60)
    const s = remaining % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }, [remaining])

  const isUrgent = remaining !== null && remaining < 60
  const isWarn   = remaining !== null && remaining >= 60 && remaining < 300

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
  if (!current) return <p className="text-ink-700">Loading examination…</p>

  return (
    <div className="min-h-screen bg-surface dark:bg-dark-950">
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-6 lg:grid-cols-[1fr_260px]">

        {/* ── Main question panel ── */}
        <section className="card rounded-4xl border border-teal-100/80 bg-white p-6 dark:border-dark-border dark:bg-dark-800">
          {/* Top bar: progress + timer */}
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm font-medium text-ink-700 dark:text-slate-400">
              Question <span className="font-700 text-ink-950 dark:text-white">{index + 1}</span> of {questions.length}
            </p>
            {/* Timer pill */}
            <div className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-700 font-mono transition-colors duration-300 ${
              isUrgent
                ? 'timer-urgent bg-red-50 ring-1 ring-red-200 dark:bg-red-900/20 dark:ring-red-700'
                : isWarn
                  ? 'timer-warn bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:ring-teal-700'
                  : 'bg-teal-50 text-teal-700 ring-1 ring-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:ring-teal-700'
            }`}>
              <Clock size={14} />
              {clock}
            </div>
          </div>

          {/* Question text */}
          <p className="math-text mt-7 text-lg leading-relaxed text-ink-950 dark:text-white">{current.questionText}</p>

          {/* Options */}
          <div className="mt-6 space-y-3">
            {(current.options || []).map((opt, oi) => {
              const isSelected = answers[currentId] === opt.text
              const labels = ['A', 'B', 'C', 'D', 'E']
              return (
                <button
                  type="button"
                  key={opt.text}
                  onClick={() => selectAnswer(opt.text)}
                  className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all duration-150 ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50 shadow-[0_0_0_2px_rgba(13,148,136,0.2)] dark:border-teal-500 dark:bg-teal-900/20'
                      : 'border-teal-100 bg-white hover:border-teal-300 hover:bg-teal-50/50 dark:border-dark-border dark:bg-dark-700 dark:hover:border-teal-500 dark:hover:bg-dark-600'
                  }`}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-700 ${
                    isSelected
                      ? 'bg-teal-600 text-white'
                      : 'bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300'
                  }`}>
                    {isSelected ? <CheckCircle2 size={14} /> : labels[oi] || oi + 1}
                  </span>
                  <span className={`text-sm font-medium ${isSelected ? 'text-teal-900 dark:text-teal-100' : 'text-ink-900 dark:text-white'}`}>
                    {opt.text}
                  </span>
                </button>
              )
            })}
            {(!current.options || current.options.length === 0) && (
              <input
                className="input-base"
                placeholder="Type numeric answer"
                value={answers[currentId] || ''}
                onChange={(e) => selectAnswer(e.target.value)}
              />
            )}
          </div>

          {/* Action bar */}
          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-teal-100/80 pt-5 dark:border-dark-border">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => i - 1)}
              className="btn-ghost"
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button
              type="button"
              disabled={index === questions.length - 1}
              onClick={() => setIndex((i) => i + 1)}
              className="btn-ghost"
            >
              Next <ChevronRight size={16} />
            </button>
            <button type="button" onClick={toggleMark} className="btn-ghost">
              <Flag size={14} className={marked[currentId] ? 'text-amber-500' : ''} />
              {marked[currentId] ? 'Unmark review' : 'Mark for review'}
            </button>
            <button type="button" onClick={clear} className="btn-ghost">
              <Eraser size={14} /> Clear response
            </button>
            <button
              type="button"
              onClick={() => setConfirm(true)}
              className="btn-primary ml-auto"
            >
              Submit
            </button>
          </div>
        </section>

        {/* ── Question palette sidebar ── */}
        <aside className="card rounded-4xl border border-teal-100/80 bg-white p-5 dark:border-dark-border dark:bg-dark-800">
          <p className="text-sm font-700 text-ink-950 dark:text-white">Question palette</p>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((q, i) => {
              const answered  = answers[q._id] !== undefined && answers[q._id] !== ''
              const review    = marked[q._id]
              const isCurrent = i === index

              let cls = 'palette-unvisited'
              if (answered) cls = 'palette-answered'
              if (review)   cls = 'palette-marked'

              return (
                <button
                  key={q._id}
                  type="button"
                  onClick={() => setIndex(i)}
                  className={`h-9 rounded-xl border text-xs font-700 transition-all duration-120 ${cls} ${
                    isCurrent ? 'ring-2 ring-teal-600 ring-offset-1 dark:ring-offset-dark-800' : ''
                  }`}
                  aria-label={`Question ${i + 1}`}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>

          {/* Legend */}
          <ul className="mt-5 space-y-2">
            {[
              { color: 'palette-answered', label: 'Answered' },
              { color: 'palette-marked', label: 'Marked for review' },
              { color: 'palette-wrong', label: 'Wrong' },
              { color: 'palette-unvisited', label: 'Not visited' },
            ].map(({ color, label }) => (
              <li key={label} className="flex items-center gap-2 text-xs text-ink-700 dark:text-slate-400">
                <span className={`h-3 w-3 rounded-sm ${color}`} />
                {label}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {/* ── Submit confirmation modal ── */}
      {confirm && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink-950/60 p-4 backdrop-blur-sm">
          <div className="card max-w-md rounded-4xl border border-teal-100/80 bg-white p-8 dark:border-dark-border dark:bg-dark-800">
            <h2 className="font-sans text-2xl font-700 tracking-tight text-ink-950 dark:text-white">Submit this test?</h2>
            <p className="mt-2 text-ink-700 dark:text-slate-400">You cannot change answers after submission.</p>
            <div className="mt-7 flex gap-3">
              <button type="button" onClick={() => setConfirm(false)} className="btn-ghost flex-1 justify-center">
                Continue exam
              </button>
              <button type="button" disabled={busy} onClick={submit} className="btn-primary flex-1 justify-center">
                {busy ? 'Submitting…' : 'Confirm submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
