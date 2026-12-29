import { useEffect, useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import * as pdfjsLib from 'pdfjs-dist'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  LoaderCircle,
  ShieldCheck,
  Upload,
  X,
  Zap,
} from 'lucide-react'
import './PDFCompressor.css'

// Vite bundles this worker locally, so conversion does not need a remote service.
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

const PRESETS = [
  { id: 'small', label: 'Smaller file', detail: 'Lower resolution and quality', dpi: 96, quality: 0.55 },
  { id: 'balanced', label: 'Balanced', detail: 'Good balance of size and readability', dpi: 144, quality: 0.72 },
  { id: 'quality', label: 'Higher quality', detail: 'Larger output, clearer pages', dpi: 200, quality: 0.86 },
]

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function PDFCompressor() {
  const inputRef = useRef(null)
  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)
  const [preset, setPreset] = useState('balanced')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [outputUrl, setOutputUrl] = useState('')
  const [outputSize, setOutputSize] = useState(0)

  useEffect(() => () => {
    if (outputUrl) URL.revokeObjectURL(outputUrl)
  }, [outputUrl])

  const clearOutput = () => {
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setOutputUrl('')
    setOutputSize(0)
    setSuccess('')
  }

  const chooseFile = async (selected) => {
    const next = selected?.[0]
    if (!next) return
    setError('')
    clearOutput()

    if (next.type !== 'application/pdf' && !next.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file.')
      return
    }

    try {
      const loadingTask = pdfjsLib.getDocument({ data: await next.arrayBuffer() })
      try {
        const pdf = await loadingTask.promise
        setFile(next)
        setPageCount(pdf.numPages)
      } finally {
        await loadingTask.destroy()
      }
    } catch (err) {
      console.error('PDF read error:', err)
      setFile(null)
      setPageCount(0)
      setError('This PDF could not be opened. It may be damaged, encrypted, or unsupported.')
    }
  }

  const compressPDF = async () => {
    if (!file) {
      setError('Choose a PDF file first.')
      return
    }

    const settings = PRESETS.find((item) => item.id === preset) || PRESETS[1]
    setBusy(true)
    setProgress(0)
    setError('')
    setSuccess('')
    clearOutput()

    let sourcePdf
    let sourceLoadingTask
    try {
      sourceLoadingTask = pdfjsLib.getDocument({ data: await file.arrayBuffer() })
      sourcePdf = await sourceLoadingTask.promise
      const outputPdf = await PDFDocument.create()

      for (let pageNumber = 1; pageNumber <= sourcePdf.numPages; pageNumber += 1) {
        const page = await sourcePdf.getPage(pageNumber)
        const viewport = page.getViewport({ scale: settings.dpi / 72 })
        const canvas = document.createElement('canvas')
        const context = canvas.getContext('2d', { alpha: false })
        if (!context) throw new Error('Your browser could not create a canvas for this PDF.')

        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)

        await page.render({ canvasContext: context, viewport }).promise
        const jpegBlob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            (blob) => blob ? resolve(blob) : reject(new Error('Could not encode a PDF page as JPG.')),
            'image/jpeg',
            settings.quality
          )
        })

        const jpegBytes = await jpegBlob.arrayBuffer()
        const embeddedImage = await outputPdf.embedJpg(jpegBytes)
        const outputPage = outputPdf.addPage([viewport.width * 72 / (settings.dpi / 72), viewport.height * 72 / (settings.dpi / 72)])
        // Preserve the original page dimensions in PDF points.
        const originalViewport = page.getViewport({ scale: 1 })
        outputPage.setSize(originalViewport.width, originalViewport.height)
        outputPage.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: originalViewport.width,
          height: originalViewport.height,
        })

        canvas.width = 0
        canvas.height = 0
        page.cleanup()
        setProgress(Math.round((pageNumber / sourcePdf.numPages) * 100))
      }

      const outputBytes = await outputPdf.save()
      const blob = new Blob([outputBytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      setOutputUrl(url)
      setOutputSize(blob.size)
      const reduction = file.size > 0 ? Math.max(0, (1 - blob.size / file.size) * 100) : 0
      setSuccess(
        blob.size < file.size
          ? `Compressed successfully. File size reduced by ${reduction.toFixed(1)}%.`
          : 'Optimized PDF created. This file was not smaller; try the Smaller file setting.'
      )
    } catch (err) {
      console.error('PDF compression error:', err)
      setError(err.message || 'Could not compress this PDF. Try another file or a lower page count.')
    } finally {
      if (sourceLoadingTask) {
        await sourceLoadingTask.destroy().catch(() => {})
      }
      setBusy(false)
    }
  }

  const downloadPDF = () => {
    if (!outputUrl) return
    const link = document.createElement('a')
    link.href = outputUrl
    link.download = `${file?.name.replace(/\.pdf$/i, '') || 'document'}-compressed.pdf`
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const savedBytes = file && outputSize ? file.size - outputSize : 0

  return (
    <main className="pdf-compressor-page">
      <div className="pdf-compressor-wrap">
        <button className="compress-back" onClick={() => window.location.reload()}>
          <ArrowLeft size={17} /> Back to all tools
        </button>

        <header className="compress-heading">
          <div className="compress-heading-icon"><Zap size={25} /></div>
          <span>PDF TOOLS</span>
          <h1>PDF Compressor</h1>
          <p>Reduce PDF file size with simple quality settings.</p>
          <div className="compress-privacy"><ShieldCheck size={16} /> Files stay on your device. No upload.</div>
        </header>

        <section className="compress-panel">
          <h2>Choose your PDF</h2>
          <p className="compress-subtitle">Select a PDF file to optimize it in your browser.</p>

          <input
            ref={inputRef}
            className="compress-hidden-input"
            type="file"
            accept="application/pdf,.pdf"
            onChange={(event) => {
              chooseFile(event.target.files)
              event.target.value = ''
            }}
          />

          {!file ? (
            <button className="compress-upload" onClick={() => inputRef.current?.click()}>
              <span><Upload size={23} /></span>
              <strong>Choose a PDF file</strong>
              <small>Click to browse your device · PDF only</small>
            </button>
          ) : (
            <div className="compress-file">
              <div className="compress-file-icon"><FileText size={23} /></div>
              <div className="compress-file-info">
                <strong title={file.name}>{file.name}</strong>
                <span>{pageCount} pages · {formatBytes(file.size)}</span>
              </div>
              <button onClick={() => inputRef.current?.click()} disabled={busy}>Change</button>
              <button className="compress-remove" aria-label="Remove PDF" onClick={() => { setFile(null); setPageCount(0); clearOutput(); setError('') }} disabled={busy}><X size={17} /></button>
            </div>
          )}

          <div className="compress-settings">
            <h3>Compression level</h3>
            <div className="compress-presets">
              {PRESETS.map((item) => (
                <button
                  key={item.id}
                  className={preset === item.id ? 'compress-preset active' : 'compress-preset'}
                  onClick={() => { setPreset(item.id); clearOutput() }}
                  disabled={busy}
                >
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                </button>
              ))}
            </div>
          </div>

          {error && <div className="compress-alert error"><X size={17} />{error}</div>}
          {success && <div className="compress-alert success"><CheckCircle2 size={17} />{success}</div>}

          {busy && (
            <div className="compress-progress">
              <div><span>Compressing pages...</span><strong>{progress}%</strong></div>
              <div className="compress-progress-track"><span style={{ width: `${progress}%` }} /></div>
            </div>
          )}

          <div className="compress-footer">
            <span>{file ? `${pageCount} pages · ${formatBytes(file.size)}` : 'No PDF selected'}</span>
            <button onClick={compressPDF} disabled={!file || busy}>
              {busy ? <><LoaderCircle className="compress-spin" size={17} /> Compressing...</> : <><Zap size={17} /> Compress PDF</>}
            </button>
          </div>

          {outputUrl && (
            <div className="compress-result">
              <div className="compress-result-top">
                <CheckCircle2 size={22} />
                <div><strong>Compressed PDF is ready</strong><span>{formatBytes(outputSize)} output size</span></div>
              </div>
              <div className="compress-size-compare">
                <div><small>Original</small><strong>{formatBytes(file.size)}</strong></div>
                <div><small>New file</small><strong>{formatBytes(outputSize)}</strong></div>
                <div><small>{savedBytes >= 0 ? 'Size saved' : 'Size increased'}</small><strong>{formatBytes(Math.abs(savedBytes))}</strong></div>
              </div>
              <button className="compress-download" onClick={downloadPDF}><Download size={17} /> Download compressed PDF</button>
            </div>
          )}
        </section>

        <div className="compress-warning">
          <strong>Important:</strong> To reduce file size, this tool converts each PDF page into a JPG image and rebuilds the PDF.
          This can remove selectable text, links, forms, and vector detail. Keep your original file.
          Scanned or image-heavy PDFs usually benefit most. Large PDFs may take time and memory.
        </div>
      </div>
    </main>
  )
}
