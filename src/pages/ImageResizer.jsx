
import { useEffect, useRef, useState } from 'react'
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

function ImageResizer() {
  const fileInputRef = useRef(null)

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

  useEffect(() => {
    return () => {
      images.forEach((image) => {
        URL.revokeObjectURL(image.preview)
      })

      resizedImages.forEach((image) => {
        URL.revokeObjectURL(image.url)
      })
    }
  }, [])

  const handleFiles = (event) => {
    const files = Array.from(event.target.files || [])

    const validFiles = files.filter((file) =>
      file.type.startsWith('image/')
    )

    if (validFiles.length !== files.length) {
      setError('Some files were skipped because they are not images.')
    } else {
      setError('')
    }

    const newImages = validFiles.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random()}`,
      file,
      name: file.name,
      preview: URL.createObjectURL(file),
    }))

    setImages((previous) => {
      const updated = [...previous, ...newImages]

      if (!selectedId && newImages.length > 0) {
        const firstFile = newImages[0]
        const image = new window.Image()

        image.onload = () => {
          setWidth(image.naturalWidth)
          setHeight(image.naturalHeight)
          setOriginalRatio(image.naturalWidth / image.naturalHeight)
          setSelectedId(firstFile.id)
        }

        image.src = firstFile.preview
      }

      return updated
    })

    setResizedImages([])
    setSuccess('')
    event.target.value = ''
  }

  const selectImage = (image) => {
    setSelectedId(image.id)
    setError('')
    setSuccess('')
    setResizedImages([])

    const preview = new window.Image()

    preview.onload = () => {
      setWidth(preview.naturalWidth)
      setHeight(preview.naturalHeight)
      setOriginalRatio(preview.naturalWidth / preview.naturalHeight)
    }

    preview.src = image.preview
  }

  const removeImage = (id) => {
    setImages((previous) => {
      const removed = previous.find((image) => image.id === id)

      if (removed) {
        URL.revokeObjectURL(removed.preview)
      }

      const updated = previous.filter((image) => image.id !== id)

      if (id === selectedId) {
        const next = updated[0]

        if (next) {
          setSelectedId(next.id)

          const preview = new window.Image()

          preview.onload = () => {
            setWidth(preview.naturalWidth)
            setHeight(preview.naturalHeight)
            setOriginalRatio(
              preview.naturalWidth / preview.naturalHeight
            )
          }

          preview.src = next.preview
        } else {
          setSelectedId(null)
        }
      }

      return updated
    })

    setResizedImages([])
    setSuccess('')
  }

  const clearAll = () => {
    images.forEach((image) => URL.revokeObjectURL(image.preview))
    resizedImages.forEach((image) => URL.revokeObjectURL(image.url))

    setImages([])
    setSelectedId(null)
    setResizedImages([])
    setError('')
    setSuccess('')
  }

  const updateWidth = (value) => {
    const newWidth = Math.max(
      1,
      Math.min(MAX_DIMENSION, Number(value) || 1)
    )

    setWidth(newWidth)

    if (aspectLocked) {
      setHeight(
        Math.max(
          1,
          Math.min(MAX_DIMENSION, Math.round(newWidth / originalRatio))
        )
      )
    }

    setResizedImages([])
    setSuccess('')
  }

  const updateHeight = (value) => {
    const newHeight = Math.max(
      1,
      Math.min(MAX_DIMENSION, Number(value) || 1)
    )

    setHeight(newHeight)

    if (aspectLocked) {
      setWidth(
        Math.max(
          1,
          Math.min(MAX_DIMENSION, Math.round(newHeight * originalRatio))
        )
      )
    }

    setResizedImages([])
    setSuccess('')
  }

  const applyPreset = (preset) => {
    setWidth(preset.width)
    setHeight(preset.height)
    setAspectLocked(false)
    setResizedImages([])
    setSuccess('')
  }

  const loadImage = (file) => {
    return new Promise((resolve, reject) => {
      const image = new window.Image()
      const url = URL.createObjectURL(file)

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

  const resizeSingleImage = async (imageItem) => {
    const image = await loadImage(imageItem.file)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      throw new Error('Your browser could not process this image.')
    }

    // White background prevents transparent pixels becoming black in JPG.
    if (format === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, width, height)
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'

    // Fit image into selected dimensions without stretching.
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

    const extension =
      format === 'image/jpeg'
        ? 'jpg'
        : format === 'image/webp'
          ? 'webp'
          : 'png'

    const originalName = imageItem.name.replace(/\.[^/.]+$/, '')

    return {
      id: imageItem.id,
      name: `${originalName}-resized.${extension}`,
      url: URL.createObjectURL(blob),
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
      setError('Please enter valid dimensions between 1 and 12000 pixels.')
      return
    }

    setLoading(true)
    setError('')
    setSuccess('')

    // Remove previous generated preview URLs.
    resizedImages.forEach((image) => URL.revokeObjectURL(image.url))
    setResizedImages([])

    try {
      const results = []

      for (const image of images) {
        const result = await resizeSingleImage(image)
        results.push(result)
      }

      setResizedImages(results)
      setSuccess(
        `Successfully resized ${results.length} image(s).`
      )
    } catch (err) {
      console.error('Image resize error:', err)

      resizedImages.forEach((image) => URL.revokeObjectURL(image.url))

      setError(
        err.message || 'Something went wrong while resizing your images.'
      )
    } finally {
      setLoading(false)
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
      setTimeout(() => downloadImage(image), index * 250)
    })
  }

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`
    }
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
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
            <small>You can select multiple images</small>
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

                    <Settings2 size={21} color="#8978a9" />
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
                        <span>Original: {selectedImage.name}</span>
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
                            onChange={(event) =>
                              updateWidth(event.target.value)
                            }
                          />
                        </div>

                        <button
                          className={`resizer-lock ${
                            aspectLocked ? 'locked' : ''
                          }`}
                          onClick={() => setAspectLocked(!aspectLocked)}
                          type="button"
                          title="Toggle aspect ratio"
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
                            onChange={(event) =>
                              updateHeight(event.target.value)
                            }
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
                        setResizedImages([])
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
                          <label htmlFor="resize-quality">
                            Image quality
                          </label>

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
                            setResizedImages([])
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
                          <LoaderCircle
                            size={19}
                            className="resizer-spinner"
                          />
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
                    <div className="resizer-message error">
                      <AlertCircle size={19} />
                      {error}
                    </div>
                  )}

                  {success && (
                    <div className="resizer-message success">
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
                          <div
                            className="resizer-result"
                            key={image.id}
                          >
                            <img src={image.url} alt={image.name} />

                            <strong title={image.name}>
                              {image.name}
                            </strong>

                            <span>
                              {width} × {height} px
                            </span>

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
