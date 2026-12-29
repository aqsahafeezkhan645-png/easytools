import { useRef, useState } from 'react'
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

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function PDFMerger() {
  const inputRef = useRef(null)
  const [files, setFiles] = useState([])
  const [isMerging, setIsMerging] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [mergedUrl, setMergedUrl] = useState('')
  const [mergedName, setMergedName] = useState('merged-document.pdf')

  const addFiles = async (selectedFiles) => {
    setError('')
    setSuccess('')
    setMergedUrl((oldUrl) => {
      if (oldUrl) URL.revokeObjectURL(oldUrl)
      return ''
    })

    const incoming = Array.from(selectedFiles || []).filter(
      (file) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
    )

    if (!incoming.length && selectedFiles?.length) {
      setError('Please choose PDF files only.')
      return
    }

    const existingKeys = new Set(files.map((file) => `${file.name}-${file.size}-${file.lastModified}`))
    const uniqueIncoming = incoming.filter(
      (file) => !existingKeys.has(`${file.name}-${file.size}-${file.lastModified}`)
    )

    const checked = []
    for (const file of uniqueIncoming) {
      try {
        const bytes = await file.arrayBuffer()
        const pdf = await PDFDocument.load(bytes)
        checked.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          file,
          name: file.name,
          size: file.size,
          pages: pdf.getPageCount(),
        })
      } catch {
        setError(`${file.name} could not be opened. It may be damaged or password-protected.`)
      }
    }

    if (checked.length) setFiles((current) => [...current, ...checked])
  }

  const removeFile = (id) => {
    setFiles((current) => current.filter((item) => item.id !== id))
    setError('')
    setSuccess('')
    if (mergedUrl) URL.revokeObjectURL(mergedUrl)
    setMergedUrl('')
  }

  const moveFile = (index, direction) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= files.length) return
    setFiles((current) => {
      const next = [...current]
      ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
      return next
    })
    setSuccess('')
    if (mergedUrl) URL.revokeObjectURL(mergedUrl)
    setMergedUrl('')
  }

  const clearFiles = () => {
    setFiles([])
    setError('')
    setSuccess('')
    if (mergedUrl) URL.revokeObjectURL(mergedUrl)
    setMergedUrl('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const mergePDFs = async () => {
    if (files.length < 2) {
      setError('Add at least two PDF files to merge.')
      return
    }

    setIsMerging(true)
    setError('')
    setSuccess('')
    if (mergedUrl) URL.revokeObjectURL(mergedUrl)
    setMergedUrl('')

    try {
      const mergedPdf = await PDFDocument.create()

      for (const item of files) {
        const sourceBytes = await item.file.arrayBuffer()
        const sourcePdf = await PDFDocument.load(sourceBytes)
        const copiedPages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices())
        copiedPages.forEach((page) => mergedPdf.addPage(page))
      }

      const outputBytes = await mergedPdf.save()
      const blob = new Blob([outputBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setMergedUrl(url)
      setMergedName('easytools-merged.pdf')
      setSuccess(`Successfully merged ${files.length} PDF files.`)
    } catch (mergeError) {
      console.error('PDF merge error:', mergeError)
      setError('Could not merge these PDFs. One of the files may be damaged, encrypted, or unsupported.')
    } finally {
      setIsMerging(false)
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

  const totalPages = files.reduce((sum, item) => sum + item.pages, 0)
  const totalSize = files.reduce((sum, item) => sum + item.size, 0)

  return (
    <main className="pdf-merger-page">
      <div className="pdf-merger-wrap">
        <button className="pdf-back-button" onClick={() => window.location.reload()}>
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="pdf-merger-heading">
          <div className="pdf-heading-icon"><Files size={25} /></div>
          <span className="pdf-eyebrow">PDF TOOLS</span>
          <h1>PDF Merger</h1>
          <p>Bring multiple PDF documents together into one organized file.</p>
          <div className="pdf-privacy-note">
            <CheckCircle2 size={16} />
            Your files are processed locally in your browser. Nothing is uploaded.
          </div>
        </header>

        <section className="pdf-workspace">
          <div className="pdf-workspace-top">
            <div>
              <h2>Your PDF files</h2>
              <p>Add at least two PDFs, then arrange them in the order you want.</p>
            </div>
            {files.length > 0 && (
              <button className="pdf-clear-button" onClick={clearFiles}>
                <Trash2 size={15} /> Clear all
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            className="pdf-hidden-input"
            type="file"
            accept="application/pdf,.pdf"
            multiple
            onChange={(event) => {
              addFiles(event.target.files)
              event.target.value = ''
            }}
          />

          <button className="pdf-upload-zone" onClick={() => inputRef.current?.click()}>
            <span className="pdf-upload-icon"><Upload size={23} /></span>
            <strong>Choose PDF files</strong>
            <span>Click to browse your device</span>
            <small>PDF format only · Select multiple files</small>
            <span className="pdf-browse-label"><Plus size={16} /> Add PDFs</span>
          </button>

          {error && <div className="pdf-alert pdf-alert-error"><X size={17} />{error}</div>}
          {success && <div className="pdf-alert pdf-alert-success"><CheckCircle2 size={17} />{success}</div>}

          {files.length > 0 ? (
            <div className="pdf-file-list">
              <div className="pdf-list-heading">
                <span>Selected documents ({files.length})</span>
                <span>{totalPages} pages · {formatBytes(totalSize)}</span>
              </div>
              {files.map((item, index) => (
                <article className="pdf-file-row" key={item.id}>
                  <div className="pdf-file-symbol"><FileText size={22} /></div>
                  <div className="pdf-file-info">
                    <strong title={item.name}>{item.name}</strong>
                    <span>{item.pages} {item.pages === 1 ? 'page' : 'pages'} · {formatBytes(item.size)}</span>
                  </div>
                  <div className="pdf-file-actions">
                    <button
                      aria-label="Move file up"
                      title="Move up"
                      disabled={index === 0 || isMerging}
                      onClick={() => moveFile(index, -1)}
                    ><ArrowUp size={17} /></button>
                    <button
                      aria-label="Move file down"
                      title="Move down"
                      disabled={index === files.length - 1 || isMerging}
                      onClick={() => moveFile(index, 1)}
                    ><ArrowDown size={17} /></button>
                    <button
                      className="pdf-remove-button"
                      aria-label={`Remove ${item.name}`}
                      title="Remove file"
                      disabled={isMerging}
                      onClick={() => removeFile(item.id)}
                    ><Trash2 size={17} /></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="pdf-empty-state">
              <FilePlus2 size={25} />
              <strong>No PDFs added yet</strong>
              <span>Your selected documents will appear here.</span>
            </div>
          )}

          <div className="pdf-actions-footer">
            <div className="pdf-footer-summary">
              <span>{files.length} files selected</span>
              <small>{files.length < 2 ? 'Add at least 2 PDFs to continue' : `${totalPages} total pages`}</small>
            </div>
            <button
              className="pdf-merge-button"
              onClick={mergePDFs}
              disabled={files.length < 2 || isMerging}
            >
              {isMerging ? <><LoaderCircle className="pdf-spinner" size={18} /> Merging...</> : <><Files size={18} /> Merge PDFs</>}
            </button>
          </div>

          {mergedUrl && (
            <div className="pdf-download-panel">
              <div className="pdf-download-icon"><CheckCircle2 size={22} /></div>
              <div>
                <strong>Your merged PDF is ready</strong>
                <span>{mergedName}</span>
              </div>
              <button onClick={downloadMerged}><Download size={17} /> Download</button>
            </div>
          )}
        </section>

        <p className="pdf-footnote">
          Note: Password-protected or damaged PDFs may not be supported. Large documents can take longer to process.
        </p>
      </div>
    </main>
  )
}

export default PDFMerger
