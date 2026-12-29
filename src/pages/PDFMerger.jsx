
import { useEffect, useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'

import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FilePlus2,
  FileText,
  Files,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react'

import './PDFMerger.css'

const MAX_FILE_SIZE = 100 * 1024 * 1024
const MAX_FILES = 30

function formatBytes(bytes = 0) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function isPDF(file) {
  return (
    file.type === 'application/pdf' ||
    file.name.toLowerCase().endsWith('.pdf')
  )
}

export default function PDFMerger() {
  const inputRef = useRef(null)
  const mergedUrlRef = useRef('')
  const filesRef = useRef([])
  const jobRef = useRef(0)

  const [files, setFiles] = useState([])
  const [isMerging, setIsMerging] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [mergedUrl, setMergedUrl] = useState('')
  const [mergedName, setMergedName] = useState('easytools-merged.pdf')
  const [mergedSize, setMergedSize] = useState(0)

  // Keep a synchronous reference to the latest file list.
  const updateFiles = (updater) => {
    setFiles((current) => {
      const next = typeof updater === 'function'
        ? updater(current)
        : updater

      filesRef.current = next
      return next
    })
  }

  const clearMergedOutput = () => {
    if (mergedUrlRef.current) {
      URL.revokeObjectURL(mergedUrlRef.current)
      mergedUrlRef.current = ''
    }

    setMergedUrl('')
    setMergedSize(0)
    setSuccess('')
  }

  useEffect(() => {
    return () => {
      jobRef.current += 1

      if (mergedUrlRef.current) {
        URL.revokeObjectURL(mergedUrlRef.current)
      }

      filesRef.current = []
    }
  }, [])

  const addFiles = async (selectedFiles) => {
    if (isMerging) return

    const incoming = Array.from(selectedFiles || [])

    if (!incoming.length) return

    setError('')
    setSuccess('')
    clearMergedOutput()

    const currentFiles = filesRef.current
    const remaining = MAX_FILES - currentFiles.length

    if (remaining <= 0) {
      setError(`You can add up to ${MAX_FILES} PDF files.`)
      return
    }

    const pdfFiles = incoming.filter(isPDF)

    if (pdfFiles.length !== incoming.length) {
      setError('Some files were skipped. Please choose PDF files only.')
    }

    const existingKeys = new Set(
      currentFiles.map(
        (item) =>
          `${item.name}-${item.size}-${item.lastModified}`
      )
    )

    const uniqueFiles = pdfFiles.filter((file) => {
      const key = `${file.name}-${file.size}-${file.lastModified}`

      if (existingKeys.has(key)) return false

      existingKeys.add(key)
      return true
    })

    if (!uniqueFiles.length) {
      if (pdfFiles.length > 0) {
        setError('These PDF files are already in your list.')
      }
      return
    }

    const selected = uniqueFiles.slice(0, remaining)

    if (uniqueFiles.length > remaining) {
      setError(`Only ${remaining} more PDF files can be added.`)
    }

    const checked = []
    const failed = []

    // Validate one at a time to avoid loading many large PDFs together.
    for (const file of selected) {
      if (file.size > MAX_FILE_SIZE) {
        failed.push(`${file.name} is larger than 100 MB`)
        continue
      }

      try {
        const bytes = await file.arrayBuffer()

        const pdf = await PDFDocument.load(bytes, {
          updateMetadata: false,
        })

        checked.push({
          id: createId(),
          file,
          name: file.name,
          size: file.size,
          pages: pdf.getPageCount(),
          lastModified: file.lastModified,
        })
      } catch (err) {
        console.warn(`Could not read ${file.name}:`, err)
        failed.push(
          `${file.name} could not be opened (damaged or password-protected)`
        )
      }
    }

    if (checked.length) {
      updateFiles((current) => [...current, ...checked])
    }

    if (failed.length) {
      setError(failed.join('. '))
    }
  }

  const removeFile = (id) => {
    if (isMerging) return

    updateFiles((current) =>
      current.filter((item) => item.id !== id)
    )

    setError('')
    clearMergedOutput()
  }

  const moveFile = (index, direction) => {
    if (isMerging) return

    const nextIndex = index + direction

    if (nextIndex < 0 || nextIndex >= files.length) return

    updateFiles((current) => {
      const next = [...current]

      ;[next[index], next[nextIndex]] = [
        next[nextIndex],
        next[index],
      ]

      return next
    })

    setError('')
    clearMergedOutput()
  }

  const clearFiles = () => {
    if (isMerging) return

    jobRef.current += 1

    updateFiles([])
    setError('')
    setSuccess('')
    setProgress(0)
    setStage('')

    clearMergedOutput()

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const mergePDFs = async () => {
    const selectedFiles = filesRef.current

    if (selectedFiles.length < 2 || isMerging) {
      setError('Add at least two PDF files to merge.')
      return
    }

    const currentJob = ++jobRef.current

    setIsMerging(true)
    setProgress(0)
    setError('')
    setSuccess('')
    setStage('Preparing documents...')

    clearMergedOutput()

    try {
      const mergedPdf = await PDFDocument.create()

      // Copy each source PDF's original pages into the output.
      for (let index = 0; index < selectedFiles.length; index += 1) {
        if (currentJob !== jobRef.current) return

        const item = selectedFiles[index]

        setStage(`Reading ${item.name}...`)

        const sourceBytes = await item.file.arrayBuffer()

        if (currentJob !== jobRef.current) return

        const sourcePdf = await PDFDocument.load(sourceBytes, {
          updateMetadata: false,
        })

        const pageIndices = sourcePdf.getPageIndices()

        const copiedPages = await mergedPdf.copyPages(
          sourcePdf,
          pageIndices
        )

        copiedPages.forEach((page) => {
          mergedPdf.addPage(page)
        })

        const percent = Math.round(
          ((index + 1) / selectedFiles.length) * 85
        )

        setProgress(percent)
      }

      if (currentJob !== jobRef.current) return

      setStage('Creating your merged PDF...')
      setProgress(92)

      mergedPdf.setTitle('EasyTools Merged PDF')
      mergedPdf.setCreator('EasyTools PDF Merger')
      mergedPdf.setProducer('EasyTools')

      const outputBytes = await mergedPdf.save({
        useObjectStreams: true,
      })

      if (currentJob !== jobRef.current) return

      const blob = new Blob(
        [outputBytes],
        { type: 'application/pdf' }
      )

      const url = URL.createObjectURL(blob)

      mergedUrlRef.current = url

      setMergedUrl(url)
      setMergedSize(blob.size)
      setMergedName('easytools-merged.pdf')

      setProgress(100)
      setStage('')

      setSuccess(
        `Successfully merged ${selectedFiles.length} PDF files into one document.`
      )

    } catch (mergeError) {
      console.error('PDF merge error:', mergeError)

      if (currentJob === jobRef.current) {
        setStage('')
        setError(
          mergeError?.message ||
          'Could not merge these PDFs. One file may be damaged, encrypted, or unsupported.'
        )
      }

    } finally {
      if (currentJob === jobRef.current) {
        setIsMerging(false)
      }
    }
  }

  const downloadMerged = () => {
    if (!mergedUrl) return

    const link = document.createElement('a')

    link.href = mergedUrl
    link.download = mergedName

    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const totalPages = files.reduce(
    (sum, item) => sum + item.pages,
    0
  )

  const totalSize = files.reduce(
    (sum, item) => sum + item.size,
    0
  )

  return (
    <main className="pdf-merger-page">
      <div className="pdf-merger-wrap">

        <button
          type="button"
          className="pdf-back-button"
          onClick={() => {
            window.location.href = '/'
          }}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="pdf-merger-heading">
          <div className="pdf-heading-icon">
            <Files size={25} />
          </div>

          <span className="pdf-eyebrow">
            PDF TOOLS
          </span>

          <h1>PDF Merger</h1>

          <p>
            Bring multiple PDF documents together into one organized file.
          </p>

          <div className="pdf-privacy-note">
            <CheckCircle2 size={16} />
            Your files are processed locally in your browser.
          </div>
        </header>

        <section className="pdf-workspace">

          <div className="pdf-workspace-top">
            <div>
              <h2>Your PDF files</h2>
              <p>
                Add at least two PDFs, then arrange them in the
                order you want.
              </p>
            </div>

            {files.length > 0 && (
              <button
                type="button"
                className="pdf-clear-button"
                onClick={clearFiles}
                disabled={isMerging}
              >
                <Trash2 size={15} />
                Clear all
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            className="pdf-hidden-input"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            disabled={isMerging}
            onChange={(event) => {
              addFiles(event.target.files)
              event.target.value = ''
            }}
          />

          <button
            type="button"
            className="pdf-upload-zone"
            onClick={() => inputRef.current?.click()}
            disabled={isMerging}
          >
            <span className="pdf-upload-icon">
              <Upload size={23} />
            </span>

            <strong>Choose PDF files</strong>

            <span>Click to browse your device</span>

            <small>
              PDF format only · Select multiple files · Up to 100 MB each
            </small>

            <span className="pdf-browse-label">
              <Plus size={16} />
              Add PDFs
            </span>
          </button>

          {error && (
            <div className="pdf-alert pdf-alert-error">
              <X size={17} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="pdf-alert pdf-alert-success">
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
          )}

          {files.length > 0 ? (
            <div className="pdf-file-list">

              <div className="pdf-list-heading">
                <span>
                  Selected documents ({files.length})
                </span>

                <span>
                  {totalPages} pages · {formatBytes(totalSize)}
                </span>
              </div>

              {files.map((item, index) => (
                <article
                  className="pdf-file-row"
                  key={item.id}
                >
                  <div className="pdf-file-symbol">
                    <FileText size={22} />
                  </div>

                  <div className="pdf-file-info">
                    <strong title={item.name}>
                      {item.name}
                    </strong>

                    <span>
                      {item.pages} {item.pages === 1 ? 'page' : 'pages'}
                      {' · '}
                      {formatBytes(item.size)}
                    </span>
                  </div>

                  <div className="pdf-file-actions">

                    <button
                      type="button"
                      aria-label="Move file up"
                      title="Move up"
                      disabled={index === 0 || isMerging}
                      onClick={() => moveFile(index, -1)}
                    >
                      <ArrowUp size={17} />
                    </button>

                    <button
                      type="button"
                      aria-label="Move file down"
                      title="Move down"
                      disabled={
                        index === files.length - 1 || isMerging
                      }
                      onClick={() => moveFile(index, 1)}
                    >
                      <ArrowDown size={17} />
                    </button>

                    <button
                      type="button"
                      className="pdf-remove-button"
                      aria-label={`Remove ${item.name}`}
                      title="Remove file"
                      disabled={isMerging}
                      onClick={() => removeFile(item.id)}
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="pdf-empty-state">
              <FilePlus2 size={25} />
              <strong>No PDFs added yet</strong>
              <span>
                Your selected documents will appear here.
              </span>
            </div>
          )}

          {isMerging && (
            <div className="pdf-progress">
              <div className="pdf-progress-heading">
                <span>{stage || 'Merging documents...'}</span>
                <strong>{progress}%</strong>
              </div>

              <div className="pdf-progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>

              <small>
                Please keep this tab open while your PDFs are being merged.
              </small>
            </div>
          )}

          <div className="pdf-actions-footer">

            <div className="pdf-footer-summary">
              <span>{files.length} files selected</span>

              <small>
                {files.length < 2
                  ? 'Add at least 2 PDFs to continue'
                  : `${totalPages} total pages · ${formatBytes(totalSize)}`}
              </small>
            </div>

            <button
              type="button"
              className="pdf-merge-button"
              onClick={mergePDFs}
              disabled={files.length < 2 || isMerging}
            >
              {isMerging ? (
                <>
                  <LoaderCircle
                    className="pdf-spinner"
                    size={18}
                  />
                  Merging...
                </>
              ) : (
                <>
                  <Files size={18} />
                  Merge PDFs
                </>
              )}
            </button>
          </div>

          {mergedUrl && (
            <div className="pdf-download-panel">

              <div className="pdf-download-icon">
                <CheckCircle2 size={22} />
              </div>

              <div className="pdf-download-info">
                <strong>Your merged PDF is ready</strong>
                <span>
                  {mergedName} · {formatBytes(mergedSize)}
                </span>
              </div>

              <button
                type="button"
                onClick={downloadMerged}
              >
                <Download size={17} />
                Download
              </button>

            </div>
          )}

        </section>

        <p className="pdf-footnote">
          Password-protected or damaged PDFs may not be supported.
          Large documents can take longer and use more memory.
          Original page content is copied rather than converted to images.
        </p>

      </div>
    </main>
  )
}
