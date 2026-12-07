import { useEffect, useState } from 'react'
import { Bookmark, CheckCircle2, XCircle, ChevronLeft, ChevronRight } from 'lucide-react'
import api from '../api/client'

export default function Practice() {
  const [topics, setTopics] = useState([])
  const [topic, setTopic] = useState('')
  const [questions, setQuestions] = useState([])
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState('')
  const [feedback, setFeedback] = useState(null)
  const [bookmarked, setBookmarked] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/topics').then((res) => {
      const list = res.data.data || []
      setTopics(list)
      if (list[0]) setTopic(list[0]._id)
    })
    api.get('/bookmarks').then((res) => {
      const map = {}
      ;(res.data.data || []).forEach((b) => {
        map[b.questionId?._id || b.questionId] = true
      })
      setBookmarked(map)
    })
  }, [])

  useEffect(() => {
    if (!topic) return
    setFeedback(null)
    setSelected('')
    setIndex(0)
    api
      .get('/questions', { params: { topic, limit: 100, verified: 'true' } })
      .then((res) => setQuestions(res.data.data || []))
      .catch((err) => setError(err.response?.data?.message || 'Could not load questions'))
  }, [topic])

  const q = questions[index]

  const check = async () => {
    if (!q || !selected) return
    const res = await api.post(`/questions/${q._id}/check`, { selectedAnswer: selected })
    setFeedback(res.data.data)
  }

  const bookmark = async () => {
    if (!q) return
    if (bookmarked[q._id]) {
      await api.delete(`/bookmarks/${q._id}`)
      setBookmarked((m) => ({ ...m, [q._id]: false }))
    } else {
      await api.post('/bookmarks', { questionId: q._id })
      setBookmarked((m) => ({ ...m, [q._id]: true }))
    }
  }

  const retry = () => { setSelected(''); setFeedback(null) }

  const labels = ['A', 'B', 'C', 'D', 'E']

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Untimed practice</span>
        <h1 className="mt-1 font-sans text-4xl font-800 tracking-tight text-ink-950 dark:text-white">Practice</h1>
        <p className="mt-2 text-ink-700 dark:text-slate-400">Untimed. Check immediately. Imported questions only.</p>
      </div>

      <label className="block max-w-sm text-sm font-medium text-ink-900 dark:text-slate-200">
        Topic
        <select
          className="input-base mt-1.5"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          {topics.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name} ({t.questionCount})
            </option>
          ))}
        </select>
      </label>

      {error && <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600">{error}</p>}
      {!q && <p className="text-ink-700 dark:text-slate-400">No approved questions in this topic yet.</p>}

      {q && (
        <section className="card rounded-4xl border border-teal-100/80 bg-white p-7 dark:border-dark-border dark:bg-dark-800">
          {/* Question header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700 dark:bg-teal-900/40 dark:text-teal-300">
                {index + 1} / {questions.length}
              </span>
              <span className="text-xs text-ink-600 dark:text-slate-500">
                {q.aiGenerated ? 'AI-generated' : 'Imported'}
              </span>
            </div>
            <button
              type="button"
              onClick={bookmark}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-150 ${
                bookmarked[q._id]
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                  : 'bg-teal-50 text-teal-700 hover:bg-teal-100 dark:bg-teal-900/40 dark:text-teal-300 dark:hover:bg-teal-900/60'
              }`}
            >
              <Bookmark size={13} fill={bookmarked[q._id] ? 'currentColor' : 'none'} />
              Bookmark
            </button>
          </div>

          {/* Question text */}
          <p className="math-text mt-5 text-lg leading-relaxed text-ink-950 dark:text-white">{q.questionText}</p>

          {/* Options */}
          <div className="mt-6 space-y-3">
            {(q.options || []).map((opt, oi) => {
              const isSelected = selected === opt.text
              const showCorrect = feedback && opt.text === feedback.correctAnswer
              const showWrong   = feedback && isSelected && !feedback.isCorrect

              return (
                <button
                  key={opt.text}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => setSelected(opt.text)}
                  className={`flex w-full items-center gap-4 rounded-2xl border px-5 py-4 text-left transition-all duration-150 disabled:cursor-default ${
                    showCorrect
                      ? 'border-green-400 bg-green-50 dark:border-green-700 dark:bg-green-900/20'
                      : showWrong
                        ? 'border-red-400 bg-red-50 dark:border-red-700 dark:bg-red-900/20'
                        : isSelected
                          ? 'border-teal-500 bg-teal-50 shadow-[0_0_0_2px_rgba(13,148,136,0.2)] dark:border-teal-500 dark:bg-teal-900/20'
                          : 'border-teal-100 bg-white hover:border-teal-300 hover:bg-teal-50/50 dark:border-dark-border dark:bg-dark-700 dark:hover:border-teal-500 dark:hover:bg-dark-600'
                  }`}
                >
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-700 ${
                    showCorrect
                      ? 'bg-green-500 text-white'
                      : showWrong
                        ? 'bg-red-500 text-white'
                        : isSelected
                          ? 'bg-teal-600 text-white'
                          : 'bg-teal-100 text-teal-600 dark:bg-teal-900/40 dark:text-teal-300'
                  }`}>
                    {showCorrect
                      ? <CheckCircle2 size={14} />
                      : showWrong
                        ? <XCircle size={14} />
                        : labels[oi] || oi + 1}
                  </span>
                  <span className="text-sm font-medium text-ink-900 dark:text-white">{opt.text}</span>
                </button>
              )
            })}
            {(!q.options || !q.options.length) && (
              <input
                className="input-base"
                value={selected}
                disabled={Boolean(feedback)}
                onChange={(e) => setSelected(e.target.value)}
                placeholder="Numeric answer"
              />
            )}
          </div>

          {/* Feedback panel */}
          {feedback && (
            <div className={`mt-5 rounded-2xl px-5 py-4 ${
              feedback.isCorrect
                ? 'bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-700/50'
                : 'bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-700/50'
            }`}>
              <p className={`font-semibold ${feedback.isCorrect ? 'text-green-700 dark:text-green-400' : 'text-red-700 dark:text-red-400'}`}>
                {feedback.isCorrect ? 'Correct ✓' : 'Incorrect ✗'}
              </p>
              <p className="mt-1 text-sm text-ink-700 dark:text-slate-300">
                Verified answer: <strong>{feedback.correctAnswer}</strong>
              </p>
              {feedback.explanation && (
                <p className="mt-2 text-sm text-ink-700 dark:text-slate-300 leading-relaxed">{feedback.explanation}</p>
              )}
              {!feedback.explanation && (
                <p className="mt-2 text-sm text-ink-600 dark:text-slate-500">No stored explanation for this imported question.</p>
              )}
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-6 flex flex-wrap gap-3">
            {!feedback && (
              <button type="button" onClick={check} className="btn-primary">Check answer</button>
            )}
            {feedback && !feedback.isCorrect && (
              <button type="button" onClick={retry} className="btn-secondary">Retry</button>
            )}
            <button
              type="button"
              disabled={index === 0}
              onClick={() => { setIndex((i) => i - 1); setFeedback(null); setSelected('') }}
              className="btn-ghost"
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button
              type="button"
              disabled={index >= questions.length - 1}
              onClick={() => { setIndex((i) => i + 1); setFeedback(null); setSelected('') }}
              className="btn-ghost"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
