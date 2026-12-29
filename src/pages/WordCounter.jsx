import { useMemo, useState } from 'react'
import {
  ArrowLeft, Copy, Download, RotateCcw, ShieldCheck, Type,
  FileText, Clock3, Hash, AlignLeft, Check,
} from 'lucide-react'
import './WordCounter.css'

export default function WordCounter() {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)

  const stats = useMemo(() => {
    const trimmed = text.trim()
    const words = trimmed ? trimmed.match(/\S+/g) || [] : []
    const sentences = trimmed ? (trimmed.match(/[.!?]+(?=\s|$)/g) || []).length : 0
    const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter(part => part.trim()).length : 0
    const charactersNoSpaces = text.replace(/\s/g, '').length
    const readingMinutes = words.length / 200

    return {
      words: words.length,
      characters: text.length,
      charactersNoSpaces,
      sentences,
      paragraphs,
      reading: words.length
        ? (readingMinutes < 1 ? 'Less than 1 min' : `${Math.ceil(readingMinutes)} min`)
        : '0 min',
    }
  }, [text])

  const copyText = async () => {
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      alert('Clipboard access was blocked. Please select and copy the text manually.')
    }
  }

  const downloadText = () => {
    if (!text) return
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'easytools-text.txt'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  const clearText = () => {
    setText('')
    setCopied(false)
  }

  return (
    <main className="wc-page">
      <div className="wc-wrap">
        <button className="wc-back" onClick={() => window.history.length > 1 ? window.history.back() : window.location.reload()}>
          <ArrowLeft size={17} /> Back to all tools
        </button>

        <header className="wc-heading">
          <div className="wc-heading-icon"><Type size={25} /></div>
          <span className="wc-eyebrow">CAREER TOOLS</span>
          <h1>Words that work.</h1>
          <p>A clear view of your writing, from the first word to the final sentence.</p>
          <div className="wc-private"><ShieldCheck size={15} /> Works locally · Your text is never uploaded</div>
        </header>

        <section className="wc-workspace">
          <div className="wc-editor-column">
            <div className="wc-panel-heading">
              <div>
                <span className="wc-section-label">YOUR WRITING</span>
                <h2>Word Counter</h2>
                <p>Paste or type your text below. Your stats update instantly.</p>
              </div>
              <button className="wc-clear" onClick={clearText} disabled={!text}>
                <RotateCcw size={15} /> Clear text
              </button>
            </div>

            <div className="wc-textarea-wrap">
              <textarea
                className="wc-textarea"
                value={text}
                onChange={event => setText(event.target.value)}
                placeholder="Start typing or paste your text here..."
                spellCheck="true"
                aria-label="Text to count"
              />
              <div className="wc-textarea-footer">
                <span><FileText size={14} /> Live analysis</span>
                <span>{stats.characters.toLocaleString()} characters</span>
              </div>
            </div>

            <div className="wc-editor-actions">
              <button className="wc-button wc-button-dark" onClick={copyText} disabled={!text}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy text'}
              </button>
              <button className="wc-button wc-button-light" onClick={downloadText} disabled={!text}>
                <Download size={16} /> Download .txt
              </button>
            </div>
          </div>

          <aside className="wc-stats-column">
            <div className="wc-stats-heading">
              <span className="wc-section-label">AT A GLANCE</span>
              <h2>Your text, measured.</h2>
              <p>Useful writing metrics, calculated as you type.</p>
            </div>

            <div className="wc-primary-stat">
              <div className="wc-stat-icon"><Hash size={19} /></div>
              <span>Words</span>
              <strong>{stats.words.toLocaleString()}</strong>
              <small>Based on spaces between words</small>
            </div>

            <div className="wc-stat-grid">
              <article className="wc-stat-card">
                <span>Characters</span>
                <strong>{stats.characters.toLocaleString()}</strong>
              </article>
              <article className="wc-stat-card">
                <span>No spaces</span>
                <strong>{stats.charactersNoSpaces.toLocaleString()}</strong>
              </article>
              <article className="wc-stat-card">
                <span>Sentences</span>
                <strong>{stats.sentences.toLocaleString()}</strong>
              </article>
              <article className="wc-stat-card">
                <span>Paragraphs</span>
                <strong>{stats.paragraphs.toLocaleString()}</strong>
              </article>
            </div>

            <div className="wc-reading-card">
              <div className="wc-reading-icon"><Clock3 size={18} /></div>
              <div><span>Estimated reading time</span><strong>{stats.reading}</strong></div>
            </div>
          </aside>
        </section>

        <footer className="wc-footer-note">
          <ShieldCheck size={15} /> Private and offline-friendly. Text stays in this browser and is not sent to a server.
        </footer>
      </div>
    </main>
  )
}
