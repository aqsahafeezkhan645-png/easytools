
import { useCallback, useEffect, useRef, useState } from 'react'
import { FFmpeg } from '@ffmpeg/ffmpeg'

import {
  ArrowLeft,
  Download,
  Upload,
  Video,
  LoaderCircle,
  CheckCircle2,
  ShieldCheck,
  X,
  Lock,
  Unlock,
  Maximize2,
  RefreshCw,
  FileVideo,
  Zap,
} from 'lucide-react'

import './VideoResizer.css'

const MAX_FILE_SIZE = 200 * 1024 * 1024
const MAX_DIMENSION = 3840

const CORE_URL = '/ffmpeg/ffmpeg-core.js'
const WASM_URL = '/ffmpeg/ffmpeg-core.wasm'

const PRESETS = [
  { label: '4K', width: 3840, height: 2160 },
  { label: '1080p', width: 1920, height: 1080 },
  { label: '720p', width: 1280, height: 720 },
  { label: '480p', width: 854, height: 480 },
  { label: '360p', width: 640, height: 360 },
]

const FORMATS = [
  { value: 'mp4', label: 'MP4', detail: 'Best compatibility' },
  { value: 'webm', label: 'WebM', detail: 'Web-friendly format' },
  { value: 'mov', label: 'MOV', detail: 'Apple / editing format' },
]

const QUALITY = {
  high: { crf: '20', preset: 'ultrafast', audio: '160k' },
  balanced: { crf: '25', preset: 'ultrafast', audio: '128k' },
  small: { crf: '30', preset: 'ultrafast', audio: '96k' },
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function evenDimension(value) {
  const number = Math.max(2, Math.round(Number(value) || 2))
  return number % 2 === 0 ? number : number - 1
}

export default function VideoResizer() {
  const ffmpegRef = useRef(null)
  const enginePromiseRef = useRef(null)
  const inputRef = useRef(null)
  const sourceUrlRef = useRef('')
  const resultUrlRef = useRef('')
  const jobRef = useRef(0)

  const [file, setFile] = useState(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [resultUrl, setResultUrl] = useState('')
  const [resultSize, setResultSize] = useState(0)

  const [sourceWidth, setSourceWidth] = useState(0)
  const [sourceHeight, setSourceHeight] = useState(0)

  const [width, setWidth] = useState('1280')
  const [height, setHeight] = useState('720')
  const [keepRatio, setKeepRatio] = useState(true)

  const [selectedPreset, setSelectedPreset] = useState('720p')
  const [quality, setQuality] = useState('balanced')
  const [format, setFormat] = useState('mp4')

  const [loading, setLoading] = useState(false)
  const [engineReady, setEngineReady] = useState(false)
  const [engineLoading, setEngineLoading] = useState(false)

  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Clean up preview URLs when the page is removed.
  useEffect(() => {
    return () => {
      jobRef.current += 1

      if (sourceUrlRef.current) {
        URL.revokeObjectURL(sourceUrlRef.current)
      }

      if (resultUrlRef.current) {
        URL.revokeObjectURL(resultUrlRef.current)
      }
    }
  }, [])

  // Load FFmpeg once and reuse it.
  const loadEngine = useCallback(async () => {
    if (ffmpegRef.current) return ffmpegRef.current
    if (enginePromiseRef.current) return enginePromiseRef.current

    setEngineLoading(true)
    setStage('Loading video engine...')

    const promise = (async () => {
      const ffmpeg = new FFmpeg()

      ffmpeg.on('progress', ({ progress: amount }) => {
        if (Number.isFinite(amount)) {
          setProgress(
            Math.min(96, Math.max(1, Math.round(amount * 90)))
          )
        }
      })

      ffmpeg.on('log', ({ message: logMessage }) => {
        console.log('[Video Resizer]', logMessage)
      })

      try {
        const coreURL = new URL(CORE_URL, window.location.href).href
        const wasmURL = new URL(WASM_URL, window.location.href).href

        await ffmpeg.load({ coreURL, wasmURL })

        ffmpegRef.current = ffmpeg
        setEngineReady(true)

        return ffmpeg
      } catch (err) {
        ffmpeg.terminate()

        throw new Error(
          `Could not load FFmpeg. Check that ${CORE_URL} and ${WASM_URL} exist in public/ffmpeg/. ${err?.message || ''}`
        )
      }
    })()

    enginePromiseRef.current = promise

    try {
      return await promise
    } catch (err) {
      enginePromiseRef.current = null
      throw err
    } finally {
      setEngineLoading(false)
    }
  }, [])

  // Preload the engine when the tool opens.
  useEffect(() => {
    let cancelled = false

    loadEngine()
      .then(() => {
        if (!cancelled) setStage('Video engine ready')
      })
      .catch((err) => {
        console.warn('FFmpeg preload:', err)
        if (!cancelled) setStage('Engine will load when needed')
      })

    return () => {
      cancelled = true
    }
  }, [loadEngine])

  const clearResult = () => {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = ''
    }

    setResultUrl('')
    setResultSize(0)
    setMessage('')
  }

  const handleFile = (selectedFile) => {
    if (!selectedFile || loading) return

    setError('')
    setMessage('')

    if (!selectedFile.type.startsWith('video/')) {
      setError('Please choose a valid video file.')
      return
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError('Please choose a video smaller than 200 MB.')
      return
    }

    jobRef.current += 1

    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current)
    }

    clearResult()

    const url = URL.createObjectURL(selectedFile)
    sourceUrlRef.current = url

    setFile(selectedFile)
    setSourceUrl(url)

    setSourceWidth(0)
    setSourceHeight(0)

    setWidth('1280')
    setHeight('720')
    setSelectedPreset('720p')
    setQuality('balanced')
    setFormat('mp4')

    setProgress(0)
    setStage('')

    if (inputRef.current) inputRef.current.value = ''
  }

  const applyPreset = (preset) => {
    setSelectedPreset(preset.label)

    const ratio = sourceWidth && sourceHeight
      ? sourceWidth / sourceHeight
      : preset.width / preset.height

    let nextWidth = preset.width
    let nextHeight = preset.height

    if (keepRatio) {
      if (ratio >= 1) {
        nextHeight = Math.round(nextWidth / ratio)
      } else {
        nextWidth = Math.round(nextHeight * ratio)
      }
    }

    setWidth(String(evenDimension(nextWidth)))
    setHeight(String(evenDimension(nextHeight)))

    clearResult()
    setError('')
  }

  const changeWidth = (value) => {
    const nextWidth = value.replace(/[^\d]/g, '')

    setWidth(nextWidth)
    setSelectedPreset('custom')

    if (
      keepRatio &&
      sourceWidth &&
      sourceHeight &&
      Number(nextWidth) > 0
    ) {
      setHeight(
        String(
          evenDimension(
            Number(nextWidth) / (sourceWidth / sourceHeight)
          )
        )
      )
    }

    clearResult()
  }

  const changeHeight = (value) => {
    const nextHeight = value.replace(/[^\d]/g, '')

    setHeight(nextHeight)
    setSelectedPreset('custom')

    if (
      keepRatio &&
      sourceWidth &&
      sourceHeight &&
      Number(nextHeight) > 0
    ) {
      setWidth(
        String(
          evenDimension(
            Number(nextHeight) * (sourceWidth / sourceHeight)
          )
        )
      )
    }

    clearResult()
  }

  const handleResize = async () => {
    if (!file || loading) return

    const outputWidth = evenDimension(width)
    const outputHeight = evenDimension(height)

    if (!Number(width) || !Number(height)) {
      setError('Enter a valid width and height.')
      return
    }

    if (
      outputWidth > MAX_DIMENSION ||
      outputHeight > MAX_DIMENSION
    ) {
      setError('Width and height must be 3840 pixels or below.')
      return
    }

    if (outputWidth < 2 || outputHeight < 2) {
      setError('Width and height must be at least 2 pixels.')
      return
    }

    const currentJob = ++jobRef.current

    setLoading(true)
    setError('')
    setMessage('')
    setProgress(0)

    let ffmpeg
    let outputCreated = false

    const inputName = `easytools-input-${currentJob}`
    const outputName = `easytools-output-${currentJob}.${format}`

    try {
      // Reuse the preloaded FFmpeg engine.
      ffmpeg = await loadEngine()

      if (currentJob !== jobRef.current) return

      setStage('Preparing video...')
      setProgress(3)

      const inputData = new Uint8Array(await file.arrayBuffer())

      if (currentJob !== jobRef.current) return

      setStage('Loading video...')
      // FFmpeg may transfer this buffer to its worker.
      // Do not access inputData after writeFile(), because its buffer may be detached.
      await ffmpeg.writeFile(inputName, inputData)

      const selectedQuality = QUALITY[quality]

      const scaleFilter =
        `scale=${outputWidth}:${outputHeight}:force_original_aspect_ratio=decrease:flags=fast_bilinear,` +
        `pad=${outputWidth}:${outputHeight}:(ow-iw)/2:(oh-ih)/2`

      let codecArgs

      if (format === 'webm') {
        codecArgs = [
          '-c:v', 'libvpx-vp9',
          '-crf', quality === 'high' ? '28' : quality === 'small' ? '42' : '35',
          '-b:v', '0',
          '-deadline', 'realtime',
          '-cpu-used', '8',
          '-threads', '1',
          '-c:a', 'libopus',
          '-b:a', '96k',
        ]
      } else {
        codecArgs = [
          '-c:v', 'libx264',
          '-preset', selectedQuality.preset,
          '-crf', selectedQuality.crf,
          '-pix_fmt', 'yuv420p',
          '-threads', '1',
          '-c:a', 'aac',
          '-b:a', selectedQuality.audio,
        ]
      }

      setStage(`Resizing to ${outputWidth} × ${outputHeight}...`)
      setProgress(5)

      await ffmpeg.exec([
        '-i', inputName,
        '-map', '0:v:0',
        '-map', '0:a?',
        '-vf', scaleFilter,
        ...codecArgs,
        ...(format === 'mp4' || format === 'mov'
          ? ['-movflags', '+faststart']
          : []),
        '-y',
        outputName,
      ])

      outputCreated = true

      if (currentJob !== jobRef.current) return

      setStage('Preparing your download...')
      setProgress(98)

      const data = await ffmpeg.readFile(outputName)

      if (currentJob !== jobRef.current) return

      const mimeType =
        format === 'webm'
          ? 'video/webm'
          : format === 'mov'
            ? 'video/quicktime'
            : 'video/mp4'

      const blob = new Blob([data], { type: mimeType })
      const url = URL.createObjectURL(blob)

      clearResult()

      resultUrlRef.current = url

      setResultUrl(url)
      setResultSize(blob.size)
      setProgress(100)
      setStage('')

      setMessage(
        `Your video has been resized and exported as ${format.toUpperCase()}.`
      )

    } catch (err) {
      console.error('Video resizer error:', err)

      if (currentJob === jobRef.current) {
        const detail = err?.message || String(err)

        if (
          detail.includes('Unknown encoder') ||
          detail.includes('Encoder')
        ) {
          setError(
            `Your FFmpeg build does not include the encoder required for ${format.toUpperCase()}. Try MP4 first.`
          )
        } else {
          setError(detail)
        }

        setStage('')
      }

    } finally {
      if (ffmpeg) {
        try {
          await ffmpeg.deleteFile(inputName)
        } catch {}

        if (outputCreated) {
          try {
            await ffmpeg.deleteFile(outputName)
          } catch {}
        }
      }

      if (currentJob === jobRef.current) {
        setLoading(false)
      }
    }
  }

  const downloadResult = () => {
    if (!resultUrl || !file) return

    const baseName = file.name.replace(/\.[^/.]+$/, '')

    const link = document.createElement('a')
    link.href = resultUrl
    link.download = `${baseName}-${evenDimension(width)}x${evenDimension(height)}.${format}`

    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const reset = () => {
    if (loading) return

    jobRef.current += 1

    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current)
      sourceUrlRef.current = ''
    }

    clearResult()

    setFile(null)
    setSourceUrl('')

    setSourceWidth(0)
    setSourceHeight(0)

    setWidth('1280')
    setHeight('720')
    setSelectedPreset('720p')
    setQuality('balanced')
    setFormat('mp4')

    setProgress(0)
    setStage('')
    setError('')
    setMessage('')

    if (inputRef.current) inputRef.current.value = ''
  }

  const reduction = file && resultSize
    ? Math.round((1 - resultSize / file.size) * 100)
    : 0

  return (
    <div className="video-resizer-page">

      <header className="vr-header">
        <a href="/" className="vr-brand">
          <span className="vr-brand-icon">
            <Video size={21} />
          </span>
          EasyTools
        </a>

        <a href="/" className="vr-back">
          <ArrowLeft size={17} />
          Back to tools
        </a>
      </header>

      <main className="vr-main">

        <div className="vr-heading">
          <span className="vr-eyebrow">VIDEO TOOLS</span>

          <h1>
            Video <span>Resizer.</span>
          </h1>

          <p>
            Resize videos, customize dimensions and export
            in your preferred format.
          </p>
        </div>

        <section className="vr-workspace">

          {!file ? (

            <button
              type="button"
              className="vr-upload"
              onClick={() => inputRef.current?.click()}
            >
              <span className="vr-upload-icon">
                <Upload size={29} />
              </span>

              <strong>Upload your video</strong>

              <span>
                Click to browse and choose a video from your device
              </span>

              <small>
                MP4, MOV, WebM · Maximum 200 MB
              </small>
            </button>

          ) : (

            <div className="vr-content">

              <div className="vr-file-heading">
                <div className="vr-file-icon">
                  <Video size={23} />
                </div>

                <div className="vr-file-details">
                  <strong>{file.name}</strong>
                  <span>{formatSize(file.size)}</span>
                </div>

                <button
                  type="button"
                  className="vr-reset"
                  onClick={reset}
                  disabled={loading}
                  aria-label="Remove video"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="vr-preview">
                <video
                  src={sourceUrl}
                  controls
                  preload="metadata"
                  onLoadedMetadata={(event) => {
                    const video = event.currentTarget
                    const originalWidth = video.videoWidth
                    const originalHeight = video.videoHeight

                    setSourceWidth(originalWidth)
                    setSourceHeight(originalHeight)

                    if (originalWidth && originalHeight) {
                      const initialWidth = Math.min(1280, originalWidth)
                      const initialHeight =
                        initialWidth * originalHeight / originalWidth

                      setWidth(String(evenDimension(initialWidth)))
                      setHeight(String(evenDimension(initialHeight)))
                    }
                  }}
                />

                {sourceWidth > 0 && (
                  <span className="vr-source-dimensions">
                    Original resolution: {sourceWidth} × {sourceHeight}
                  </span>
                )}
              </div>

              <div className="vr-settings">

                <div className="vr-section-title">
                  <div>
                    <h2>Choose resolution</h2>
                    <p>Select a preset or enter your own dimensions.</p>
                  </div>
                </div>

                <div className="vr-presets">
                  {PRESETS.map((preset) => (
                    <button
                      type="button"
                      key={preset.label}
                      className={
                        selectedPreset === preset.label ? 'selected' : ''
                      }
                      onClick={() => applyPreset(preset)}
                      disabled={loading}
                    >
                      <strong>{preset.label}</strong>
                      <span>
                        {preset.width} × {preset.height}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="vr-custom-heading">
                  <h2>Custom dimensions</h2>

                  <button
                    type="button"
                    className={`vr-ratio-toggle ${keepRatio ? 'active' : ''}`}
                    onClick={() => setKeepRatio((value) => !value)}
                    disabled={loading}
                  >
                    {keepRatio
                      ? <Lock size={15} />
                      : <Unlock size={15} />}

                    {keepRatio
                      ? 'Aspect ratio locked'
                      : 'Aspect ratio unlocked'}
                  </button>
                </div>

                <div className="vr-dimensions">
                  <label>
                    Width (px)
                    <input
                      type="number"
                      min="2"
                      max="3840"
                      value={width}
                      onChange={(event) => changeWidth(event.target.value)}
                      disabled={loading}
                    />
                  </label>

                  <span className="vr-dimension-x">×</span>

                  <label>
                    Height (px)
                    <input
                      type="number"
                      min="2"
                      max="3840"
                      value={height}
                      onChange={(event) => changeHeight(event.target.value)}
                      disabled={loading}
                    />
                  </label>
                </div>

                <p className="vr-hint">
                  Dimensions are adjusted to even numbers for video compatibility.
                </p>

                <div className="vr-format-section">
                  <h2>Output video format</h2>

                  <p>Choose the file type you want to download.</p>

                  <div className="vr-format-options">
                    {FORMATS.map((item) => (
                      <button
                        type="button"
                        key={item.value}
                        className={format === item.value ? 'selected' : ''}
                        onClick={() => {
                          setFormat(item.value)
                          clearResult()
                        }}
                        disabled={loading}
                      >
                        <FileVideo size={19} />
                        <strong>{item.label}</strong>
                        <span>{item.detail}</span>
                      </button>
                    ))}
                  </div>

                  {format === 'webm' && (
                    <p className="vr-hint">
                      WebM requires VP9 and Opus encoders in your FFmpeg build.
                      If unavailable, select MP4.
                    </p>
                  )}
                </div>

                <div className="vr-quality">
                  <h2>Output quality</h2>

                  <div className="vr-quality-options">
                    <button
                      type="button"
                      className={quality === 'high' ? 'selected' : ''}
                      onClick={() => {
                        setQuality('high')
                        clearResult()
                      }}
                      disabled={loading}
                    >
                      Better quality
                    </button>

                    <button
                      type="button"
                      className={quality === 'balanced' ? 'selected' : ''}
                      onClick={() => {
                        setQuality('balanced')
                        clearResult()
                      }}
                      disabled={loading}
                    >
                      <Zap size={14} />
                      Balanced
                    </button>

                    <button
                      type="button"
                      className={quality === 'small' ? 'selected' : ''}
                      onClick={() => {
                        setQuality('small')
                        clearResult()
                      }}
                      disabled={loading}
                    >
                      Smaller file
                    </button>
                  </div>
                </div>

                <div className="vr-output-summary">
                  <Maximize2 size={17} />

                  Output:

                  <strong>
                    {evenDimension(width)} × {evenDimension(height)} {format.toUpperCase()}
                  </strong>
                </div>

                <button
                  type="button"
                  className="vr-resize-btn"
                  onClick={handleResize}
                  disabled={loading || engineLoading}
                >
                  {loading ? (
                    <>
                      <LoaderCircle className="vr-spin" size={19} />
                      {stage || 'Processing video...'}
                    </>
                  ) : (
                    <>
                      <RefreshCw size={18} />
                      Resize and convert video
                    </>
                  )}
                </button>

                {loading && (
                  <div className="vr-progress">
                    <div className="vr-progress-heading">
                      <span>{stage}</span>
                      <strong>{progress}%</strong>
                    </div>

                    <div className="vr-progress-track">
                      <div style={{ width: `${progress}%` }} />
                    </div>

                    <small>
                      Keep this tab open while processing.
                    </small>
                  </div>
                )}

                {error && (
                  <div className="vr-error">
                    {error}
                  </div>
                )}

                {message && (
                  <div className="vr-success">
                    <CheckCircle2 size={19} />
                    {message}
                  </div>
                )}

                {resultUrl && (
                  <div className="vr-result">
                    <h2>Processed video</h2>

                    <video
                      src={resultUrl}
                      controls
                      preload="metadata"
                    />

                    <div className="vr-result-stats">
                      <div>
                        <span>Original</span>
                        <strong>{formatSize(file.size)}</strong>
                      </div>

                      <div>
                        <span>Output</span>
                        <strong>{formatSize(resultSize)}</strong>
                      </div>

                      <div>
                        <span>Size change</span>
                        <strong>
                          {reduction > 0
                            ? `${reduction}% smaller`
                            : reduction < 0
                              ? `${Math.abs(reduction)}% larger`
                              : 'No change'}
                        </strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="vr-download-btn"
                      onClick={downloadResult}
                    >
                      <Download size={18} />
                      Download {format.toUpperCase()} video
                    </button>
                  </div>
                )}

              </div>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            hidden
            disabled={loading}
            onChange={(event) => handleFile(event.target.files?.[0])}
          />

        </section>

        <div className="vr-privacy">
          <ShieldCheck size={19} />

          <div>
            <strong>Your privacy matters</strong>
            <p>
              Your video is processed locally in your browser.
              Your video is not uploaded to our server.
            </p>
          </div>
        </div>

        <p className="vr-footnote">
          Large videos and high resolutions may take longer and use more device memory.
          FFmpeg loads locally and is reused while this tool is open.
        </p>

        {!engineReady && (
          <p className="vr-engine-status">
            {stage || 'Preparing the video engine...'}
          </p>
        )}

      </main>
    </div>
  )
}
