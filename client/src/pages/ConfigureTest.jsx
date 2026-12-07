import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api/client'
import { Zap, ChevronRight } from 'lucide-react'

const PRESETS = [
  { id: 'quick', label: 'Quick Test', questions: 10, minutes: 15 },
  { id: 'standard', label: 'Standard Test', questions: 25, minutes: 35 },
  { id: 'full', label: 'Full Mock Test', questions: 50, minutes: 60 },
  { id: 'custom', label: 'Custom Test', questions: 10, minutes: 20 },
]

export default function ConfigureTest() {
  const navigate = useNavigate()
  const [topics, setTopics] = useState([])
  const [selected, setSelected] = useState([])
  const [category, setCategory] = useState('aptitude')
  const [preset, setPreset] = useState('quick')
  const [numberOfQuestions, setNumberOfQuestions] = useState(10)
  const [durationMinutes, setDurationMinutes] = useState(15)
  const [difficulty, setDifficulty] = useState('Mixed')
  const [questionOrder, setQuestionOrder] = useState('random')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [reasoningTopics, setReasoningTopics] = useState([])

  useEffect(() => {
    api.get('/topics').then((res) => {
      const list = res.data.data || []
      setTopics(list)
      setSelected(list.map((t) => t._id))
      if (category === 'reasoning') {
        const rTopics = list.filter((t) => t.name && /^Data Sufficiency|^Arrangements|^Logical|^Syllogism|^Data Interpretation|^Coding-Decoding|^Logical Combinations|^Logical Sequence|^Calendar|^Blood Relations|^Direction Sense|^Seating Arrangement|^Number Series|^Clock|^Classification|^Series/.test(t.name))
        setReasoningTopics(rTopics.map((t) => t._id))
      } else {
        setReasoningTopics([])
      }
    })
  }, [category])

  const availableAptitude = useMemo(() =>
    topics.filter((t) => selected.includes(t._id) && t.category !== 'reasoning').reduce((sum, t) => sum + (t.questionCount || 0), 0),
    [topics, selected])
  const availableReasoning = useMemo(() =>
    topics.filter((t) => selected.includes(t._id) && t.category === 'reasoning').reduce((sum, t) => sum + (t.questionCount || 0), 0),
    [topics, selected])
  const availableMixed = useMemo(() => availableAptitude + availableReasoning, [availableAptitude, availableReasoning])
  const available = useMemo(() => {
    if (category === 'aptitude') return availableAptitude
    if (category === 'reasoning') return availableReasoning
    return availableMixed
  }, [category, availableAptitude, availableReasoning, availableMixed])

  const applyPreset = (id) => {
    setPreset(id)
    const p = PRESETS.find((x) => x.id === id)
    if (p && id !== 'custom') { setNumberOfQuestions(p.questions); setDurationMinutes(p.minutes) }
  }

  const toggle = (id) => {
    setSelected((curr) => (curr.includes(id) ? curr.filter((x) => x !== id) : [...curr, id]))
  }

  const start = async (e) => {
    e.preventDefault()
    setError('')
    if (!selected.length) { setError('Select at least one topic'); return }
    setBusy(true)
    try {
      let selectedTopics = selected
      let numberOfQuestionsLocal = numberOfQuestions
      if (category === 'reasoning') {
        selectedTopics = reasoningTopics.filter((t) => selected.includes(t) || reasoningTopics.includes(t))
        numberOfQuestionsLocal = Math.min(numberOfQuestions, availableReasoning)
        if (numberOfQuestionsLocal < 1) { setError('No approved reasoning questions in the selected topics yet'); setBusy(false); return }
      } else if (category === 'mixed') {
        const aptTopicIds = selected.filter((t) => topics.some((t2) => t2._id.toString() === t.toString() && t2.category !== 'reasoning'))
        const reasonTopicIds = reasoningTopics.filter((t) => selected.includes(t) || reasoningTopics.includes(t))
        selectedTopics = [...aptTopicIds, ...reasonTopicIds]
        numberOfQuestionsLocal = Math.min(numberOfQuestions, availableMixed)
        if (numberOfQuestionsLocal < 1) { setError('No questions available for the mixed test'); setBusy(false); return }
      }
      const res = await api.post('/mocktest/configure', {
        selectedTopics,
        numberOfQuestions: numberOfQuestionsLocal,
        durationMinutes,
        difficulty,
        questionOrder,
        title: PRESETS.find((p) => p.id === preset)?.label || 'Mock Test',
      })
      sessionStorage.setItem(`am_test_${res.data.testId}`, JSON.stringify(res.data))
      navigate(`/exam/${res.data.testId}`)
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start test')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="space-y-10" onSubmit={start}>
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Test Library</span>
        <h1 className="mt-1 font-sans text-4xl font-800 tracking-tight text-ink-950 dark:text-white">Configure mock test</h1>
        <p className="mt-2 text-ink-700 dark:text-slate-400">
          <span className="font-semibold text-teal-600 dark:text-teal-400">{available}</span> approved questions available in the current selection.
        </p>
      </div>

      {/* Category */}
      <section>
        <h2 className="font-sans text-lg font-700 tracking-tight text-ink-950 dark:text-white mb-3">Category</h2>
        <div className="flex flex-wrap gap-2">
          {['aptitude', 'reasoning', 'mixed'].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-5 py-2 text-sm font-semibold capitalize transition-all duration-150 ${
                category === cat
                  ? 'border-teal-600 bg-teal-600 text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)]'
                  : 'border-teal-200 bg-white text-ink-700 hover:border-teal-400 hover:bg-teal-50 dark:border-dark-border dark:bg-dark-800 dark:text-slate-300 dark:hover:bg-dark-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <p className="mt-2 text-sm text-ink-700 dark:text-slate-400">
          {category === 'aptitude' ? 'Aptitude questions only' : category === 'reasoning' ? 'Reasoning questions only' : 'Mixed Aptitude + Reasoning'}
        </p>
      </section>

      {/* Reasoning topics (shown when category = reasoning) */}
      {category === 'reasoning' && (
        <section>
          <h2 className="font-sans text-lg font-700 tracking-tight text-ink-950 dark:text-white mb-3">Reasoning Topics</h2>
          <div className="grid gap-2">
            {topics.map((t) => {
              const isReasoning = /^Data Sufficiency|^Arrangements|^Logical|^Syllogism|^Data Interpretation|^Coding-Decoding|^Logical Combinations|^Logical Sequence|^Calendar|^Blood Relations|^Direction Sense|^Seating Arrangement|^Number Series|^Clock|^Classification|^Series/.test(t.name)
              if (!isReasoning) return null
              return (
                <label key={t._id} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-100/80 bg-white p-4 hover:border-teal-300 hover:bg-teal-50/50 transition-all duration-150 dark:border-dark-border dark:bg-dark-800 dark:hover:bg-dark-700">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-4 w-4 rounded accent-teal-600"
                    checked={selected.includes(t._id) || reasoningTopics.includes(t._id)}
                    onChange={() => toggle(t._id)}
                  />
                  <span>
                    <span className="block font-semibold text-ink-950 dark:text-white">{t.name}</span>
                    <span className="text-sm text-ink-700 dark:text-slate-400">{t.questionCount} questions</span>
                  </span>
                </label>
              )
            })}
          </div>
        </section>
      )}

      {/* Select Reasoning Topics (second block when category = reasoning) */}
      {category === 'reasoning' && (
        <section>
          <h2 className="font-sans text-lg font-700 tracking-tight text-ink-950 dark:text-white mb-3">Select Reasoning Topics</h2>
          <div className="grid gap-2">
            {reasoningTopics.map((tId) => {
              const topic = topics.find((t) => t._id.toString() === tId)
              if (!topic) return null
              return (
                <label key={tId} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-100/80 bg-white p-4 hover:border-teal-300 hover:bg-teal-50/50 transition-all duration-150 dark:border-dark-border dark:bg-dark-800 dark:hover:bg-dark-700">
                  <input type="checkbox" className="mt-0.5 h-4 w-4 rounded accent-teal-600" checked={selected.includes(tId)} onChange={() => toggle(tId)} />
                  <span>
                    <span className="block font-semibold text-ink-950 dark:text-white">{topic.name}</span>
                    <span className="text-sm text-ink-700 dark:text-slate-400">{topic.questionCount} questions</span>
                  </span>
                </label>
              )
            })}
          </div>
        </section>
      )}

      {/* Aptitude/Mixed topics */}
      {category !== 'reasoning' && (
        <section>
          <h2 className="font-sans text-lg font-700 tracking-tight text-ink-950 dark:text-white mb-3">Topics</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {topics.map((t) => (
              <label key={t._id} className="flex cursor-pointer items-start gap-3 rounded-2xl border border-teal-100/80 bg-white p-4 hover:border-teal-300 hover:bg-teal-50/50 transition-all duration-150 dark:border-dark-border dark:bg-dark-800 dark:hover:bg-dark-700">
                <input type="checkbox" className="mt-0.5 h-4 w-4 rounded accent-teal-600" checked={selected.includes(t._id)} onChange={() => toggle(t._id)} />
                <span>
                  <span className="block font-semibold text-ink-950 dark:text-white">{t.name}</span>
                  <span className="text-sm text-ink-700 dark:text-slate-400">{t.questionCount} questions</span>
                </span>
              </label>
            ))}
          </div>
        </section>
      )}

      {/* Test Instruction / Preset Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {PRESETS.map((p) => (
          <button
            type="button"
            key={p.id}
            onClick={() => applyPreset(p.id)}
            className={`rounded-3xl border p-5 text-left transition-all duration-150 ${
              preset === p.id
                ? 'border-teal-600 bg-gradient-to-br from-teal-600 to-teal-700 text-white shadow-[0_8px_24px_rgba(13,148,136,0.4)]'
                : 'border-teal-100/80 bg-white hover:border-teal-300 hover:shadow-card dark:border-dark-border dark:bg-dark-800 dark:hover:bg-dark-700'
            }`}
          >
            <p className={`font-sans text-base font-700 ${preset === p.id ? 'text-white' : 'text-ink-950 dark:text-white'}`}>{p.label}</p>
            {p.id !== 'custom' && (
              <p className={`mt-1 text-sm ${preset === p.id ? 'text-teal-200' : 'text-ink-700 dark:text-slate-400'}`}>
                {p.questions} questions · {p.minutes} min
              </p>
            )}
          </button>
        ))}
      </section>

      {/* Parameters */}
      <div className="grid gap-5 md:grid-cols-2">
        <label className="text-sm font-medium text-ink-900 dark:text-slate-200">
          Number of questions
          <input
            type="number"
            min={1}
            max={Math.max(1, available)}
            className="input-base mt-1.5"
            value={numberOfQuestions}
            onChange={(e) => { setPreset('custom'); setNumberOfQuestions(Number(e.target.value)) }}
          />
        </label>
        <label className="text-sm font-medium text-ink-900 dark:text-slate-200">
          Duration (minutes)
          <input
            type="number"
            min={5}
            className="input-base mt-1.5"
            value={durationMinutes}
            onChange={(e) => { setPreset('custom'); setDurationMinutes(Number(e.target.value)) }}
          />
        </label>
        <label className="text-sm font-medium text-ink-900 dark:text-slate-200">
          Difficulty
          <select className="input-base mt-1.5" value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option>Mixed</option>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
        </label>
        <label className="text-sm font-medium text-ink-900 dark:text-slate-200">
          Question order
          <select className="input-base mt-1.5" value={questionOrder} onChange={(e) => setQuestionOrder(e.target.value)}>
            <option value="random">Randomized</option>
            <option value="sequential">Sequential</option>
          </select>
        </label>
      </div>

      {numberOfQuestions > available && (
        <p className="text-sm text-amber-600 font-medium dark:text-amber-400">
          Requested count will be capped at {available} available questions.
        </p>
      )}
      {error && (
        <p className="rounded-xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </p>
      )}

      <button disabled={busy} className="btn-primary px-8 py-3 text-base">
        {busy ? 'Starting…' : 'Begin examination'} {!busy && <ChevronRight size={16} />}
      </button>
    </form>
  )
}
