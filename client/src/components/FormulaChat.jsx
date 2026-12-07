import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Copy,
  X,
  Minus,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Bot,
  MessageCircle,
} from 'lucide-react'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import katex from 'katex'
import 'katex/dist/katex.min.css'

/* ------------------------------------------------------------------ */
/* Error categories — kept in sync with backend categorization        */
/* ------------------------------------------------------------------ */
const ErrorCategory = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  CORS_ERROR: 'CORS_ERROR',
  API_KEY_ERROR: 'API_KEY_ERROR',
  INVALID_MODEL: 'INVALID_MODEL',
  RATE_LIMIT: 'RATE_LIMIT',
  PROVIDER_ERROR: 'PROVIDER_ERROR',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  INVALID_RESPONSE: 'INVALID_RESPONSE',
  SERVER_ERROR: 'SERVER_ERROR',
}

const categoryMessages = {
  [ErrorCategory.NETWORK_ERROR]: 'Network error — unable to reach the server.',
  [ErrorCategory.CORS_ERROR]: 'CORS error — cross-origin request blocked.',
  [ErrorCategory.API_KEY_ERROR]: 'AI service not configured — missing API key.',
  [ErrorCategory.INVALID_MODEL]: 'AI model not available.',
  [ErrorCategory.RATE_LIMIT]: 'Rate limit exceeded — please wait and try again.',
  [ErrorCategory.PROVIDER_ERROR]: 'AI service temporarily unavailable.',
  [ErrorCategory.REQUEST_TIMEOUT]: 'Request timed out — please try again.',
  [ErrorCategory.INVALID_RESPONSE]: 'Invalid response from the server.',
  [ErrorCategory.SERVER_ERROR]: 'Server error — please try again.',
}

/* ------------------------------------------------------------------ */
/* Config object — override via window.__FA_CHAT_CONFIG__ if needed   */
/* ------------------------------------------------------------------ */
const CONFIG = {
  botName: 'Formula Assistant',
  primaryColor: '#0D9488',
  welcomeMessage:
    'Hi! I can help with aptitude and reasoning formulas. Ask me about percentages, profit & loss, time & work, blood relations, coding-decoding, and more.',
  quickReplies: [
    'Percentage change formula',
    'Simple interest formula',
    'Blood relations tips',
    'Coding-decoding tricks',
    'Profit and loss formula',
    'Time and work formula',
  ],
  apiBase: '/api',
  requestTimeoutMs: 30000,
  maxRetries: 2,
}

const userCfg = (typeof window !== 'undefined' && window.__FA_CHAT_CONFIG__) || {}
const config = { ...CONFIG, ...userCfg }

/* ------------------------------------------------------------------ */
/* Math helpers                                                       */
/* ------------------------------------------------------------------ */
// Currency-like: optional symbol + digits, e.g. ₹50, $5, $50, Rs 100
const CURRENCY_RE = /^(₹|Rs?\.?\s*)?\d+([.,]\d+)?$/
// $...$ is math only if it contains letters, backslash, or math operators
const MATH_INLINE_RE = /\$([^$]+)\$/
const MATH_INLINE_GLOBAL = /\$([^$]+)\$/g
const MATH_DISPLAY_RE = /\\\[([\s\S]*?)\\\]/g
const MATH_INLINE_LATEX_RE = /\\\(([\s\S]*?)\\/g

function isCurrencyLike(text) {
  return CURRENCY_RE.test(text.trim())
}

// Protect $$...$$ and \( \) and \[ \] blocks, replace $...$ (non-currency) with placeholders,
// run marked, then render each placeholder with KaTeX.
function renderMarkdown(text) {
  const placeholders = []
  let protectedText = text

  // Protect display math \[...\] and inline LaTeX \(...\) first
  protectedText = protectedText.replace(MATH_DISPLAY_RE, (m, inner) => {
    const id = `__MATH_${placeholders.length}__`
    placeholders.push({ id, kind: 'display', inner })
    return id
  })
  protectedText = protectedText.replace(MATH_INLINE_LATEX_RE, (m, inner) => {
    const id = `__MATH_${placeholders.length}__`
    placeholders.push({ id, kind: 'inline', inner })
    return id
  })
  // Protect $$...$$
  protectedText = protectedText.replace(/\$\$([\s\S]*?)\$\$/g, (m, inner) => {
    const id = `__MATH_${placeholders.length}__`
    placeholders.push({ id, kind: 'display', inner })
    return id
  })
  // Replace $...$ with placeholder only when not currency-like
  protectedText = protectedText.replace(MATH_INLINE_GLOBAL, (m, inner) => {
    if (isCurrencyLike(inner)) return m // leave literal (currency)
    const id = `__MATH_${placeholders.length}__`
    placeholders.push({ id, kind: 'inline', inner })
    return id
  })

  const html = marked.parse(protectedText)

  let out = html
  for (const { id, kind, inner } of placeholders) {
    let katexHtml = ''
    try {
      katexHtml = katex.renderToString(inner.trim(), {
        throwOnError: false,
        displayMode: kind === 'display',
      })
    } catch {
      katexHtml = `<span class="katex-fallback">${
        kind === 'display' ? '\\[ ' : '\\('
      }${inner}${
        kind === 'display' ? ' \\]' : '\\)'
      }</span>`
    }
    const el = document.createElement('div')
    el.innerHTML = katexHtml
    const first = el.firstElementChild || el.firstChild
    if (first) {
      first.className = (first.className || '') + ` fa-chat-math fa-chat-math-${kind}`
    }
    out = out.split(id).join(el.innerHTML)
  }
  return out
}

const purify = DOMPurify

function sanitize(html) {
  return purify.sanitize(html, {
    ADD_TAGS: ['math', 'mfrac', 'mi', 'mo', 'mn', 'ms', 'mtext', 'annotation', 'semantics'],
    ADD_ATTR: ['class', 'id', 'style'],
    USE_PROFILES: { mathMl: true },
  })
}

function escapeHtml(text) {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

/* ------------------------------------------------------------------ */
/* Categorize a frontend fetch error.                                 */
/* ------------------------------------------------------------------ */
function categorizeFrontendError(err, status = null) {
  const msg = (err && err.message) ? err.message.toLowerCase() : ''
  if (!status && msg) {
    if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('econnrefused')) {
      return { category: ErrorCategory.NETWORK_ERROR, message: categoryMessages.NETWORK_ERROR, retryable: true }
    }
    if (msg.includes('cors')) {
      return { category: ErrorCategory.CORS_ERROR, message: categoryMessages.CORS_ERROR, retryable: false }
    }
    if (err.name === 'AbortError' || msg.includes('timeout')) {
      return { category: ErrorCategory.REQUEST_TIMEOUT, message: categoryMessages.REQUEST_TIMEOUT, retryable: true }
    }
  }
  if (status === 429) return { category: ErrorCategory.RATE_LIMIT, message: categoryMessages.RATE_LIMIT, retryable: true }
  if (status === 401 || status === 403) return { category: ErrorCategory.API_KEY_ERROR, message: categoryMessages.API_KEY_ERROR, retryable: false }
  if (status === 400) return { category: ErrorCategory.INVALID_MODEL, message: categoryMessages.INVALID_MODEL, retryable: false }
  if (status === 502 || status === 503 || status === 504) return { category: ErrorCategory.PROVIDER_ERROR, message: categoryMessages.PROVIDER_ERROR, retryable: true }
  if (status === 500) return { category: ErrorCategory.SERVER_ERROR, message: categoryMessages.SERVER_ERROR, retryable: true }
  if (status) return { category: ErrorCategory.PROVIDER_ERROR, message: `Server error (HTTP ${status}).`, retryable: true }
  return { category: ErrorCategory.SERVER_ERROR, message: categoryMessages.SERVER_ERROR, retryable: false }
}

/* ------------------------------------------------------------------ */
/* Component                                                          */
/* ------------------------------------------------------------------ */
export default function FormulaChat() {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState([])
  const [sessionId, setSessionId] = useState(null)
  const [feedbackSet, setFeedbackSet] = useState(new Set()) // messageIds with feedback
  const [showTooltip, setShowTooltip] = useState(true)
  const [retryCount, setRetryCount] = useState(0)

  const rootRef = useRef(null)
  const launcherRef = useRef(null)
  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)
  const abortRef = useRef(null)
  const startTimeRef = useRef(Date.now())

  const isDark = () =>
    document.documentElement.classList.contains('dark') ||
    window.matchMedia('(prefers-color-scheme: dark)').matches

  /* -------- sessionId + persistence -------- */
  useEffect(() => {
    let stored = null
    try {
      stored = sessionStorage.getItem('fa_chat_session')
    } catch {
      /* ignore */
    }
    if (!stored) {
      stored = 'fa_' + Math.random().toString(36).slice(2) + Date.now().toString(36)
      try {
        sessionStorage.setItem('fa_chat_session', stored)
      } catch {
        /* ignore */
      }
    }
    setSessionId(stored)

    // Restore conversation from sessionStorage
    let restored = []
    try {
      restored = JSON.parse(sessionStorage.getItem('fa_chat_messages') || '[]')
    } catch {
      restored = []
    }
    if (Array.isArray(restored)) setMessages(restored)
    if (restored.length && !isOpen) {
      // keep conversation but start closed (launcher only)
    }
  }, [])

  // Persist messages whenever they change
  useEffect(() => {
    try {
      sessionStorage.setItem('fa_chat_messages', JSON.stringify(messages))
    } catch {
      /* ignore */
    }
  }, [messages])

  /* -------- welcome message -------- */
  useEffect(() => {
    if (messages.length === 0 && sessionId) {
      addBotMessage(config.welcomeMessage)
    }
  }, [sessionId])

  /* -------- helpers -------- */
  const addUserMessage = (text) => {
    const id = 'm_' + Math.random().toString(36).slice(2) + Date.now()
    const msg = { id, role: 'user', content: text, feedback: null }
    setMessages((prev) => [...prev, msg])
    return id
  }

  const addBotMessage = (text, tempId = null) => {
    const id = tempId || 'm_' + Math.random().toString(36).slice(2) + Date.now()
    const msg = { id, role: 'model', content: text, feedback: null }
    setMessages((prev) => [...prev, msg])
    return id
  }

  const updateBotMessage = (id, text) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, content: text } : m))
    )
  }

  const scrollBottom = () => {
    requestAnimationFrame(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    })
  }

  /* -------- Core SSE stream with retry -------- */
  const runStream = useCallback(
    async (text, userId, botId, attempt) => {
      const maxRetries = config.maxRetries
      const startTime = startTimeRef.current

      try {
        const res = await fetch(`${config.apiBase}/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionId, message: text.trim() }),
          signal: abortRef.current.signal,
        })

        const duration = Date.now() - startTime
        console.log(`[chat-frontend] Response status=${res.status} duration=${duration}ms attempt=${attempt + 1}`)

        if (!res.ok || !res.body) {
          const cat = categorizeFrontendError(null, res.status)
          console.error(`[chat-frontend] HTTP error ${res.status} — ${cat.category}`)
          throw new Error(cat.message)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let full = ''
        let done = false
        let serverError = null

        while (!done) {
          const { value, done: d } = await reader.read()
          done = d
          if (value) buffer += decoder.decode(value, { stream: true })

          // Split SSE frames on blank lines
          const parts = buffer.split('\n\n')
          buffer = parts.pop() // keep incomplete tail
          for (const part of parts) {
            const line = part.trim()
            if (!line.startsWith('data:')) continue
            const payload = line.slice(5).trim()
            if (!payload || payload === '[DONE]') continue
            let data
            try {
              data = JSON.parse(payload)
            } catch {
              continue
            }
            if (data.type === 'delta' && data.delta) {
              full += data.delta
              updateBotMessage(botId, full)
              scrollBottom()
            } else if (data.type === 'error') {
              serverError = data.error || 'AI request failed'
              console.error(`[chat-frontend] Server error event — ${serverError}`)
              break
            } else if (data.type === 'done') {
              full = data.text || full
              updateBotMessage(botId, full)
              done = true
            }
          }
          if (done || serverError) break
        }

        if (serverError) {
          throw new Error(serverError)
        }

        if (!full.trim()) {
          updateBotMessage(botId, "I didn't get a response. Please try again.")
        }
      } catch (err) {
        if (err.name === 'AbortError') {
          updateBotMessage(botId, '[Request cancelled]')
          return
        }

        const cat = categorizeFrontendError(err)
        console.error(`[chat-frontend] Request failed — ${cat.category}: ${err.message}`)

        // Retry logic: only retry network errors, rate limits, and provider errors
        const retryable =
          cat.category === ErrorCategory.NETWORK_ERROR ||
          cat.category === ErrorCategory.RATE_LIMIT ||
          cat.category === ErrorCategory.PROVIDER_ERROR ||
          cat.category === ErrorCategory.REQUEST_TIMEOUT

        if (retryable && attempt < maxRetries) {
          setRetryCount(attempt + 1)
          const backoffMs = Math.min(1000 * (attempt + 1), 5000)
          console.warn(
            `[chat-frontend] Retrying in ${backoffMs}ms (attempt ${attempt + 1}/${maxRetries}) — ${cat.category}`
          )
          await new Promise((r) => setTimeout(r, backoffMs))
          return runStream(text, userId, botId, attempt + 1)
        }

        setError(cat.message)
        updateBotMessage(botId, `⚠ ${cat.message} — click Retry below.`)
      }
    },
    [sessionId, config.maxRetries]
  )

  /* -------- sendMessage entry point -------- */
  const sendMessage = useCallback(
    async (text) => {
      if (!text.trim() || loading) return
      setError(null)
      setRetryCount(0)

      const startTime = Date.now()
      startTimeRef.current = startTime
      console.log(
        `[chat-frontend] Request started endpoint=/api/chat msgLen=${text.trim().length}`
      )

      abortRef.current = new AbortController()

      // Set a timeout on the abort controller
      const timeoutId = setTimeout(() => {
        abortRef.current.abort()
      }, config.requestTimeoutMs)

      const userId = addUserMessage(text)
      setInput('')
      setLoading(true)

      // optimistic bot placeholder (replaced/streamed into)
      const botId = addBotMessage('', `bot_${userId}`)

      try {
        await runStream(text, userId, botId, 0)
      } finally {
        clearTimeout(timeoutId)
        setLoading(false)
        abortRef.current = null
        scrollBottom()
      }
    },
    [loading, runStream]
  )

  const retryLast = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')
    if (!lastUser) return
    setError(null)
    setRetryCount(0)
    sendMessage(lastUser.content)
  }, [messages, sendMessage])

  /* -------- feedback -------- */
  const toggleFeedback = (messageId, rating) => {
    setFeedbackSet((prev) => {
      const next = new Set(prev)
      if (next.has(messageId)) next.delete(messageId)
      else next.add(messageId)
      return next
    })
    ;(async () => {
      try {
        await fetch(`${config.apiBase}/chat/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messageId, rating }),
        })
      } catch {
        /* ignore feedback failures */
      }
    })()
  }

  const hasFeedback = (messageId) => feedbackSet.has(messageId)

  /* -------- copy -------- */
  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }

  /* -------- input handling -------- */
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
    // Shift+Enter = newline (default textarea behavior)
  }

  const handleSend = () => {
    if (!input.trim() || loading) return
    sendMessage(input.trim())
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    handleSend()
  }

  /* -------- auto-grow textarea -------- */
  const grow = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`
  }, [])

  useEffect(() => {
    grow()
  }, [input, grow])

  /* -------- focus trap on open -------- */
  useEffect(() => {
    if (!isOpen) return
    const focusable = rootRef.current?.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const first = focusable?.[0]
    const last = focusable?.[focusable.length - 1]
    if (first) first.focus()

    const onKeydown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        setShowTooltip(true)
        return
      }
      if (e.key === 'Tab') {
        e.preventDefault()
        if (e.shiftKey) {
          if (document.activeElement === first) last.focus()
          else first.focus()
        } else {
          if (document.activeElement === last) first.focus()
          else last.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeydown)
    return () => document.removeEventListener('keydown', onKeydown)
  }, [isOpen])

  /* -------- dark mode listener -------- */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', () => {})
    return () => mq.removeEventListener('change', () => {})
  }, [])

  /* -------- render -------- */
  const primary = config.primaryColor

  return (
    <div className="fa-chat-root" ref={rootRef}>
      {/* Launcher (shown when closed or minimized) */}
      {!isOpen && (
        <button
          ref={launcherRef}
          type="button"
          aria-label="Open Formula Assistant"
          title={showTooltip ? 'Formula Assistant' : ''}
          className={`fixed right-[24px] bottom-[24px] z-[2147483000] flex h-12 w-12 items-center justify-center rounded-full border-0 bg-[#0D9488] text-white shadow-[0_8px_24px_rgba(13,148,136,0.4)] transition-all duration-200 hover:bg-[#0F766E] focus-visible:ring-2 focus-visible:ring-[#0D9488] focus-visible:ring-offset-2`}
          onClick={() => {
            setIsOpen(true)
            setShowTooltip(false)
          }}
        >
          <Bot size={20} strokeWidth={2} />
          <span className="sr-only">Open Formula Assistant</span>
        </button>
      )}

      {/* Chat window */}
      {isOpen && (
        <div
          className={`fixed z-[2147483000] right-[24px] bottom-[24px] ${
            window.innerWidth < 480
              ? 'left-[24px] top-[24px] h-[calc(100vh-48px)] w-[calc(100vw-48px)]'
              : 'w-80 h-[90vh] max-h-[640px]'
          } rounded-[1.5rem] border border-teal-200 bg-white shadow-card dark:border-dark-border dark:bg-dark-800 flex flex-col transition-all duration-300`}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-teal-100 dark:border-dark-border bg-white/60 dark:bg-dark-900/60 backdrop-blur">
            <div className="flex items-center gap-3">
              <div className={`flex h-8 w-8 items-center justify-center rounded-full bg-[${primary}] text-white`}>
                <Bot size={16} strokeWidth={2} />
              </div>
              <div>
                <div className="font-semibold text-ink-900 dark:text-white">{config.botName}</div>
                <div className="text-xs text-ink-600 dark:text-slate-400">Aptitude & reasoning formulas</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Minimize chat"
                className="p-2 rounded-full hover:bg-teal-50 dark:hover:bg-dark-700 text-ink-700 dark:text-slate-300 transition-colors"
                onClick={() => {
                  setIsOpen(false)
                  setShowTooltip(true)
                }}
              >
                <Minus size={16} strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Close chat session"
                className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-900/20 text-ink-700 dark:text-slate-300 transition-colors"
                onClick={() => {
                  setMessages([])
                  setFeedbackSet(new Set())
                  setError(null)
                  setRetryCount(0)
                  setIsOpen(false)
                  setShowTooltip(true)
                  try {
                    sessionStorage.removeItem('fa_chat_messages')
                  } catch {}
                }}
              >
                <X size={16} strokeWidth={2} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth" aria-live="polite" aria-label="Chat messages">
            {messages.length === 0 && !loading && (
              <div className="text-sm text-ink-600 dark:text-slate-400 italic">Start a conversation below.</div>
            )}
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`max-w-[80%] ${
                  msg.role === 'user'
                    ? 'ml-auto text-right'
                    : 'mr-auto text-left'
                }`}
              >
                {msg.role === 'user' ? (
                  <div className="inline-block p-3 rounded-2xl border border-teal-200 bg-[${primary}] text-white dark:border-dark-border">
                    <span className="break-words">{msg.content}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2 mb-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                        {config.botName}
                      </span>
                    </div>
                    <div
                      className="inline-block p-3 rounded-2xl border border-teal-100/80 bg-white dark:border-dark-border dark:bg-dark-700 text-ink-900 dark:text-white"
                      dangerouslySetInnerHTML={{ __html: sanitize(renderMarkdown(msg.content)) }}
                    />
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        type="button"
                        aria-label="Copy response"
                        className="p-1.5 rounded hover:bg-teal-50 dark:hover:bg-dark-700 text-ink-600 dark:text-slate-400 transition-colors"
                        onClick={() => {
                          copyText(msg.content)
                        }}
                      >
                        <Copy size={14} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label="Helpful"
                        className={`p-1.5 rounded transition-colors ${
                          hasFeedback(msg.id) === 'up'
                            ? 'text-green-600 bg-green-50'
                            : 'text-ink-600 hover:bg-teal-50 dark:text-slate-400 dark:hover:bg-dark-700'
                        }`}
                        onClick={() => toggleFeedback(msg.id, 'up')}
                      >
                        <ThumbsUp size={14} strokeWidth={1.5} />
                      </button>
                      <button
                        type="button"
                        aria-label="Not helpful"
                        className={`p-1.5 rounded transition-colors ${
                          hasFeedback(msg.id) === 'down'
                            ? 'text-red-600 bg-red-50'
                            : 'text-ink-600 hover:bg-teal-50 dark:text-slate-400 dark:hover:bg-dark-700'
                        }`}
                        onClick={() => toggleFeedback(msg.id, 'down')}
                      >
                        <ThumbsDown size={14} strokeWidth={1.5} />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
            {loading && (
              <div className="ml-auto max-w-[80%] flex flex-col items-end gap-1">
                <div className="flex gap-1">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-2 w-2 rounded-full bg-teal-300 dark:bg-teal-600 animate-pulse" />
                  ))}
                </div>
                <span className="text-xs text-ink-600 dark:text-slate-400 italic">{config.botName} is typing…</span>
              </div>
            )}
            {error && (
              <div className="ml-auto max-w-[80%] p-3 rounded-xl border border-red-200 bg-red-50 text-red-700 dark:border-red-900/30 dark:bg-red-900/20 dark:text-red-300 text-sm">
                {error}
                <button
                  type="button"
                  className="mt-2 underline underline-offset-4 hover:text-red-800 dark:hover:text-red-400 text-xs font-medium"
                  onClick={retryLast}
                >
                  <RefreshCw size={12} strokeWidth={1.5} /> Retry
                </button>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick-reply chips (shown when no messages yet, or always below welcome) */}
          {messages.length === 1 && !loading && (
            <div className="p-3 border-t border-teal-100 dark:border-dark-border">
              <div className="flex flex-wrap gap-2">
                {config.quickReplies.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="px-3 py-1.5 rounded-full border border-teal-200 bg-white text-xs font-medium text-ink-700 hover:bg-teal-50 dark:border-dark-border dark:bg-dark-700 dark:text-slate-300 dark:hover:bg-dark-600 transition-colors"
                    onClick={() => sendMessage(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="p-4 border-t border-teal-100 dark:border-dark-border bg-white dark:bg-dark-800">
            <form onSubmit={handleSubmit} className="flex gap-2">
              <textarea
                ref={textareaRef}
                rows={1}
                maxLength={1000}
                placeholder="Ask about a formula…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onInput={grow}
                className="flex-1 resize-none rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm text-ink-900 focus:border-[${primary}] focus:ring-1 focus:ring-[${primary}] dark:border-dark-border dark:bg-dark-700 dark:text-white dark:focus:ring-[${primary}]"
                disabled={loading}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className={`p-2.5 rounded-full flex-shrink-0 transition-all ${
                  loading || !input.trim()
                    ? 'bg-teal-200 text-teal-400 cursor-not-allowed'
                    : `bg-[#0D9488] text-white shadow-[0_4px_14px_rgba(13,148,136,0.3)] hover:bg-[#0F766E]`
                }`}
                aria-label="Send message"
              >
                <ArrowRight size={16} strokeWidth={2} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
