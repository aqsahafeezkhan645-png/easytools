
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

// Use the locally bundled PDF.js worker.
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

const MAX_FILE_SIZE = 100 * 1024 * 1024

const PRESETS = [
  {
    id: 'small',
    label: 'Smaller file',
    detail: 'Lower resolution, smaller output',
    dpi: 96,
    quality: 0.55,
  },
  {
    id: 'balanced',
    label: 'Balanced',
    detail: 'Good size and readability',
    dpi: 144,
    quality: 0.72,
  },
  {
    id: 'quality',
    label: 'Higher quality',
    detail: 'Clearer pages, larger output',
    dpi: 200,
    quality: 0.86,
  },
]

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function PDFCompressor() {
  const inputRef = useRef(null)
  const outputUrlRef = useRef('')
  const jobRef = useRef(0)
  const loadingTaskRef = useRef(null)

  const [file, setFile] = useState(null)
  const [pageCount, setPageCount] = useState(0)

  const [preset, setPreset] = useState('balanced')

  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [outputUrl, setOutputUrl] = useState('')
  const [outputSize, setOutputSize] = useState(0)

  // Release generated PDF URL when the page unmounts.
  useEffect(() => {
    return () => {
      jobRef.current += 1

      if (outputUrlRef.current) {
        URL.revokeObjectURL(outputUrlRef.current)
      }

      if (loadingTaskRef.current) {
        loadingTaskRef.current.destroy().catch(() => {})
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
    setSuccess('')
  }

  const chooseFile = async (selectedFiles) => {
    const selected = selectedFiles?.[0]

    if (!selected || busy) return

    setError('')
    clearOutput()

    if (
      selected.type !== 'application/pdf' &&
      !selected.name.toLowerCase().endsWith('.pdf')
    ) {
      setError('Please select a PDF file.')
      return
    }

    if (selected.size > MAX_FILE_SIZE) {
      setError('Please select a PDF smaller than 100 MB.')
      return
    }

    const currentJob = ++jobRef.current

    setStage('Checking PDF...')
    setPageCount(0)

    let loadingTask

    try {
      const buffer = await selected.arrayBuffer()

      if (currentJob !== jobRef.current) return

      loadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(buffer),
      })

      loadingTaskRef.current = loadingTask

      const pdf = await loadingTask.promise

      if (currentJob !== jobRef.current) {
        await loadingTask.destroy()
        return
      }

      setFile(selected)
      setPageCount(pdf.numPages)
      setStage('')
      setError('')

      await loadingTask.destroy()

      if (loadingTaskRef.current === loadingTask) {
        loadingTaskRef.current = null
      }

    } catch (err) {
      console.error('PDF read error:', err)

      if (loadingTask) {
        try {
          await loadingTask.destroy()
        } catch {}
      }

      if (currentJob === jobRef.current) {
        setFile(null)
        setPageCount(0)
        setStage('')

        setError(
          'This PDF could not be opened. It may be damaged, encrypted, or unsupported.'
        )
      }
    }
  }

  const removeFile = () => {
    if (busy) return

    jobRef.current += 1

    setFile(null)
    setPageCount(0)
    setError('')
    setStage('')
    setProgress(0)

    clearOutput()

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const compressPDF = async () => {
    if (!file || busy) {
      if (!file) setError('Choose a PDF file first.')
      return
    }

    const currentJob = ++jobRef.current

    const settings =
      PRESETS.find((item) => item.id === preset) || PRESETS[1]

    setBusy(true)
    setProgress(0)
    setError('')
    setSuccess('')
    setStage('Preparing PDF...')

    clearOutput()

    let sourceLoadingTask = null
    let sourcePdf = null

    try {
      const inputBuffer = await file.arrayBuffer()

      if (currentJob !== jobRef.current) return

      sourceLoadingTask = pdfjsLib.getDocument({
        data: new Uint8Array(inputBuffer),
      })

      loadingTaskRef.current = sourceLoadingTask

      sourcePdf = await sourceLoadingTask.promise

      const outputPdf = await PDFDocument.create()

      const totalPages = sourcePdf.numPages

      for (
        let pageNumber = 1;
        pageNumber <= totalPages;
        pageNumber += 1
      ) {
        if (currentJob !== jobRef.current) return

        setStage(`Compressing page ${pageNumber} of ${totalPages}...`)

        const page = await sourcePdf.getPage(pageNumber)

        const originalViewport = page.getViewport({
          scale: 1,
        })

        const renderScale = settings.dpi / 72

        const viewport = page.getViewport({
          scale: renderScale,
        })

        const canvas = document.createElement('canvas')

        const context = canvas.getContext('2d', {
          alpha: false,
        })

        if (!context) {
          throw new Error(
            'Your browser could not create a canvas for this PDF.'
          )
        }

        canvas.width = Math.ceil(viewport.width)
        canvas.height = Math.ceil(viewport.height)

        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)

        // Render the original PDF page into a compressed image.
        await page.render({
          canvasContext: context,
          viewport,
          background: '#ffffff',
        }).promise

        if (currentJob !== jobRef.current) {
          canvas.width = 0
          canvas.height = 0
          page.cleanup()
          return
        }

        const jpegBlob = await new Promise((resolve, reject) => {
          canvas.toBlob(
            (blob) => {
              if (blob) resolve(blob)
              else reject(
                new Error('Could not encode a PDF page as JPG.')
              )
            },
            'image/jpeg',
            settings.quality
          )
        })

        const jpegBytes = await jpegBlob.arrayBuffer()

        const embeddedImage = await outputPdf.embedJpg(jpegBytes)

        const outputPage = outputPdf.addPage([
          originalViewport.width,
          originalViewport.height,
        ])

        outputPage.drawImage(embeddedImage, {
          x: 0,
          y: 0,
          width: originalViewport.width,
          height: originalViewport.height,
        })

        // Release page rendering memory before moving to the next page.
        canvas.width = 0
        canvas.height = 0

        page.cleanup()

        setProgress(
          Math.round((pageNumber / totalPages) * 90)
        )
      }

      if (currentJob !== jobRef.current) return

      setStage('Building compressed PDF...')
      setProgress(95)

      const outputBytes = await outputPdf.save({
        useObjectStreams: true,
      })

      if (currentJob !== jobRef.current) return

      const blob = new Blob(
        [outputBytes],
        { type: 'application/pdf' }
      )

      const url = URL.createObjectURL(blob)

      outputUrlRef.current = url

      setOutputUrl(url)
      setOutputSize(blob.size)
      setProgress(100)
      setStage('')

      const difference = file.size - blob.size

      if (difference > 0) {
        const reduction = (
          (difference / file.size) * 100
        ).toFixed(1)

        setSuccess(
          `Compressed successfully! Your PDF is ${reduction}% smaller.`
        )
      } else if (difference < 0) {
        setSuccess(
          'Optimized PDF created, but the output is larger. Try Smaller file.'
        )
      } else {
        setSuccess('Your optimized PDF is ready.')
      }

    } catch (err) {
      console.error('PDF compression error:', err)

      if (currentJob === jobRef.current) {
        setStage('')

        setError(
          err?.message ||
          'Could not compress this PDF. Try another file or a lower quality setting.'
        )
      }

    } finally {
      if (sourceLoadingTask) {
        try {
          await sourceLoadingTask.destroy()
        } catch {}

        if (loadingTaskRef.current === sourceLoadingTask) {
          loadingTaskRef.current = null
        }
      }

      if (currentJob === jobRef.current) {
        setBusy(false)
      }
    }
  }

  const downloadPDF = () => {
    if (!outputUrl || !file) return

    const baseName = file.name.replace(/\.pdf$/i, '')

    const link = document.createElement('a')

    link.href = outputUrl
    link.download = `${baseName}-compressed.pdf`

    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const savedBytes = file && outputSize
    ? file.size - outputSize
    : 0

  const reductionPercent = file && outputSize
    ? ((file.size - outputSize) / file.size) * 100
    : 0

  return (
    <main className="pdf-compressor-page">
      <div className="pdf-compressor-wrap">

        <button
          type="button"
          className="compress-back"
          onClick={() => {
            window.location.href = '/'
          }}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="compress-heading">
          <div className="compress-heading-icon">
            <Zap size={25} />
          </div>

          <span>PDF TOOLS</span>

          <h1>PDF Compressor</h1>

          <p>
            Reduce PDF file size with simple quality settings.
          </p>

          <div className="compress-privacy">
            <ShieldCheck size={16} />
            Files stay on your device. No upload.
          </div>
        </header>

        <section className="compress-panel">

          <h2>Choose your PDF</h2>

          <p className="compress-subtitle">
            Select a PDF file to optimize it in your browser.
          </p>

          <input
            ref={inputRef}
            className="compress-hidden-input"
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            onChange={(event) => {
              chooseFile(event.target.files)
              event.target.value = ''
            }}
          />

          {!file ? (
            <button
              type="button"
              className="compress-upload"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
            >
              <span>
                <Upload size={23} />
              </span>

              <strong>Choose a PDF file</strong>

              <small>
                Click to browse your device · PDF only · Up to 100 MB
              </small>
            </button>
          ) : (
            <div className="compress-file">

              <div className="compress-file-icon">
                <FileText size={23} />
              </div>

              <div className="compress-file-info">
                <strong title={file.name}>
                  {file.name}
                </strong>

                <span>
                  {pageCount} pages · {formatBytes(file.size)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
              >
                Change
              </button>

              <button
                type="button"
                className="compress-remove"
                aria-label="Remove PDF"
                onClick={removeFile}
                disabled={busy}
              >
                <X size={17} />
              </button>
            </div>
          )}

          {stage && !busy && (
            <div className="compress-status">
              {stage}
            </div>
          )}

          <div className="compress-settings">

            <h3>Compression level</h3>

            <div className="compress-presets">
              {PRESETS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={
                    preset === item.id
                      ? 'compress-preset active'
                      : 'compress-preset'
                  }
                  onClick={() => {
                    setPreset(item.id)
                    clearOutput()
                  }}
                  disabled={busy}
                >
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                  <small>{item.dpi} DPI</small>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="compress-alert error">
              <X size={17} />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="compress-alert success">
              <CheckCircle2 size={17} />
              <span>{success}</span>
            </div>
          )}

          {busy && (
            <div className="compress-progress">
              <div>
                <span>{stage || 'Compressing pages...'}</span>
                <strong>{progress}%</strong>
              </div>

              <div className="compress-progress-track">
                <span style={{ width: `${progress}%` }} />
              </div>

              <small>
                Please keep this tab open until processing finishes.
              </small>
            </div>
          )}

          <div className="compress-footer">

            <span>
              {file
                ? `${pageCount} pages · ${formatBytes(file.size)}`
                : 'No PDF selected'}
            </span>

            <button
              type="button"
              onClick={compressPDF}
              disabled={!file || busy}
            >
              {busy ? (
                <>
                  <LoaderCircle
                    className="compress-spin"
                    size={17}
                  />
                  Compressing...
                </>
              ) : (
                <>
                  <Zap size={17} />
                  Compress PDF
                </>
              )}
            </button>
          </div>

          {outputUrl && (
            <div className="compress-result">

              <div className="compress-result-top">
                <CheckCircle2 size={22} />

                <div>
                  <strong>Compressed PDF is ready</strong>
                  <span>
                    {formatBytes(outputSize)} output size
                  </span>
                </div>
              </div>

              <div className="compress-size-compare">

                <div>
                  <small>Original</small>
                  <strong>{formatBytes(file.size)}</strong>
                </div>

                <div>
                  <small>New file</small>
                  <strong>{formatBytes(outputSize)}</strong>
                </div>

                <div>
                  <small>
                    {savedBytes >= 0
                      ? 'Size saved'
                      : 'Size increased'}
                  </small>

                  <strong>
                    {formatBytes(Math.abs(savedBytes))}
                  </strong>
                </div>

              </div>

              <div className="compress-result-percentage">
                {reductionPercent > 0
                  ? `${reductionPercent.toFixed(1)}% smaller`
                  : reductionPercent < 0
                    ? `${Math.abs(reductionPercent).toFixed(1)}% larger`
                    : 'Same file size'}
              </div>

              <button
                type="button"
                className="compress-download"
                onClick={downloadPDF}
              >
                <Download size={17} />
                Download compressed PDF
              </button>

            </div>
          )}

        </section>

        <div className="compress-warning">
          <strong>Important:</strong> To reduce file size, this tool
          converts each PDF page into a JPG image and rebuilds the PDF.
          This can remove selectable text, links, forms, signatures,
          and vector detail. Keep your original file.
          Scanned or image-heavy PDFs usually benefit most.
          Large PDFs may take more time and memory.
        </div>

      </div>
    </main>
  )
}
