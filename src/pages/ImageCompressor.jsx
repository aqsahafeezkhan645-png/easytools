
import { useEffect, useRef, useState } from 'react'
import imageCompression from 'browser-image-compression'
import {
  ArrowLeft,
  Download,
  Image as ImageIcon,
  Upload,
  X,
  RefreshCw,
  ShieldCheck,
  CheckCircle2,
  FileImage,
  Sparkles,
} from 'lucide-react'
import './ImageCompressor.css'

const MAX_FILE_SIZE = 50 * 1024 * 1024
const MAX_IMAGE_DIMENSION = 2560

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function ImageCompressor() {
  const [originalFile, setOriginalFile] = useState(null)
  const [compressedFile, setCompressedFile] = useState(null)
  const [quality, setQuality] = useState(75)
  const [maxDimension, setMaxDimension] = useState(2560)
  const [isCompressing, setIsCompressing] = useState(false)
  const [error, setError] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [originalPreview, setOriginalPreview] = useState('')
  const [compressedPreview, setCompressedPreview] = useState('')

  const inputRef = useRef(null)
  const jobRef = useRef(0)

  // Original image preview
  useEffect(() => {
    if (!originalFile) {
      setOriginalPreview('')
      return
    }

    const url = URL.createObjectURL(originalFile)
    setOriginalPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [originalFile])

  // Compressed image preview
  useEffect(() => {
    if (!compressedFile) {
      setCompressedPreview('')
      return
    }

    const url = URL.createObjectURL(compressedFile)
    setCompressedPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [compressedFile])

  // Prevent old compression jobs from updating the component.
  useEffect(() => {
    return () => {
      jobRef.current += 1
    }
  }, [])

  const handleFile = (file) => {
    if (!file) return

    setError('')
    setCompressedFile(null)

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Image is too large. Please select an image under 50 MB.')
      return
    }

    if (file.size === 0) {
      setError('This image file is empty. Please select another image.')
      return
    }

    // Ignore an outdated compression result.
    jobRef.current += 1
    setIsCompressing(false)
    setOriginalFile(file)
  }

  const handleInputChange = (event) => {
    handleFile(event.target.files?.[0])
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    handleFile(event.dataTransfer.files?.[0])
  }

  const handleCompress = async () => {
    if (!originalFile || isCompressing) return

    const currentJob = ++jobRef.current

    setIsCompressing(true)
    setError('')
    setCompressedFile(null)

    try {
      const options = {
        maxSizeMB: 10,
        maxWidthOrHeight: maxDimension,
        initialQuality: quality / 100,
        useWebWorker: true,
        fileType: originalFile.type,
      }

      const result = await imageCompression(originalFile, options)

      // Do not display a result from an older job.
      if (currentJob !== jobRef.current) return

      setCompressedFile(result)
    } catch (err) {
      if (currentJob !== jobRef.current) return

      console.error('Image compression error:', err)
      setError(
        'Compression failed. Try another image or use a lower image dimension.'
      )
    } finally {
      if (currentJob === jobRef.current) {
        setIsCompressing(false)
      }
    }
  }

  const handleDownload = () => {
    if (!compressedFile || !originalFile) return

    const url = URL.createObjectURL(compressedFile)
    const link = document.createElement('a')

    const extension =
      compressedFile.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg'

    const originalName = originalFile.name.replace(/\.[^/.]+$/, '')

    link.href = url
    link.download = `${originalName}-compressed.${extension}`

    document.body.appendChild(link)
    link.click()
    link.remove()

    // Give the browser time to start the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleReset = () => {
    jobRef.current += 1

    setOriginalFile(null)
    setCompressedFile(null)
    setError('')
    setQuality(75)
    setMaxDimension(2560)
    setIsCompressing(false)
    setIsDragging(false)

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const savedPercentage =
    compressedFile && originalFile && originalFile.size > 0
      ? ((originalFile.size - compressedFile.size) / originalFile.size) * 100
      : 0

  const hasSavedSpace = savedPercentage >= 0

  return (
    <div className="compressor-page">

      {/* Header */}
      <header className="compressor-header">
        <a href="/" className="compressor-brand">
          <span className="compressor-brand-icon">
            <ImageIcon size={19} />
          </span>
          easytools<span>.</span>
        </a>

        <a href="/" className="back-home">
          <ArrowLeft size={16} />
          Back to home
        </a>
      </header>

      <main className="compressor-main">

        {/* Introduction */}
        <div className="compressor-intro">
          <span className="compressor-eyebrow">
            IMAGE TOOLS
          </span>

          <div className="compressor-title-icon">
            <Sparkles size={19} />
          </div>

          <h1>Image Compressor</h1>

          <p>
            Reduce image size without unnecessary quality loss.
            Fast, simple and private.
          </p>

          <div className="compressor-privacy">
            <ShieldCheck size={16} />
            Your images stay on your device.
          </div>
        </div>

        {/* Upload area */}
        {!originalFile ? (
          <label
            className={`upload-box ${isDragging ? 'drag-active' : ''}`}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif"
              onChange={handleInputChange}
              hidden
            />

            <span className="upload-icon">
              <Upload size={27} />
            </span>

            <strong>Drop your image here</strong>

            <span className="upload-description">
              Or click to browse files from your device
            </span>

            <span className="upload-button">
              Choose an image
            </span>

            <small>
              Maximum file size: 50 MB
            </small>
          </label>
        ) : (

          /* Workspace */
          <section className="compressor-workspace">

            <div className="workspace-heading">
              <div>
                <span className="workspace-label">
                  YOUR IMAGE
                </span>
                <h2>Compression settings</h2>
              </div>

              <button
                type="button"
                className="reset-button"
                onClick={handleReset}
                disabled={isCompressing}
              >
                <X size={16} />
                Remove image
              </button>
            </div>

            {/* Original file */}
            <div className="image-information">
              <img
                src={originalPreview}
                alt="Original image preview"
              />

              <div className="image-details">
                <strong title={originalFile.name}>
                  {originalFile.name}
                </strong>
                <span>{formatSize(originalFile.size)}</span>
                <span>{originalFile.type || 'Unknown format'}</span>
              </div>
            </div>

            {/* Quality setting */}
            <div className="quality-setting">

              <div className="quality-heading">
                <label htmlFor="quality">
                  Compression quality
                </label>
                <strong>{quality}%</strong>
              </div>

              <input
                id="quality"
                type="range"
                min="10"
                max="100"
                step="5"
                value={quality}
                disabled={isCompressing}
                onChange={(event) => {
                  setQuality(Number(event.target.value))
                  setCompressedFile(null)
                  setError('')
                }}
              />

              <div className="quality-labels">
                <span>Smaller file</span>
                <span>Higher quality</span>
              </div>

            </div>

            {/* Dimension setting */}
            <div className="dimension-setting">
              <label htmlFor="image-dimension">
                Maximum image dimension
              </label>

              <select
                id="image-dimension"
                value={maxDimension}
                disabled={isCompressing}
                onChange={(event) => {
                  setMaxDimension(Number(event.target.value))
                  setCompressedFile(null)
                  setError('')
                }}
              >
                <option value="1280">1280 px — Smaller image</option>
                <option value="1920">1920 px — Balanced</option>
                <option value="2560">2560 px — High resolution</option>
                <option value="3840">3840 px — Very high resolution</option>
              </select>
            </div>

            {/* Compress button */}
            <button
              type="button"
              className="compress-button"
              onClick={handleCompress}
              disabled={isCompressing}
            >
              {isCompressing ? (
                <>
                  <RefreshCw className="spin-icon" size={18} />
                  Compressing image...
                </>
              ) : (
                <>
                  <ImageIcon size={18} />
                  Compress image
                </>
              )}
            </button>

            {isCompressing && (
              <p className="compressing-note">
                Please keep this page open while your image is being processed.
              </p>
            )}

            {error && (
              <div className="compressor-error" role="alert">
                {error}
              </div>
            )}

            {/* Result */}
            {compressedFile && (
              <div className="compression-result">

                <div className="result-heading">
                  <CheckCircle2 size={21} />
                  <div>
                    <strong>Compression complete!</strong>
                    <span>Your compressed image is ready.</span>
                  </div>
                </div>

                <div className="result-preview">
                  <img
                    src={compressedPreview}
                    alt="Compressed image preview"
                  />
                </div>

                <div className="result-stats">

                  <div>
                    <span>Original size</span>
                    <strong>{formatSize(originalFile.size)}</strong>
                  </div>

                  <div>
                    <span>New size</span>
                    <strong>{formatSize(compressedFile.size)}</strong>
                  </div>

                  <div>
                    <span>Size change</span>
                    <strong className={hasSavedSpace ? 'saved-value' : 'larger-value'}>
                      {hasSavedSpace
                        ? `${savedPercentage.toFixed(1)}% smaller`
                        : `${Math.abs(savedPercentage).toFixed(1)}% larger`}
                    </strong>
                  </div>

                </div>

                {hasSavedSpace && savedPercentage > 0 && (
                  <div className="saved-banner">
                    <CheckCircle2 size={16} />
                    You saved {formatSize(originalFile.size - compressedFile.size)}!
                  </div>
                )}

                <button
                  type="button"
                  className="download-button"
                  onClick={handleDownload}
                >
                  <Download size={18} />
                  Download compressed image
                </button>

                {compressedFile.size > originalFile.size && (
                  <p className="result-note">
                    This image became larger after compression. Try a lower
                    quality setting or a smaller maximum dimension.
                  </p>
                )}

                <button
                  type="button"
                  className="compress-another-button"
                  onClick={handleReset}
                >
                  <RefreshCw size={15} />
                  Compress another image
                </button>

              </div>
            )}

          </section>
        )}

        {error && !originalFile && (
          <p className="compressor-error" role="alert">
            {error}
          </p>
        )}

        {/* Footer */}
        <div className="compressor-footnote">
          <ShieldCheck size={16} />
          Images are processed on your device. EasyTools does not upload
          them to a server.
        </div>

      </main>
    </div>
  )
}

export default ImageCompressor
