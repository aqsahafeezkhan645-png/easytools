import { useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Scissors,
  Upload,
  X,
} from 'lucide-react'
import './PDFSplitter.css'

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function parsePageRanges(value, pageCount) {
  const tokens = value.split(',').map((part) => part.trim()).filter(Boolean)
  if (!tokens.length) throw new Error('Enter the page numbers you want to extract.')

  const pages = new Set()
  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const page = Number(token)
      if (page < 1 || page > pageCount) throw new Error(`Page ${page} is outside this PDF. It has ${pageCount} pages.`)
      pages.add(page - 1)
      continue
    }

    const match = token.match(/^(\d+)\s*-\s*(\d+)$/)
    if (!match) throw new Error(`"${token}" is not a valid page or range. Example: 1-3, 5, 7-9.`)
    const start = Number(match[1])
    const end = Number(match[2])
    if (start < 1 || end < start || end > pageCount) {
      throw new Error(`Range "${token}" is invalid. Use pages between 1 and ${pageCount}.`)
    }
    for (let page = start; page <= end; page += 1) pages.add(page - 1)
  }
  return [...pages].sort((a, b) => a - b)
}

export default function PDFSplitter() {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('1-3')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const [outputUrl, setOutputUrl] = useState('')

  const clearOutput = () => {
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setOutputUrl('')
    setSuccess('')
  }

  const chooseFile = async (selected) => {
    const nextFile = selected?.[0]
    if (!nextFile) return
    setError('')
    clearOutput()

    if (nextFile.type !== 'application/pdf' && !nextFile.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.')
      return
    }

    try {
      const pdf = await PDFDocument.load(await nextFile.arrayBuffer())
      setFile(nextFile)
      setPageCount(pdf.getPageCount())
      setRange(`1-${pdf.getPageCount()}`)
    } catch {
      setFile(null)
      setPageCount(0)
      setError('This PDF could not be opened. It may be damaged or password-protected.')
    }
  }

  const extractPages = async () => {
    if (!file) {
      setError('Choose a PDF file first.')
      return
    }

    setBusy(true)
    setError('')
    clearOutput()

    try {
      const selectedPages = parsePageRanges(range, pageCount)
      const source = await PDFDocument.load(await file.arrayBuffer())
      const output = await PDFDocument.create()
      const copied = await output.copyPages(source, selectedPages)
      copied.forEach((page) => output.addPage(page))
      const bytes = await output.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      setOutputUrl(URL.createObjectURL(blob))
      setSuccess(`Extracted ${selectedPages.length} page${selectedPages.length === 1 ? '' : 's'} successfully.`)
    } catch (err) {
      setError(err.message || 'Could not extract pages from this PDF.')
    } finally {
      setBusy(false)
    }
  }

  const downloadFile = () => {
    if (!outputUrl) return
    const link = document.createElement('a')
    link.href = outputUrl
    link.download = `${file?.name.replace(/\.pdf$/i, '') || 'document'}-extracted.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <main className="pdf-splitter-page">
      <div className="pdf-splitter-wrap">
        <button className="split-back" onClick={() => window.location.reload()}>
          <ArrowLeft size={17} /> Back to all tools
        </button>

        <header className="split-heading">
          <div className="split-heading-icon"><Scissors size={25} /></div>
          <span>PDF TOOLS</span>
          <h1>PDF Splitter</h1>
          <p>Extract only the pages you need from a PDF document.</p>
          <div className="split-privacy"><CheckCircle2 size={16} /> Processed locally in your browser</div>
        </header>

        <section className="split-panel">
          <h2>Choose your PDF</h2>
          <p className="split-subtitle">Upload one PDF, then enter the pages to extract.</p>

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="split-hidden-input"
            onChange={(event) => {
              chooseFile(event.target.files)
              event.target.value = ''
            }}
          />

          {!file ? (
            <button className="split-upload" onClick={() => inputRef.current?.click()}>
              <span><Upload size={23} /></span>
              <strong>Choose a PDF file</strong>
              <small>Click to browse your device · PDF only</small>
            </button>
          ) : (
            <div className="split-file-card">
              <div className="split-file-icon"><FileText size={23} /></div>
              <div className="split-file-details">
                <strong title={file.name}>{file.name}</strong>
                <span>{pageCount} pages · {formatBytes(file.size)}</span>
              </div>
              <button className="split-change" onClick={() => inputRef.current?.click()}>Change</button>
              <button className="split-remove" aria-label="Remove PDF" onClick={() => { setFile(null); setPageCount(0); setRange(''); clearOutput(); setError('') }}><X size={18} /></button>
            </div>
          )}

          <div className="split-range-field">
            <label htmlFor="pdf-page-range">Pages to extract</label>
            <input
              id="pdf-page-range"
              value={range}
              onChange={(event) => { setRange(event.target.value); clearOutput(); setError('') }}
              placeholder="Example: 1-3, 5, 7-9"
              disabled={!file || busy}
            />
            <small>Use commas for separate pages and hyphens for ranges. Example: 1-3, 5, 8-10.</small>
          </div>

          {file && <div className="split-hint">This PDF contains <strong>{pageCount}</strong> pages. Page numbering starts at 1.</div>}
          {error && <div className="split-alert split-error"><X size={17} />{error}</div>}
          {success && <div className="split-alert split-success"><CheckCircle2 size={17} />{success}</div>}

          <div className="split-footer">
            <span>{file ? `${pageCount} pages available` : 'No PDF selected'}</span>
            <button onClick={extractPages} disabled={!file || busy}>
              {busy ? 'Extracting...' : <><Scissors size={17} /> Extract pages</>}
            </button>
          </div>

          {outputUrl && (
            <div className="split-download">
              <div><CheckCircle2 size={21} /><span><strong>Your extracted PDF is ready</strong><small>Download the new PDF file.</small></span></div>
              <button onClick={downloadFile}><Download size={17} /> Download PDF</button>
            </div>
          )}
        </section>

        <p className="split-note">Encrypted or damaged PDFs may not be supported. Large files can take longer to process.</p>
      </div>
    </main>
  )
}
