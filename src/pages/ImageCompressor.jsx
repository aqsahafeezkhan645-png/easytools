
import { useEffect, useState } from 'react'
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
} from 'lucide-react'
import './ImageCompressor.css'

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function ImageCompressor() {
  const [originalFile, setOriginalFile] = useState(null)
  const [compressedFile, setCompressedFile] = useState(null)
  const [quality, setQuality] = useState(75)
  const [isCompressing, setIsCompressing] = useState(false)
  const [error, setError] = useState('')
  const [originalPreview, setOriginalPreview] = useState('')
  const [compressedPreview, setCompressedPreview] = useState('')

  useEffect(() => {
    if (!originalFile) {
      setOriginalPreview('')
      return
    }

    const url = URL.createObjectURL(originalFile)
    setOriginalPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [originalFile])

  useEffect(() => {
    if (!compressedFile) {
      setCompressedPreview('')
      return
    }

    const url = URL.createObjectURL(compressedFile)
    setCompressedPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [compressedFile])

  const handleFile = (file) => {
    setError('')
    setCompressedFile(null)

    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.')
      return
    }

    setOriginalFile(file)
  }

  const handleInputChange = (event) => {
    handleFile(event.target.files?.[0])
    event.target.value = ''
  }

  const handleCompress = async () => {
    if (!originalFile) return

    setIsCompressing(true)
    setError('')
    setCompressedFile(null)

    try {
      const options = {
        maxSizeMB: 10,
        maxWidthOrHeight: 2560,
        initialQuality: quality / 100,
        useWebWorker: true,
      }

      const result = await imageCompression(originalFile, options)
      setCompressedFile(result)
    } catch (err) {
      console.error(err)
      setError('Compression failed. Please try another image.')
    } finally {
      setIsCompressing(false)
    }
  }

  const handleDownload = () => {
    if (!compressedFile) return

    const url = URL.createObjectURL(compressedFile)
    const link = document.createElement('a')

    const extension = compressedFile.type.split('/')[1] || 'jpg'
    const originalName = originalFile.name.replace(/\.[^/.]+$/, '')

    link.href = url
    link.download = `${originalName}-compressed.${extension}`
    link.click()

    URL.revokeObjectURL(url)
  }

  const handleReset = () => {
    setOriginalFile(null)
    setCompressedFile(null)
    setError('')
    setQuality(75)
  }

  const savedPercentage = compressedFile && originalFile
    ? Math.max(
        0,
        ((originalFile.size - compressedFile.size) / originalFile.size) * 100
      )
    : 0

  return (
    <div className="compressor-page">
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
        <div className="compressor-intro">
          <span className="compressor-eyebrow">
            IMAGE TOOLS
          </span>

          <h1>Image Compressor</h1>

          <p>
            Make your images smaller while keeping the quality you need.
            Simple, quick and private.
          </p>

          <div className="compressor-privacy">
            <ShieldCheck size={16} />
            Your image is processed locally in your browser.
          </div>
        </div>

        {!originalFile ? (
          <label className="upload-box">
            <input
              type="file"
              accept="image/*"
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

            <small>Supported formats depend on your browser.</small>
          </label>
        ) : (
          <section className="compressor-workspace">
            <div className="workspace-heading">
              <div>
                <span className="workspace-label">YOUR IMAGE</span>
                <h2>Compression settings</h2>
              </div>

              <button className="reset-button" onClick={handleReset}>
                <X size={16} />
                Remove image
              </button>
            </div>

            <div className="image-information">
              <img src={originalPreview} alt="Original image preview" />

              <div className="image-details">
                <strong>{originalFile.name}</strong>
                <span>{formatSize(originalFile.size)}</span>
                <span>{originalFile.type || 'Unknown format'}</span>
              </div>
            </div>

            <div className="quality-setting">
              <div className="quality-heading">
                <label htmlFor="quality">Compression quality</label>
                <strong>{quality}%</strong>
              </div>

              <input
                id="quality"
                type="range"
                min="10"
                max="100"
                step="5"
                value={quality}
                onChange={(event) => {
                  setQuality(Number(event.target.value))
                  setCompressedFile(null)
                }}
              />

              <div className="quality-labels">
                <span>Smaller file</span>
                <span>Higher quality</span>
              </div>
            </div>

            <button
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

            {error && (
              <div className="compressor-error">
                {error}
              </div>
            )}

            {compressedFile && (
              <div className="compression-result">
                <div className="result-heading">
                  <CheckCircle2 size={20} />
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
                    <strong>
                      {savedPercentage >= 0
                        ? `${savedPercentage.toFixed(1)}% smaller`
                        : `${Math.abs(savedPercentage).toFixed(1)}% larger`}
                    </strong>
                  </div>
                </div>

                <button
                  className="download-button"
                  onClick={handleDownload}
                >
                  <Download size={18} />
                  Download compressed image
                </button>

                {compressedFile.size > originalFile.size && (
                  <p className="result-note">
                    This image became larger after compression. Try a lower
                    quality setting or keep your original file.
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {error && !originalFile && (
          <p className="compressor-error">{error}</p>
        )}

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
