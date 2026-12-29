import { useEffect, useRef, useState } from 'react'
import { PDFDocument } from 'pdf-lib'
import {
  ArrowLeft,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  FileImage,
  FilePlus2,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import './ImagesToPDF.css'

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('This image could not be opened.'))
    }
    image.src = url
  })
}

function imageToJpegBytes(file, quality = 0.92) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(url)
        reject(new Error('Your browser could not process this image.'))
        return
      }

      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0)

      canvas.toBlob((blob) => {
        URL.revokeObjectURL(url)
        canvas.width = 0
        canvas.height = 0
        if (!blob) {
          reject(new Error(`Could not convert ${file.name} to a PDF image.`))
          return
        }
        blob.arrayBuffer().then(resolve).catch(reject)
      }, 'image/jpeg', quality)
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`${file.name} could not be opened. It may be damaged or unsupported.`))
    }
    image.src = url
  })
}

export default function ImagesToPDF() {
  const inputRef = useRef(null)
  const [items, setItems] = useState([])
  const [pageSize, setPageSize] = useState('fit')
  const [orientation, setOrientation] = useState('portrait')
  const [quality, setQuality] = useState('high')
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

  const addImages = async (selected) => {
    const incoming = Array.from(selected || [])
    if (!incoming.length) return
    setError('')
    clearOutput()

    const accepted = incoming.filter((file) =>
      file.type.startsWith('image/') ||
      /\.(png|jpe?g|webp|bmp|gif)$/i.test(file.name)
    )

    if (accepted.length !== incoming.length) {
      setError('Some files were skipped. Please select image files only.')
    }

    const added = []
    for (const file of accepted) {
      try {
        const dimensions = await loadImage(file)
        added.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${Math.random().toString(36).slice(2)}`,
          file,
          name: file.name,
          size: file.size,
          width: dimensions.width,
          height: dimensions.height,
          previewUrl: URL.createObjectURL(file),
        })
      } catch {
        setError(`${file.name} could not be loaded. Please try another image.`)
      }
    }

    if (added.length) setItems((current) => [...current, ...added])
  }

  const removeImage = (id) => {
    setItems((current) => {
      const target = current.find((item) => item.id === id)
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl)
      return current.filter((item) => item.id !== id)
    })
    setError('')
    clearOutput()
  }

  const moveImage = (index, direction) => {
    const nextIndex = index + direction
    if (nextIndex < 0 || nextIndex >= items.length) return
    setItems((current) => {
      const next = [...current]
      ;[next[index], next[nextIndex]] = [next[nextIndex], next[index]]
      return next
    })
    clearOutput()
  }

  const clearImages = () => {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl))
    setItems([])
    setError('')
    clearOutput()
    if (inputRef.current) inputRef.current.value = ''
  }

  const createPDF = async () => {
    if (!items.length) {
      setError('Add at least one image first.')
      return
    }

    setBusy(true)
    setProgress(0)
    setError('')
    setSuccess('')
    clearOutput()

    try {
      const pdf = await PDFDocument.create()
      const jpegQuality = quality === 'medium' ? 0.78 : quality === 'small' ? 0.58 : 0.92

      for (let index = 0; index < items.length; index += 1) {
        const item = items[index]
        const jpegBytes = await imageToJpegBytes(item.file, jpegQuality)
        const embedded = await pdf.embedJpg(jpegBytes)

        let pageWidth = embedded.width
        let pageHeight = embedded.height

        if (pageSize !== 'fit') {
          const sizes = {
            A4: [595.28, 841.89],
            Letter: [612, 792],
            Legal: [612, 1008],
          }
          let [width, height] = sizes[pageSize]
          const shouldLandscape = orientation === 'landscape'
          if (shouldLandscape && height > width) [width, height] = [height, width]
          if (!shouldLandscape && width > height) [width, height] = [height, width]

          const margin = 28
          const scale = Math.min(
            (width - margin * 2) / embedded.width,
            (height - margin * 2) / embedded.height
          )
          pageWidth = width
          pageHeight = height
          const drawWidth = embedded.width * scale
          const drawHeight = embedded.height * scale
          const page = pdf.addPage([pageWidth, pageHeight])
          page.drawImage(embedded, {
            x: (pageWidth - drawWidth) / 2,
            y: (pageHeight - drawHeight) / 2,
            width: drawWidth,
            height: drawHeight,
          })
        } else {
          const page = pdf.addPage([pageWidth, pageHeight])
          page.drawImage(embedded, { x: 0, y: 0, width: pageWidth, height: pageHeight })
        }

        setProgress(Math.round(((index + 1) / items.length) * 100))
      }

      const bytes = await pdf.save()
      const blob = new Blob([bytes], { type: 'application/pdf' })
      setOutputUrl(URL.createObjectURL(blob))
      setOutputSize(blob.size)
      setSuccess(`Created a PDF with ${items.length} page${items.length === 1 ? '' : 's'}.`)
    } catch (err) {
      console.error('Images to PDF error:', err)
      setError(err.message || 'Could not create the PDF. Please try different images.')
    } finally {
      setBusy(false)
    }
  }

  const downloadPDF = () => {
    if (!outputUrl) return
    const link = document.createElement('a')
    link.href = outputUrl
    link.download = 'easytools-images.pdf'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const totalSize = items.reduce((sum, item) => sum + item.size, 0)

  return (
    <main className="images-pdf-page">
      <div className="images-pdf-wrap">
        <button className="images-pdf-back" onClick={() => window.location.reload()}>
          <ArrowLeft size={17} /> Back to all tools
        </button>

        <header className="images-pdf-heading">
          <div className="images-pdf-heading-icon"><FileImage size={25} /></div>
          <span>PDF TOOLS</span>
          <h1>Images to PDF</h1>
          <p>Turn your photos and images into one organized PDF document.</p>
          <div className="images-pdf-privacy"><CheckCircle2 size={16} /> Files are processed locally in your browser.</div>
        </header>

        <section className="images-pdf-panel">
          <div className="images-pdf-panel-top">
            <div>
              <h2>Your images</h2>
              <p>Add images and arrange them in the order they should appear in the PDF.</p>
            </div>
            {items.length > 0 && (
              <button className="images-pdf-clear" onClick={clearImages}><Trash2 size={15} /> Clear all</button>
            )}
          </div>

          <input
            ref={inputRef}
            className="images-pdf-hidden"
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => {
              addImages(event.target.files)
              event.target.value = ''
            }}
          />

          <button className="images-pdf-upload" onClick={() => inputRef.current?.click()}>
            <span className="images-pdf-upload-icon"><Upload size={23} /></span>
            <strong>Choose images</strong>
            <span>Click to browse your device</span>
            <small>JPG, PNG, WEBP, BMP and GIF · Multiple files supported</small>
            <span className="images-pdf-add"><Plus size={16} /> Add images</span>
          </button>

          {error && <div className="images-pdf-alert error"><X size={17} />{error}</div>}
          {success && <div className="images-pdf-alert success"><CheckCircle2 size={17} />{success}</div>}

          {items.length > 0 ? (
            <div className="images-pdf-list">
              <div className="images-pdf-list-head">
                <span>Selected images ({items.length})</span>
                <span>{formatBytes(totalSize)} total</span>
              </div>
              {items.map((item, index) => (
                <article className="images-pdf-item" key={item.id}>
                  <img src={item.previewUrl} alt={item.name} />
                  <div className="images-pdf-item-info">
                    <strong title={item.name}>{item.name}</strong>
                    <span>{item.width} × {item.height} · {formatBytes(item.size)}</span>
                  </div>
                  <div className="images-pdf-item-actions">
                    <button title="Move up" aria-label="Move image up" disabled={index === 0 || busy} onClick={() => moveImage(index, -1)}><ArrowUp size={17} /></button>
                    <button title="Move down" aria-label="Move image down" disabled={index === items.length - 1 || busy} onClick={() => moveImage(index, 1)}><ArrowDown size={17} /></button>
                    <button title="Remove image" aria-label={`Remove ${item.name}`} disabled={busy} onClick={() => removeImage(item.id)}><Trash2 size={17} /></button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="images-pdf-empty">
              <FilePlus2 size={25} />
              <strong>No images added yet</strong>
              <span>Your selected images will appear here.</span>
            </div>
          )}

          <div className="images-pdf-settings">
            <h3>PDF page settings</h3>
            <div className="images-pdf-setting-grid">
              <label>
                <span>Page size</span>
                <select value={pageSize} onChange={(event) => setPageSize(event.target.value)} disabled={busy}>
                  <option value="fit">Fit to image</option>
                  <option value="A4">A4</option>
                  <option value="Letter">US Letter</option>
                  <option value="Legal">Legal</option>
                </select>
              </label>
              <label>
                <span>Orientation</span>
                <select value={orientation} onChange={(event) => setOrientation(event.target.value)} disabled={busy || pageSize === 'fit'}>
                  <option value="portrait">Portrait</option>
                  <option value="landscape">Landscape</option>
                </select>
              </label>
              <label>
                <span>Image quality</span>
                <select value={quality} onChange={(event) => setQuality(event.target.value)} disabled={busy}>
                  <option value="high">High quality</option>
                  <option value="medium">Balanced</option>
                  <option value="small">Smaller PDF</option>
                </select>
              </label>
            </div>
          </div>

          {busy && (
            <div className="images-pdf-progress">
              <div><span>Creating your PDF...</span><strong>{progress}%</strong></div>
              <div className="images-pdf-progress-track"><span style={{ width: `${progress}%` }} /></div>
            </div>
          )}

          <div className="images-pdf-footer">
            <div><strong>{items.length} images selected</strong><small>{items.length ? `${items.length} PDF page${items.length === 1 ? '' : 's'} will be created` : 'Add at least one image to continue'}</small></div>
            <button onClick={createPDF} disabled={!items.length || busy}>
              {busy ? <><LoaderCircle className="images-pdf-spin" size={18} /> Creating...</> : <><FilePlus2 size={18} /> Create PDF</>}
            </button>
          </div>

          {outputUrl && (
            <div className="images-pdf-result">
              <div><CheckCircle2 size={22} /><span><strong>Your PDF is ready</strong><small>{formatBytes(outputSize)} · {items.length} pages</small></span></div>
              <button onClick={downloadPDF}><Download size={17} /> Download PDF</button>
            </div>
          )}
        </section>

        <p className="images-pdf-note">Each image becomes one PDF page. Large or high-resolution images may take longer to process.</p>
      </div>
    </main>
  )
}
