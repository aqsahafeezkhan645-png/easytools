
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  X,
  Download,
  RefreshCw,
  Lock,
  Unlock,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
  Trash2,
  Maximize2,
  Settings2,
} from 'lucide-react'
import './ImageResizer.css'

const PRESETS = [
  { label: 'Instagram Post', width: 1080, height: 1080 },
  { label: 'Instagram Story', width: 1080, height: 1920 },
  { label: 'Profile Picture', width: 500, height: 500 },
  { label: 'HD Landscape', width: 1920, height: 1080 },
  { label: 'HD Portrait', width: 1080, height: 1920 },
  { label: 'Thumbnail', width: 1280, height: 720 },
]

const MAX_DIMENSION = 12000
const MAX_FILE_SIZE = 50 * 1024 * 1024
const MAX_FILES = 30

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new window.Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve(image)
    }

    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(`Could not open ${file.name}.`))
    }

    image.src = url
  })
}

function ImageResizer() {
  const fileInputRef = useRef(null)
  const jobRef = useRef(0)
  const imagesRef = useRef([])
  const resizedRef = useRef([])

  const [images, setImages] = useState([])
  const [selectedId, setSelectedId] = useState(null)

  const [width, setWidth] = useState(1080)
  const [height, setHeight] = useState(1080)
  const [aspectLocked, setAspectLocked] = useState(true)
  const [originalRatio, setOriginalRatio] = useState(1)

  const [format, setFormat] = useState('image/jpeg')
  const [quality, setQuality] = useState(90)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [resizedImages, setResizedImages] = useState([])

  const selectedImage = images.find((image) => image.id === selectedId)

  const updateImages = useCallback((next) => {
    imagesRef.current = next
    setImages(next)
  }, [])

  const updateResults = useCallback((next) => {
    resizedRef.current = next
    setResizedImages(next)
  }, [])

  const clearResults = useCallback(() => {
    resizedRef.current.forEach((image) => URL.revokeObjectURL(image.url))
    updateResults([])
  }, [updateResults])

  useEffect(() => {
    return () => {
      jobRef.current += 1
      imagesRef.current.forEach((image) => URL.revokeObjectURL(image.preview))
      resizedRef.current.forEach((image) => URL.revokeObjectURL(image.url))
    }
  }, [])

  const clearMessages = () => {
    setError('')
    setSuccess('')
  }

  const setDimensionsFromImage = async (imageItem) => {
    try {
      const loaded = await loadImage(imageItem.file)
      setWidth(loaded.naturalWidth)
      setHeight(loaded.naturalHeight)
      setOriginalRatio(loaded.naturalWidth / loaded.naturalHeight)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleFiles = (event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''

    if (!files.length) return

    const validFiles = files.filter(
      (file) =>
        file.type.startsWith('image/') &&
        file.size <= MAX_FILE_SIZE
    )

    const rejected = files.length - validFiles.length
    const availableSlots = Math.max(0, MAX_FILES - imagesRef.current.length)
    const acceptedFiles = validFiles.slice(0, availableSlots)

    if (rejected > 0) {
      setError('Some files were skipped. Only supported images up to 50 MB are accepted.')
    } else if (acceptedFiles.length < validFiles.length) {
      setError(`You can upload a maximum of ${MAX_FILES} images at a time.`)
    } else {
      setError('')
    }

    if (!acceptedFiles.length) return

    const newImages = acceptedFiles.map((file) => ({
      id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      file,
      name: file.name,
      preview: URL.createObjectURL(file),
    }))

    const updated = [...imagesRef.current, ...newImages]
    updateImages(updated)

    clearResults()
    setSuccess('')

    if (!selectedId) {
      setSelectedId(newImages[0].id)
      setDimensionsFromImage(newImages[0])
    }
  }

  const selectImage = async (image) => {
    jobRef.current += 1
    setLoading(false)
    setSelectedId(image.id)
    clearMessages()
    clearResults()
    await setDimensionsFromImage(image)
  }

  const removeImage = (id) => {
    const removed = imagesRef.current.find((image) => image.id === id)
    const updated = imagesRef.current.filter((image) => image.id !== id)

    if (removed) URL.revokeObjectURL(removed.preview)

    updateImages(updated)
    clearResults()
    clearMessages()

    if (id === selectedId) {
      const next = updated[0]

      if (next) {
        setSelectedId(next.id)
        setDimensionsFromImage(next)
      } else {
        setSelectedId(null)
        setWidth(1080)
        setHeight(1080)
        setOriginalRatio(1)
      }
    }
  }

  const clearAll = () => {
    jobRef.current += 1
    imagesRef.current.forEach((image) => URL.revokeObjectURL(image.preview))
    clearResults()

    updateImages([])
    setSelectedId(null)
    setWidth(1080)
    setHeight(1080)
    setOriginalRatio(1)
    setLoading(false)
    clearMessages()
  }

  const updateWidth = (value) => {
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 1) return

    const newWidth = Math.min(MAX_DIMENSION, Math.round(parsed))
    setWidth(newWidth)

    if (aspectLocked) {
      setHeight(
        Math.min(MAX_DIMENSION, Math.max(1, Math.round(newWidth / originalRatio)))
      )
    }

    clearResults()
    setSuccess('')
  }

  const updateHeight = (value) => {
    const parsed = Number(value)
    if (!Number.isFinite(parsed) || parsed < 1) return

    const newHeight = Math.min(MAX_DIMENSION, Math.round(parsed))
    setHeight(newHeight)

    if (aspectLocked) {
      setWidth(
        Math.min(MAX_DIMENSION, Math.max(1, Math.round(newHeight * originalRatio)))
      )
    }

    clearResults()
    setSuccess('')
  }

  const applyPreset = (preset) => {
    setWidth(preset.width)
    setHeight(preset.height)
    setAspectLocked(false)
    clearResults()
    setSuccess('')
  }

  const resizeSingleImage = async (imageItem, jobId) => {
    const image = await loadImage(imageItem.file)

    if (jobRef.current !== jobId) return null

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Your browser could not process this image.')
    }

    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, width, height)
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    // Fit without stretching. Empty space is centered.
    const scale = Math.min(
      width / image.naturalWidth,
      height / image.naturalHeight
    )

    const drawWidth = image.naturalWidth * scale
    const drawHeight = image.naturalHeight * scale

    const x = (width - drawWidth) / 2
    const y = (height - drawHeight) / 2

    context.drawImage(image, x, y, drawWidth, drawHeight)

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => {
          if (result) resolve(result)
          else reject(new Error(`Could not export ${imageItem.name}.`))
        },
        format,
        format === 'image/png' ? undefined : quality / 100
      )
    })

    if (jobRef.current !== jobId) return null

    const extension =
      format === 'image/jpeg'
        ? 'jpg'
        : format === 'image/webp'
          ? 'webp'
          : 'png'

    const originalName = imageItem.name.replace(/\.[^/.]+$/, '')
    const url = URL.createObjectURL(blob)

    return {
      id: imageItem.id,
      name: `${originalName}-resized.${extension}`,
      url,
      blob,
      size: blob.size,
    }
  }

  const resizeImages = async () => {
    if (!images.length) {
      setError('Please upload at least one image.')
      return
    }

    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width < 1 ||
      height < 1 ||
      width > MAX_DIMENSION ||
      height > MAX_DIMENSION
    ) {
      setError('Please enter dimensions between 1 and 12000 pixels.')
      return
    }

    const jobId = ++jobRef.current
    setLoading(true)
    clearMessages()
    clearResults()

    const results = []

    try {
      for (const image of images) {
        if (jobRef.current !== jobId) break

        const result = await resizeSingleImage(image, jobId)

        if (result) results.push(result)
      }

      if (jobRef.current !== jobId) {
        results.forEach((image) => URL.revokeObjectURL(image.url))
        return
      }

      updateResults(results)

      if (results.length) {
        setSuccess(`Successfully resized ${results.length} image(s).`)
      }
    } catch (err) {
      results.forEach((image) => URL.revokeObjectURL(image.url))
      setError(err.message || 'Something went wrong while resizing images.')
    } finally {
      if (jobRef.current === jobId) {
        setLoading(false)
      }
    }
  }

  const downloadImage = (image) => {
    const link = document.createElement('a')
    link.href = image.url
    link.download = image.name
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const downloadAll = () => {
    resizedImages.forEach((image, index) => {
      setTimeout(() => downloadImage(image), index * 300)
    })
  }

  const getFormatLabel = () => {
    if (format === 'image/jpeg') return 'JPG'
    if (format === 'image/png') return 'PNG'
    return 'WebP'
  }

  return (
    <div className="image-resizer-page">
      <div className="image-resizer-container">

        <button
          className="resizer-back"
          onClick={() => {
            window.location.href = '/'
          }}
          type="button"
        >
          <ArrowLeft size={18} />
          Back to tools
        </button>

        <div className="resizer-heading">
          <div className="resizer-heading-icon">
            <Maximize2 size={27} />
          </div>

          <span className="resizer-kicker">IMAGE TOOLS</span>
          <h1>Image Resizer</h1>

          <p>
            Resize images to any dimension you need.
            Simple, quick and private.
          </p>
        </div>

        <div className="resizer-card">

          <div className="resizer-section-heading">
            <div>
              <h2>Upload your images</h2>
              <p>Select one or multiple images from your device.</p>
            </div>

            <span className="resizer-count">
              {images.length} images
            </span>
          </div>

          <button
            className="resizer-upload"
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            <div className="resizer-upload-icon">
              <Upload size={25} />
            </div>

            <strong>Choose images</strong>
            <span>JPG, PNG, WebP and other browser-supported formats</span>
            <small>Up to {MAX_FILES} images · Maximum 50 MB each</small>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={handleFiles}
          />

          {images.length > 0 && (
            <>
              <div className="resizer-image-list">
                <div className="resizer-section-heading">
                  <div>
                    <h2>Your images</h2>
                    <p>Select an image to view its original dimensions.</p>
                  </div>

                  <button
                    className="resizer-clear"
                    onClick={clearAll}
                    type="button"
                  >
                    <Trash2 size={15} />
                    Clear all
                  </button>
                </div>

                <div className="resizer-thumbnails">
                  {images.map((image) => (
                    <button
                      type="button"
                      key={image.id}
                      className={`resizer-thumbnail ${
                        selectedId === image.id ? 'selected' : ''
                      }`}
                      onClick={() => selectImage(image)}
                    >
                      <img src={image.preview} alt={image.name} />
                      <span title={image.name}>{image.name}</span>

                      <span
                        className="resizer-remove"
                        onClick={(event) => {
                          event.stopPropagation()
                          removeImage(image.id)
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`Remove ${image.name}`}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            event.stopPropagation()
                            removeImage(image.id)
                          }
                        }}
                      >
                        <X size={14} />
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {selectedImage && (
                <>
                  <div className="resizer-divider" />

                  <div className="resizer-section-heading">
                    <div>
                      <h2>Resize settings</h2>
                      <p>Set the output dimensions and format.</p>
                    </div>

                    <Settings2 size={21} color="#4B281A" />
                  </div>

                  <div className="resizer-workspace">

                    <div className="resizer-preview">
                      <img
                        src={selectedImage.preview}
                        alt="Selected original image"
                      />

                      <span>Original preview</span>
                    </div>

                    <div className="resizer-settings">

                      <div className="resizer-original-info">
                        <ImageIcon size={17} />
                        <span>
                          {selectedImage.name} · {formatSize(selectedImage.file.size)}
                        </span>
                      </div>

                      <div className="resizer-dimensions">
                        <div>
                          <label htmlFor="resize-width">Width (px)</label>
                          <input
                            id="resize-width"
                            type="number"
                            min="1"
                            max={MAX_DIMENSION}
                            value={width}
                            onChange={(event) => updateWidth(event.target.value)}
                          />
                        </div>

                        <button
                          className={`resizer-lock ${
                            aspectLocked ? 'locked' : ''
                          }`}
                          onClick={() => setAspectLocked((value) => !value)}
                          type="button"
                          title="Toggle aspect ratio"
                          aria-label="Toggle aspect ratio lock"
                        >
                          {aspectLocked ? (
                            <Lock size={18} />
                          ) : (
                            <Unlock size={18} />
                          )}
                        </button>

                        <div>
                          <label htmlFor="resize-height">Height (px)</label>
                          <input
                            id="resize-height"
                            type="number"
                            min="1"
                            max={MAX_DIMENSION}
                            value={height}
                            onChange={(event) => updateHeight(event.target.value)}
                          />
                        </div>
                      </div>

                      <p className="resizer-lock-note">
                        {aspectLocked
                          ? 'Aspect ratio locked. Changing one dimension updates the other.'
                          : 'Aspect ratio unlocked. You can change both dimensions independently.'}
                      </p>

                      <div className="resizer-presets">
                        <label>Quick size presets</label>

                        <div className="resizer-preset-grid">
                          {PRESETS.map((preset) => (
                            <button
                              type="button"
                              key={preset.label}
                              onClick={() => applyPreset(preset)}
                            >
                              {preset.label}
                              <small>
                                {preset.width} × {preset.height}
                              </small>
                            </button>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>

                  <div className="resizer-divider" />

                  <div className="resizer-output">
                    <h2>Output settings</h2>

                    <label htmlFor="resize-format">Image format</label>

                    <select
                      id="resize-format"
                      value={format}
                      onChange={(event) => {
                        setFormat(event.target.value)
                        clearResults()
                        setSuccess('')
                      }}
                    >
                      <option value="image/jpeg">JPG</option>
                      <option value="image/png">PNG</option>
                      <option value="image/webp">WebP</option>
                    </select>

                    {format !== 'image/png' && (
                      <div className="resizer-quality">
                        <div>
                          <label htmlFor="resize-quality">Image quality</label>
                          <strong>{quality}%</strong>
                        </div>

                        <input
                          id="resize-quality"
                          type="range"
                          min="10"
                          max="100"
                          value={quality}
                          onChange={(event) => {
                            setQuality(Number(event.target.value))
                            clearResults()
                            setSuccess('')
                          }}
                        />

                        <div className="resizer-quality-labels">
                          <span>Smaller file</span>
                          <span>Better quality</span>
                        </div>
                      </div>
                    )}

                    <button
                      className="resizer-action"
                      onClick={resizeImages}
                      disabled={loading}
                      type="button"
                    >
                      {loading ? (
                        <>
                          <LoaderCircle size={19} className="resizer-spinner" />
                          Resizing images...
                        </>
                      ) : (
                        <>
                          <RefreshCw size={19} />
                          Resize {images.length} image
                          {images.length > 1 ? 's' : ''}
                        </>
                      )}
                    </button>
                  </div>

                  {error && (
                    <div className="resizer-message error" role="alert">
                      <AlertCircle size={19} />
                      {error}
                    </div>
                  )}

                  {success && (
                    <div className="resizer-message success" role="status">
                      <CheckCircle2 size={19} />
                      {success}
                    </div>
                  )}

                  {resizedImages.length > 0 && (
                    <div className="resizer-results">
                      <div className="resizer-section-heading">
                        <div>
                          <h2>Your resized images</h2>
                          <p>
                            Your {getFormatLabel()} images are ready to download.
                          </p>
                        </div>

                        <button
                          className="resizer-download-all"
                          onClick={downloadAll}
                          type="button"
                        >
                          <Download size={16} />
                          Download all
                        </button>
                      </div>

                      <div className="resizer-result-grid">
                        {resizedImages.map((image) => (
                          <div className="resizer-result" key={image.id}>
                            <img src={image.url} alt={image.name} />

                            <strong title={image.name}>{image.name}</strong>

                            <span>{width} × {height} px</span>
                            <span>{formatSize(image.size)}</span>

                            <button
                              onClick={() => downloadImage(image)}
                              type="button"
                            >
                              <Download size={16} />
                              Download
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </div>

        <div className="resizer-privacy">
          <div className="resizer-privacy-icon">
            <CheckCircle2 size={21} />
          </div>

          <div>
            <strong>Your privacy matters</strong>
            <p>
              Images are resized directly in your browser using Canvas.
              Your files are not uploaded to a server.
            </p>
          </div>
        </div>

        <p className="resizer-footer">
          EasyTools · Simple tools for everyday tasks
        </p>

      </div>
    </div>
  )
}

export default ImageResizer
