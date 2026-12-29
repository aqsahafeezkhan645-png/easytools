
import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileImage,
  FileText,
  Image as ImageIcon,
  LoaderCircle,
  Upload,
  X,
} from 'lucide-react'
import './PDFToJPG.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl

const MAX_FILE_SIZE = 100 * 1024 * 1024

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function parsePages(value, total) {
  const parts = value.split(',').map((part) => part.trim()).filter(Boolean)

  if (!parts.length) {
    throw new Error('Enter page numbers to convert, such as 1-3, 5.')
  }

  const pages = new Set()

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part)

      if (page < 1 || page > total) {
        throw new Error(`Page ${page} is outside this PDF. It has ${total} pages.`)
      }

      pages.add(page)
      continue
    }

    const match = part.match(/^(\d+)\s*-\s*(\d+)$/)

    if (!match) {
      throw new Error(`Invalid page range: ${part}. Example: 1-3, 5, 7-9.`)
    }

    const start = Number(match[1])
    const end = Number(match[2])

    if (start < 1 || end < start || end > total) {
      throw new Error(`Range ${part} is invalid. Use pages 1-${total}.`)
    }

    for (let page = start; page <= end; page += 1) {
      pages.add(page)
    }
  }

  return [...pages].sort((a, b) => a - b)
}

export default function PDFToJPG() {
  const inputRef = useRef(null)
  const pdfRef = useRef(null)
  const outputsRef = useRef([])
  const jobRef = useRef(0)

  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [range, setRange] = useState('')
  const [quality, setQuality] = useState(0.88)
  const [scale, setScale] = useState('1.5')
  const [outputs, setOutputs] = useState([])
  const [busy, setBusy] = useState(false)
  const [loadingFile, setLoadingFile] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    return () => {
      jobRef.current += 1
      outputsRef.current.forEach((item) => URL.revokeObjectURL(item.url))
      pdfRef.current?.destroy?.()
    }
  }, [])

  const clearOutputs = () => {
    outputsRef.current.forEach((item) => URL.revokeObjectURL(item.url))
    outputsRef.current = []
    setOutputs([])
    setSuccess('')
    setProgress(0)
  }

  const chooseFile = async (selected) => {
    const next = selected?.[0]
    if (!next) return

    setError('')
    clearOutputs()

    if (
      next.type !== 'application/pdf' &&
      !next.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please choose a PDF file.')
      return
    }

    if (next.size > MAX_FILE_SIZE) {
      setError('This PDF is too large. Maximum supported size is 100 MB.')
      return
    }

    if (next.size === 0) {
      setError('This PDF file is empty.')
      return
    }

    const job = ++jobRef.current
    setLoadingFile(true)

    try {
      pdfRef.current?.destroy?.()
      pdfRef.current = null

      const loadingTask = pdfjsLib.getDocument({
        data: await next.arrayBuffer(),
      })

      const pdf = await loadingTask.promise

      if (job !== jobRef.current) {
        pdf.destroy()
        return
      }

      pdfRef.current = pdf
      setFile(next)
      setPageCount(pdf.numPages)
      setRange(`1-${pdf.numPages}`)
    } catch (err) {
      if (job === jobRef.current) {
        setFile(null)
        setPageCount(0)
        setRange('')
        setError(
          err?.message ||
          'Could not open this PDF. It may be damaged or password-protected.'
        )
      }
    } finally {
      if (job === jobRef.current) {
        setLoadingFile(false)
      }
    }
  }

  const convert = async () => {
    if (!file || !pdfRef.current || busy) return

    const job = ++jobRef.current
    const pdf = pdfRef.current

    setBusy(true)
    setError('')
    setSuccess('')
    clearOutputs()
    setProgress(0)

    const generated = []

    try {
      const pages = parsePages(range, pageCount)

      for (let index = 0; index < pages.length; index += 1) {
        if (job !== jobRef.current) {
          throw new Error('Conversion was cancelled.')
        }

        const pageNumber = pages[index]
        const page = await pdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale: Number(scale) })

        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d', { alpha: false })

        if (!context) {
          throw new Error('Your browser could not create an image canvas.')
        }

        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)

        context.fillStyle = '#FFFFFF'
        context.fillRect(0, 0, canvas.width, canvas.height)

        await page.render({
          canvasContext: context,
          viewport,
        }).promise

        const blob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            (result) => {
              if (result) resolve(result)
              else reject(new Error(`Could not create JPG for page ${pageNumber}.`))
            },
            'image/jpeg',
            quality
          )
        })

        if (job !== jobRef.current) {
          canvas.width = 0
          canvas.height = 0
          throw new Error('Conversion was cancelled.')
        }

        const baseName = file.name.replace(/\.pdf$/i, '') || 'document'

        generated.push({
          page: pageNumber,
          url: URL.createObjectURL(blob),
          size: blob.size,
          name: `${baseName}-page-${pageNumber}.jpg`,
        })

        canvas.width = 0
        canvas.height = 0

        page.cleanup?.()
        setProgress(Math.round(((index + 1) / pages.length) * 100))
      }

      outputsRef.current = generated
      setOutputs(generated)

      setSuccess(
        `Successfully converted ${generated.length} page${
          generated.length === 1 ? '' : 's'
        }.`
      )
    } catch (err) {
      generated.forEach((item) => URL.revokeObjectURL(item.url))

      if (job === jobRef.current) {
        setError(err?.message || 'Could not convert this PDF.')
      }
    } finally {
      if (job === jobRef.current) {
        setBusy(false)
      }
    }
  }

  const downloadOne = (item) => {
    if (!item?.url) return

    const link = document.createElement('a')
    link.href = item.url
    link.download = item.name
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const downloadAll = () => {
    outputs.forEach((item, index) => {
      setTimeout(() => downloadOne(item), index * 250)
    })
  }

  const removeFile = () => {
    jobRef.current += 1
    pdfRef.current?.destroy?.()
    pdfRef.current = null

    setFile(null)
    setPageCount(0)
    setRange('')
    setError('')
    setLoadingFile(false)
    setBusy(false)
    clearOutputs()

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  return (
    <main className="pdf-jpg-page">
      <div className="pdf-jpg-wrap">

        <button
          className="jpg-back"
          type="button"
          onClick={() => window.location.reload()}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="jpg-heading">
          <div className="jpg-heading-icon">
            <FileImage size={25} />
          </div>

          <span>PDF TOOLS</span>
          <h1>PDF to JPG</h1>
          <p>Turn PDF pages into clear JPG images in a few simple steps.</p>

          <div className="jpg-privacy">
            <CheckCircle2 size={16} />
            Files are processed locally in your browser
          </div>
        </header>

        <section className="jpg-panel">
          <div className="jpg-panel-heading">
            <div>
              <h2>Choose your PDF</h2>
              <p>Upload a PDF and select which pages you want to convert.</p>
            </div>
          </div>

          <input
            ref={inputRef}
            className="jpg-hidden-input"
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy || loadingFile}
            onChange={(event) => {
              chooseFile(event.target.files)
              event.target.value = ''
            }}
          />

          {!file ? (
            <button
              className="jpg-upload"
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loadingFile}
            >
              <span className="jpg-upload-icon">
                {loadingFile ? (
                  <LoaderCircle className="jpg-spin" size={24} />
                ) : (
                  <Upload size={24} />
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
            <div className="jpg-file-card">
              <div className="jpg-file-icon">
                <FileText size={23} />
              </div>

              <div className="jpg-file-info">
                <strong title={file.name}>{file.name}</strong>
                <span>
                  {pageCount} pages · {formatBytes(file.size)}
                </span>
              </div>

              <button
                className="jpg-change"
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
              >
                Change
              </button>

              <button
                className="jpg-remove"
                type="button"
                onClick={removeFile}
                aria-label="Remove PDF"
                disabled={busy}
              >
                <X size={18} />
              </button>
            </div>
          )}

          <div className="jpg-settings">
            <div className="jpg-field">
              <label htmlFor="jpg-pages">Pages to convert</label>

              <input
                id="jpg-pages"
                value={range}
                onChange={(event) => {
                  setRange(event.target.value)
                  clearOutputs()
                  setError('')
                }}
                placeholder="Example: 1-3, 5, 7-9"
                disabled={!file || busy}
              />

              <small>
                Use commas and hyphens. Example: 1-3, 5, 7-9.
                Leave the default range to convert all pages.
              </small>
            </div>

            <div className="jpg-setting-grid">
              <div className="jpg-field">
                <label htmlFor="jpg-quality">
                  JPG quality <strong>{Math.round(quality * 100)}%</strong>
                </label>

                <input
                  id="jpg-quality"
                  type="range"
                  min="0.5"
                  max="1"
                  step="0.05"
                  value={quality}
                  onChange={(event) => {
                    setQuality(Number(event.target.value))
                    clearOutputs()
                  }}
                  disabled={busy}
                />

                <small>Higher quality creates larger files.</small>
              </div>

              <div className="jpg-field">
                <label htmlFor="jpg-resolution">Resolution</label>

                <select
                  id="jpg-resolution"
                  value={scale}
                  onChange={(event) => {
                    setScale(event.target.value)
                    clearOutputs()
                  }}
                  disabled={busy}
                >
                  <option value="1">Standard</option>
                  <option value="1.5">High</option>
                  <option value="2">Very high</option>
                </select>

                <small>Higher resolution takes more memory.</small>
              </div>
            </div>
          </div>

          {error && (
            <div className="jpg-alert jpg-error">
              <X size={17} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="jpg-alert jpg-success">
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
          )}

          {busy && (
            <div className="jpg-progress">
              <div className="jpg-progress-label">
                <span>Converting pages...</span>
                <strong>{progress}%</strong>
              </div>

              <div className="jpg-progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          <div className="jpg-actions">
            <span>
              {file ? `${pageCount} PDF pages available` : 'No PDF selected'}
            </span>

            <button
              type="button"
              onClick={convert}
              disabled={!file || busy || loadingFile}
            >
              {busy ? (
                <>
                  <LoaderCircle className="jpg-spin" size={17} />
                  Converting...
                </>
              ) : (
                <>
                  <ImageIcon size={17} />
                  Convert to JPG
                </>
              )}
            </button>
          </div>
        </section>

        {outputs.length > 0 && (
          <section className="jpg-results">
            <div className="jpg-results-heading">
              <div>
                <h2>Your JPG images</h2>
                <p>
                  {outputs.length} image{outputs.length === 1 ? '' : 's'} ready
                  to download.
                </p>
              </div>

              <button type="button" onClick={downloadAll}>
                <Download size={16} />
                Download all
              </button>
            </div>

            <div className="jpg-result-grid">
              {outputs.map((item) => (
                <article className="jpg-result-card" key={item.page}>
                  <img
                    src={item.url}
                    alt={`PDF page ${item.page} converted to JPG`}
                  />

                  <div className="jpg-result-meta">
                    <div>
                      <strong>Page {item.page}</strong>
                      <small>{formatBytes(item.size)}</small>
                    </div>

                    <button
                      type="button"
                      onClick={() => downloadOne(item)}
                      aria-label={`Download page ${item.page}`}
                    >
                      <Download size={17} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <p className="jpg-note">
          Large PDFs or high resolutions may take longer and use more memory.
          Encrypted or damaged PDFs may not be supported.
        </p>

      </div>
    </main>
  )
}
