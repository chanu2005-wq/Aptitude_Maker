import { useEffect, useState } from 'react'
import api from '../api/client'
import { ShieldCheck, AlertCircle, CheckCircle2, XCircle, BarChart2, RefreshCw, Edit3 } from 'lucide-react'

export default function Admin() {
  const [stats, setStats] = useState(null)
  const [report, setReport] = useState([])
  const [pending, setPending] = useState([])
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  /* AI enrichment */
  const [enrichReport, setEnrichReport] = useState(null)
  const [reviewQueue, setReviewQueue] = useState([])
  const [enrichLoading, setEnrichLoading] = useState(false)
  const [enrichResult, setEnrichResult] = useState(null)

  const load = () => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/import-report'),
      api.get('/admin/questions/pending'),
      api.get('/admin/questions/missing-fields-report'),
      api.get('/admin/questions/review-queue'),
    ])
      .then(([s, r, p, m, q]) => {
        setStats(s.data.data)
        setReport(r.data.data || [])
        setPending(p.data.data || [])
        setEnrichReport(m.data.data || {})
        setReviewQueue(q.data.data || [])
      })
      .catch((err) => setError(err.response?.data?.message || 'Admin data unavailable'))
  }

  useEffect(load, [])

  const verify = async (id, status) => {
    await api.patch(`/questions/${id}/verify`, { status, notes: note })
    setNote('')
    load()
  }

  const runEnrichment = async () => {
    setEnrichLoading(true)
    setEnrichResult(null)
    try {
      const res = await api.post('/admin/questions/enrich?limit=50')
      setEnrichResult(res.data.data)
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Enrichment failed')
    } finally {
      setEnrichLoading(false)
    }
  }

  const reviewDecision = async (id, field, decision, value) => {
    try {
      await api.post(`/admin/questions/${id}/review`, { field, decision, value: decision === 'accept' ? value : null })
      load()
    } catch (err) {
      setError(err.response?.data?.message || 'Review decision failed')
    }
  }

  if (error) return <p className="rounded-xl bg-red-50 p-4 text-sm text-red-600">{error}</p>
  if (!stats) return <p className="text-ink-700">Loading admin…</p>

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <span className="text-xs font-semibold uppercase tracking-widest text-teal-600 dark:text-teal-400">Administration</span>
        <h1 className="mt-1 font-sans text-4xl font-800 tracking-tight text-ink-950 dark:text-white flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 to-teal-700 text-white">
            <ShieldCheck size={18} />
          </span>
          Admin
        </h1>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k} className="card rounded-3xl border border-teal-100/80 bg-white p-4 dark:border-dark-border dark:bg-dark-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-600 dark:text-slate-400">{k}</p>
            <p className="mt-2 font-sans text-2xl font-800 tracking-tight text-ink-950 dark:text-white">{v}</p>
          </div>
        ))}
      </div>

      {/* Import report */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <BarChart2 size={18} className="text-teal-600" />
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Import report</h2>
        </div>
        <ul className="divide-y divide-teal-100/80 overflow-hidden rounded-3xl border border-teal-100/80 bg-white dark:divide-dark-border dark:border-dark-border dark:bg-dark-800">
          {report.map((row) => (
            <li key={row._id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm text-ink-700 dark:text-slate-300">
              <span className="font-semibold text-ink-950 dark:text-white">{row._id || 'unknown'}</span>
              <div className="flex flex-wrap gap-4">
                <span>{row.count} total</span>
                <span className="text-green-600 dark:text-green-400 font-medium">{row.approved} approved</span>
                <span className="text-amber-600 dark:text-amber-400 font-medium">{row.pending} pending</span>
                <span className="text-red-600 dark:text-red-400 font-medium">{row.rejected} rejected</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Pending review */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle size={18} className="text-amber-500" />
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">Pending review</h2>
        </div>
        <textarea
          className="input-base h-20 resize-none mb-4"
          placeholder="Optional verification notes"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <ul className="space-y-4">
          {pending.map((q) => (
            <li key={q._id} className="card rounded-3xl border border-teal-100/80 bg-white p-5 dark:border-dark-border dark:bg-dark-800">
              <p className="text-xs font-medium text-ink-600 dark:text-slate-500">
                {q.sourceFile} #{q.sourceQuestionNumber} · {q.topicId?.name} · {q.questionType}
              </p>
              <p className="math-text mt-2.5 text-ink-950 dark:text-white">{q.questionText}</p>
              <p className="mt-2.5 text-sm text-ink-700 dark:text-slate-400">
                Derived / stored answer: <strong className="text-ink-950 dark:text-white">{q.correctAnswer || '—'}</strong>
              </p>
              {q.flags?.reviewReason && (
                <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-red-600 dark:text-red-400">
                  <AlertCircle size={14} /> {q.flags.reviewReason}
                </p>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => verify(q._id, 'approved')}
                  className="btn-primary py-2 px-4 text-sm"
                >
                  <CheckCircle2 size={14} /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => verify(q._id, 'rejected')}
                  className="btn-ghost py-2 px-4 text-sm text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-900/20"
                >
                  <XCircle size={14} /> Reject
                </button>
              </div>
            </li>
          ))}
          {!pending.length && (
            <p className="rounded-2xl border border-teal-100/80 bg-white px-5 py-4 text-ink-700 dark:border-dark-border dark:bg-dark-800 dark:text-slate-400">
              No pending questions.
            </p>
          )}
        </ul>
      </section>

      {/* AI Enrichment */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw size={18} className="text-teal-600" />
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">AI Enrichment</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-4 mb-6">
          {['subtopic', 'correctAnswer', 'explanation', 'formula_used', 'tags'].map((key) => (
            <div key={key} className="card rounded-2xl border border-teal-100/80 bg-white p-4 dark:border-dark-border dark:bg-dark-800">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-600 dark:text-slate-400">{key}</p>
              <p className="mt-1 font-sans text-2xl font-800 tracking-tight text-ink-950 dark:text-white">
                {enrichReport?.[key] ?? 0}
              </p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-3 mb-4">
          <button
            type="button"
            disabled={enrichLoading}
            onClick={runEnrichment}
            className="btn-primary px-5 py-2.5 text-sm"
          >
            {enrichLoading ? 'Enriching…' : 'Run AI enrichment (limit 50)'}
          </button>
          {enrichResult && (
            <div className="text-sm text-ink-700 dark:text-slate-300">
              Enriched {enrichResult.enriched} · needs review {enrichResult.needsReview} · errors {enrichResult.errors}
            </div>
          )}
        </div>
      </section>

      {/* AI Review Queue */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <AlertCircle size={18} className="text-amber-500" />
          <h2 className="font-sans text-xl font-700 tracking-tight text-ink-950 dark:text-white">AI review queue</h2>
        </div>
        <ul className="space-y-4">
          {reviewQueue.map((q) => (
            <li key={q._id} className="card rounded-3xl border border-teal-100/80 bg-white p-5 dark:border-dark-border dark:bg-dark-800">
              <p className="text-xs font-medium text-ink-600 dark:text-slate-500">
                {q.sourceFile} #{q.sourceQuestionNumber} · confidence {((q.ai_confidence || 0) * 100).toFixed(0)}%
              </p>
              <p className="math-text mt-2.5 text-ink-950 dark:text-white">{q.questionText}</p>
              <div className="mt-3 space-y-2">
                {['subtopic', 'difficulty', 'correctAnswer', 'explanation', 'formula_used', 'tags']
                  .filter((f) => q.ai_filled_fields && q.ai_filled_fields.includes(f))
                  .map((f) => {
                    const val =
                      f === 'tags' ? (q.tags || []).join(', ') : q[f]
                    return (
                      <div key={f} className="flex items-center gap-3">
                        <span className="text-xs font-semibold text-teal-600 dark:text-teal-400 uppercase">AI {f}</span>
                        <span className="text-xs text-ink-700 dark:text-slate-300 truncate max-w-xs">{val || '—'}</span>
                        <button
                          type="button"
                          onClick={() => reviewDecision(q._id, f, 'accept', val)}
                          className="text-[10px] px-2 py-0.5 rounded border border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-900/30 dark:bg-green-900/20 dark:text-green-400"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewDecision(q._id, f, 'reject')}
                          className="text-[10px] px-2 py-0.5 rounded border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-400"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const v = window.prompt(`Edit ${f}`, val || '')
                            if (v !== null) reviewDecision(q._id, f, 'accept', v)
                          }}
                          className="text-[10px] px-2 py-0.5 rounded border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-900/30 dark:bg-amber-900/20 dark:text-amber-400"
                        >
                          Edit
                        </button>
                      </div>
                    )
                  })}
              </div>
              {q.ai_filled_fields && q.ai_filled_fields.length && (
                <p className="mt-2 text-[11px] text-ink-500 dark:text-slate-500">AI-filled: {q.ai_filled_fields.join(', ')}</p>
              )}
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => reviewDecision(q._id, 'correctAnswer', 'accept', q.correctAnswer)}
                  className="btn-primary py-2 px-4 text-sm"
                >
                  <CheckCircle2 size={14} /> Accept answer
                </button>
                <button
                  type="button"
                  onClick={() => reviewDecision(q._id, 'correctAnswer', 'reject')}
                  className="btn-ghost py-2 px-4 text-sm text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-900/20"
                >
                  <XCircle size={14} /> Reject answer
                </button>
              </div>
            </li>
          ))}
          {!reviewQueue.length && (
            <p className="rounded-2xl border border-teal-100/80 bg-white px-5 py-4 text-ink-700 dark:border-dark-border dark:bg-dark-800 dark:text-slate-400">
              No questions awaiting AI review.
            </p>
          )}
        </ul>
      </section>
    </div>
  )
}
