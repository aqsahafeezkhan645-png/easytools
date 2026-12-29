
import { useEffect, useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Scissors,
  Upload,
  X,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react'
import './PDFSplitter.css'

const MAX_FILE_SIZE = 100 * 1024 * 1024

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function parsePageRanges(value, pageCount) {
  const tokens = value
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)

  if (!tokens.length) {
    throw new Error('Enter the page numbers you want to extract.')
  }

  const pages = new Set()

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const page = Number(token)

      if (page < 1 || page > pageCount) {
        throw new Error(
          `Page ${page} is outside this PDF. It has ${pageCount} pages.`
        )
      }

      pages.add(page - 1)
      continue
    }

    const match = token.match(/^(\d+)\s*-\s*(\d+)$/)

    if (!match) {
      throw new Error(
        `"${token}" is not a valid page or range. Example: 1-3, 5, 7-9.`
      )
    }

    const start = Number(match[1])
    const end = Number(match[2])

    if (start < 1 || end < start || end > pageCount) {
      throw new Error(
        `Range "${token}" is invalid. Use pages between 1 and ${pageCount}.`
      )
    }

    for (let page = start; page <= end; page += 1) {
      pages.add(page - 1)
    }
  }

  return [...pages].sort((a, b) => a - b)
}

export default function PDFSplitter() {
  const inputRef = useRef(null)
  const outputUrlRef = useRef('')

  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('1-3')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingFile, setLoadingFile] = useState(false)
  const [outputUrl, setOutputUrl] = useState('')
  const [outputSize, setOutputSize] = useState(0)
  const [extractedCount, setExtractedCount] = useState(0)

  useEffect(() => {
    return () => {
      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current)
      }
    }
  }, [])

  const clearOutput = () => {
    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current)
      outputUrlRef.current = ''
    }

    setOutputUrl('')
    setOutputSize(0)
    setExtractedCount(0)
    setSuccess('')
  }

  const chooseFile = async (selected) => {
    const nextFile = selected?.[0]
    if (!nextFile) return

    setError('')
    clearOutput()

    if (
      nextFile.type !== 'application/pdf' &&
      !nextFile.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please select a valid PDF file.')
      return
    }

    if (nextFile.size > MAX_FILE_SIZE) {
      setError('This file is too large. Maximum supported size is 100 MB.')
      return
    }

    if (nextFile.size === 0) {
      setError('This PDF file is empty.')
      return
    }

    setLoadingFile(true)

    try {
      const buffer = await nextFile.arrayBuffer()
      const pdf = await PDFDocument.load(buffer)
      const totalPages = pdf.getPageCount()

      if (totalPages === 0) {
        throw new Error('This PDF does not contain any pages.')
      }

      setFile(nextFile)
      setPageCount(totalPages)
      setRange(`1-${totalPages}`)
    } catch {
      setFile(null)
      setPageCount(0)
      setRange('')
      setError(
        'This PDF could not be opened. It may be damaged or password-protected.'
      )
    } finally {
      setLoadingFile(false)
    }
  }

  const extractPages = async () => {
    if (!file) {
      setError('Choose a PDF file first.')
      return
    }

    if (busy) return

    setBusy(true)
    setError('')
    clearOutput()

    try {
      const selectedPages = parsePageRanges(range, pageCount)

      const sourceBuffer = await file.arrayBuffer()
      const source = await PDFDocument.load(sourceBuffer)
      const output = await PDFDocument.create()

      const copiedPages = await output.copyPages(source, selectedPages)

      copiedPages.forEach((page) => {
        output.addPage(page)
      })

      const bytes = await output.save({
        useObjectStreams: true,
      })

      const blob = new Blob([bytes], {
        type: 'application/pdf',
      })

      const url = URL.createObjectURL(blob)
      outputUrlRef.current = url

      setOutputUrl(url)
      setOutputSize(blob.size)
      setExtractedCount(selectedPages.length)

      setSuccess(
        `Successfully extracted ${selectedPages.length} page${
          selectedPages.length === 1 ? '' : 's'
        }.`
      )
    } catch (err) {
      setError(err.message || 'Could not extract pages from this PDF.')
    } finally {
      setBusy(false)
    }
  }

  const downloadFile = () => {
    if (!outputUrl || !file) return

    const link = document.createElement('a')
    link.href = outputUrl
    link.download = `${file.name.replace(/\.pdf$/i, '')}-extracted.pdf`

    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const removeFile = () => {
    setFile(null)
    setPageCount(0)
    setRange('')
    setError('')
    setSuccess('')
    clearOutput()

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  return (
    <main className="pdf-splitter-page">
      <div className="pdf-splitter-wrap">

        <button
          className="split-back"
          onClick={() => window.location.reload()}
          type="button"
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="split-heading">
          <div className="split-heading-icon">
            <Scissors size={25} />
          </div>

          <span>PDF TOOLS</span>
          <h1>PDF Splitter</h1>

          <p>
            Extract the exact pages you need from any PDF document.
          </p>

          <div className="split-privacy">
            <CheckCircle2 size={16} />
            Your files stay on your device
          </div>
        </header>

        <section className="split-panel">

          <div className="split-panel-heading">
            <h2>Choose your PDF</h2>
            <p className="split-subtitle">
              Upload one PDF and select the pages you want to extract.
            </p>
          </div>

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="split-hidden-input"
            disabled={busy || loadingFile}
            onChange={(event) => {
              chooseFile(event.target.files)
              event.target.value = ''
            }}
          />

          {!file ? (
            <button
              className="split-upload"
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loadingFile}
            >
              <span className="split-upload-icon">
                {loadingFile ? (
                  <LoaderCircle size={24} className="split-spin" />
                ) : (
                  <Upload size={23} />
                )}
              </span>

              <strong>
                {loadingFile ? 'Reading your PDF...' : 'Choose a PDF file'}
              </strong>

              <small>
                Click to browse your device · PDF only · Maximum 100 MB
              </small>
            </button>
          ) : (
            <div className="split-file-card">
              <div className="split-file-icon">
                <FileText size={23} />
              </div>

              <div className="split-file-details">
                <strong title={file.name}>{file.name}</strong>
                <span>
                  {pageCount} pages · {formatBytes(file.size)}
                </span>
              </div>

              <button
                className="split-change"
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
              >
                Change
              </button>

              <button
                className="split-remove"
                type="button"
                aria-label="Remove PDF"
                onClick={removeFile}
                disabled={busy}
              >
                <X size={18} />
              </button>
            </div>
          )}

          <div className="split-range-field">
            <label htmlFor="pdf-page-range">
              Pages to extract
            </label>

            <input
              id="pdf-page-range"
              value={range}
              onChange={(event) => {
                setRange(event.target.value)
                clearOutput()
                setError('')
              }}
              placeholder="Example: 1-3, 5, 7-9"
              disabled={!file || busy}
            />

            <small>
              Enter individual pages or ranges, separated by commas.
              Example: 1-3, 5, 8-10.
            </small>
          </div>

          {file && (
            <div className="split-hint">
              This PDF contains <strong>{pageCount}</strong> pages.
              Page numbering starts at 1.
            </div>
          )}

          {error && (
            <div className="split-alert split-error">
              <X size={17} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="split-alert split-success">
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
          )}

          <div className="split-footer">
            <span>
              {file
                ? `${pageCount} pages available`
                : 'No PDF selected'}
            </span>

            <button
              type="button"
              onClick={extractPages}
              disabled={!file || busy || loadingFile}
            >
              {busy ? (
                <>
                  <LoaderCircle size={17} className="split-spin" />
                  Extracting...
                </>
              ) : (
                <>
                  <Scissors size={17} />
                  Extract pages
                </>
              )}
            </button>
          </div>

          {outputUrl && (
            <div className="split-download">
              <div className="split-download-info">
                <CheckCircle2 size={21} />

                <span>
                  <strong>Your extracted PDF is ready</strong>
                  <small>
                    {extractedCount} pages · {formatBytes(outputSize)}
                  </small>
                </span>
              </div>

              <button
                type="button"
                onClick={downloadFile}
              >
                <Download size={17} />
                Download PDF
              </button>
            </div>
          )}

          {outputUrl && (
            <button
              type="button"
              className="split-another"
              onClick={() => {
                clearOutput()
                setRange(`1-${pageCount}`)
                setError('')
              }}
            >
              <RefreshCw size={15} />
              Extract another selection
            </button>
          )}
        </section>

        <p className="split-note">
          Encrypted or damaged PDFs may not be supported.
          Large files can take longer to process.
        </p>

      </div>
    </main>
  )
}
