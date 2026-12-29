
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  Copy,
  Download,
  RotateCcw,
  ShieldCheck,
  Type,
  FileText,
  Clock3,
  Hash,
  Check,
  AlignLeft,
  BookOpen,
  ALargeSmall,
} from 'lucide-react'

import './WordCounter.css'

export default function WordCounter() {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')

  const copyTimerRef = useRef(null)

  /* =====================================
     LIVE TEXT STATISTICS
  ===================================== */

  const stats = useMemo(() => {
    const trimmed = text.trim()

    const words = trimmed
      ? trimmed.match(/\S+/g) || []
      : []

    const sentences = trimmed
      ? (trimmed.match(/[.!?]+(?=\s|$)/g) || []).length
      : 0

    const paragraphs = trimmed
      ? trimmed
          .split(/\n\s*\n/)
          .filter(part => part.trim()).length
      : 0

    const charactersNoSpaces = text.replace(/\s/g, '').length

    const readingMinutes = words.length / 200

    return {
      words: words.length,
      characters: text.length,
      charactersNoSpaces,
      sentences,
      paragraphs,

      reading: words.length
        ? readingMinutes < 1
          ? 'Less than 1 min'
          : `${Math.ceil(readingMinutes)} min`
        : '0 min',
    }
  }, [text])

  /* =====================================
     CLEANUP NOTIFICATION TIMER
  ===================================== */

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  /* =====================================
     COPY TEXT
  ===================================== */

  const copyText = async () => {
    if (!text.trim()) return

    setCopyError('')

    try {
      await navigator.clipboard.writeText(text)

      setCopied(true)

      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current)
      }

      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false)
        copyTimerRef.current = null
      }, 1800)
    } catch {
      setCopyError(
        'Clipboard access was blocked. Please select and copy your text manually.'
      )
    }
  }

  /* =====================================
     DOWNLOAD TEXT FILE
  ===================================== */

  const downloadText = () => {
    if (!text) return

    const blob = new Blob(
      [text],
      { type: 'text/plain;charset=utf-8' }
    )

    const url = URL.createObjectURL(blob)

    const anchor = document.createElement('a')

    anchor.href = url
    anchor.download = 'easytools-text.txt'

    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()

    // Allow the browser to start the download before revoking.
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }

  /* =====================================
     CLEAR TEXT
  ===================================== */

  const clearText = () => {
    setText('')
    setCopied(false)
    setCopyError('')

    if (copyTimerRef.current) {
      window.clearTimeout(copyTimerRef.current)
      copyTimerRef.current = null
    }
  }

  /* =====================================
     NAVIGATION
  ===================================== */

  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back()
    } else {
      window.location.href = '/'
    }
  }

  /* =====================================
     UI
  ===================================== */

  return (
    <main className="wc-page">
      <div className="wc-wrap">

        {/* BACK BUTTON */}

        <button
          type="button"
          className="wc-back"
          onClick={goBack}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        {/* HEADER */}

        <header className="wc-heading">

          <div className="wc-heading-icon">
            <Type size={25} />
          </div>

          <span className="wc-eyebrow">
            CAREER TOOLS
          </span>

          <h1>Words that work.</h1>

          <p>
            A clear view of your writing, from the first word
            to the final sentence.
          </p>

          <div className="wc-private">
            <ShieldCheck size={15} />
            Works locally · Your text is never uploaded
          </div>

        </header>

        {/* MAIN WORKSPACE */}

        <section className="wc-workspace">

          {/* TEXT EDITOR */}

          <div className="wc-editor-column">

            <div className="wc-panel-heading">

              <div>
                <span className="wc-section-label">
                  YOUR WRITING
                </span>

                <h2>Word Counter</h2>

                <p>
                  Paste or type your text below.
                  Your statistics update instantly.
                </p>
              </div>

              <button
                type="button"
                className="wc-clear"
                onClick={clearText}
                disabled={!text}
              >
                <RotateCcw size={15} />
                Clear text
              </button>

            </div>

            {/* TEXTAREA */}

            <div className="wc-textarea-wrap">

              <textarea
                className="wc-textarea"
                value={text}
                onChange={event => {
                  setText(event.target.value)
                  setCopied(false)
                  setCopyError('')
                }}
                placeholder="Start typing or paste your text here..."
                spellCheck
                aria-label="Text to count"
              />

              <div className="wc-textarea-footer">

                <span>
                  <FileText size={14} />
                  Live analysis
                </span>

                <span>
                  {stats.characters.toLocaleString()} characters
                </span>

              </div>

            </div>

            {/* ACTION BUTTONS */}

            <div className="wc-editor-actions">

              <button
                type="button"
                className="wc-button wc-button-dark"
                onClick={copyText}
                disabled={!text.trim()}
              >
                {copied ? (
                  <Check size={16} />
                ) : (
                  <Copy size={16} />
                )}

                {copied ? 'Copied!' : 'Copy text'}
              </button>

              <button
                type="button"
                className="wc-button wc-button-light"
                onClick={downloadText}
                disabled={!text}
              >
                <Download size={16} />
                Download .txt
              </button>

            </div>

            {copyError && (
              <div className="wc-error" role="alert">
                {copyError}
              </div>
            )}

            {copied && (
              <div className="wc-copy-success" role="status">
                <Check size={15} />
                Text copied successfully.
              </div>
            )}

          </div>

          {/* STATISTICS */}

          <aside className="wc-stats-column">

            <div className="wc-stats-heading">

              <span className="wc-section-label">
                AT A GLANCE
              </span>

              <h2>Your text, measured.</h2>

              <p>
                Useful writing metrics, calculated as you type.
              </p>

            </div>

            {/* MAIN WORD COUNT */}

            <div className="wc-primary-stat">

              <div className="wc-stat-icon">
                <Hash size={19} />
              </div>

              <span>Words</span>

              <strong>
                {stats.words.toLocaleString()}
              </strong>

              <small>
                Based on groups of non-whitespace characters
              </small>

            </div>

            {/* OTHER STATISTICS */}

            <div className="wc-stat-grid">

              <article className="wc-stat-card">
                <span>
                  <Type size={14} />
                  Characters
                </span>

                <strong>
                  {stats.characters.toLocaleString()}
                </strong>
              </article>

              <article className="wc-stat-card">
                <span>
                  <AlignLeft size={14} />
                  No spaces
                </span>

                <strong>
                  {stats.charactersNoSpaces.toLocaleString()}
                </strong>
              </article>

              <article className="wc-stat-card">
                <span>
                  <FileText size={14} />
                  Sentences
                </span>

                <strong>
                  {stats.sentences.toLocaleString()}
                </strong>
              </article>

              <article className="wc-stat-card">
                <span>
                  <BookOpen size={14} />
                  Paragraphs
                </span>

                <strong>
                  {stats.paragraphs.toLocaleString()}
                </strong>
              </article>

            </div>

            {/* READING TIME */}

            <div className="wc-reading-card">

              <div className="wc-reading-icon">
                <Clock3 size={18} />
              </div>

              <div>
                <span>Estimated reading time</span>

                <strong>{stats.reading}</strong>
              </div>

            </div>

          </aside>

        </section>

        {/* FOOTER */}

        <footer className="wc-footer-note">
          <ShieldCheck size={15} />

          Private and offline-friendly.
          Text stays in this browser and is not sent to a server.
        </footer>

      </div>
    </main>
  )
}
