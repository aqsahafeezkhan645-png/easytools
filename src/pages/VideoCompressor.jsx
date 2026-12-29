
import { useEffect, useRef, useState } from 'react'
import { FFmpeg } from '@ffmpeg/ffmpeg'


import {
  ArrowLeft,
  Download,
  Upload,
  Video,
  Play,
  LoaderCircle,
  CheckCircle2,
  ShieldCheck,
  X,
  Zap,
} from 'lucide-react'

import './VideoCompressor.css'

const MAX_FILE_SIZE = 100 * 1024 * 1024
const CORE_URL = '/ffmpeg/ffmpeg-core.js'
const WASM_URL = '/ffmpeg/ffmpeg-core.wasm'

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function parseTime(value) {
  const parts = value.split(':').map(Number)

  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return null
  }

  return parts[0] * 3600 + parts[1] * 60 + parts[2]
}

// Validate the local assets without converting the large WASM file to a Blob.
// The FFmpeg loader fetches the files itself after this lightweight check.
async function checkLocalAsset(path) {
  const assetURL = new URL(path, window.location.href).href
  const response = await fetch(assetURL, { cache: 'no-store' })

  if (!response.ok) {
    throw new Error(`FFmpeg asset request failed (${response.status}): ${assetURL}`)
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('text/html')) {
    throw new Error(`Expected an FFmpeg file but received HTML: ${assetURL}`)
  }

  if (response.body) {
    try {
      await response.body.cancel()
    } catch {
      // The response may already have completed or been closed.
    }
  }

  return assetURL
}

function VideoCompressor() {
  const ffmpegRef = useRef(null)
  const loadPromiseRef = useRef(null)
  const inputRef = useRef(null)
  const durationRef = useRef(0)

  const [videoFile, setVideoFile] = useState(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [compressedUrl, setCompressedUrl] = useState('')
  const [compressedSize, setCompressedSize] = useState(0)

  const [quality, setQuality] = useState('fast')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [engineReady, setEngineReady] = useState(false)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl)
      if (compressedUrl) URL.revokeObjectURL(compressedUrl)
    }
  }, [videoUrl, compressedUrl])

  // Load FFmpeg once and reuse it. Core files are served locally by Vite.
  const loadEngine = async () => {
    if (ffmpegRef.current) return ffmpegRef.current
    if (loadPromiseRef.current) return loadPromiseRef.current

    loadPromiseRef.current = (async () => {
      setStage('Loading compression engine...')
      setProgress(2)

      const ffmpeg = new FFmpeg()

      ffmpeg.on('progress', ({ progress }) => {
        if (Number.isFinite(progress)) {
          // Reserve the final few percent for reading and creating the output.
          setProgress(Math.min(95, Math.max(5, Math.round(5 + progress * 90))))
        }
      })

      ffmpeg.on('log', ({ message }) => {
        console.log('[FFmpeg]', message)
      })

      try {
        // FFmpeg 0.13 uses an ESM core. Pass same-origin file URLs
        // directly so its worker can import the core module correctly.
        const coreURL = await checkLocalAsset(CORE_URL)
        const wasmURL = await checkLocalAsset(WASM_URL)

        await ffmpeg.load({ coreURL, wasmURL })

        ffmpegRef.current = ffmpeg
        setEngineReady(true)
        setProgress(5)
        return ffmpeg
      } catch (loadError) {
        loadPromiseRef.current = null
        throw new Error(
          `Could not load the local video engine. Check that ${CORE_URL} and ${WASM_URL} exist in your public/ffmpeg folder. ${loadError?.message || ''}`
        )
      }
    })()

    try {
      return await loadPromiseRef.current
    } catch (error) {
      loadPromiseRef.current = null
      throw error
    }
  }

  // Select video.
  const handleFile = (file) => {
    if (!file) return

    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('The maximum supported video size is 100 MB. Please choose a smaller file.')
      return
    }

    if (videoUrl) URL.revokeObjectURL(videoUrl)
    if (compressedUrl) URL.revokeObjectURL(compressedUrl)

    setVideoFile(file)
    setVideoUrl(URL.createObjectURL(file))

    setCompressedUrl('')
    setCompressedSize(0)
    setProgress(0)
    setStage('')
    setError('')
    setMessage('')
    durationRef.current = 0

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  // Compression profiles.
  const profiles = {
    fast: {
      crf: '32',
      maxWidth: 854,
      audio: '96k',
    },

    balanced: {
      crf: '28',
      maxWidth: 1280,
      audio: '112k',
    },

    small: {
      crf: '35',
      maxWidth: 854,
      audio: '80k',
    },
  }

  const handleCompress = async () => {
    if (!videoFile || loading) return

    setLoading(true)
    setError('')
    setMessage('')
    setProgress(0)

    let ffmpeg

    const inputName = 'input-video'
    const outputName = 'compressed-video.mp4'

    try {
      ffmpeg = await loadEngine()

      setStage('Preparing video...')
      setProgress(0)

      // Read the selected file into FFmpeg's virtual filesystem.
      // A 100 MB input needs additional browser memory while encoding.
      setStage('Reading video into memory...')
      setProgress(4)
      const inputData = new Uint8Array(await videoFile.arrayBuffer())
      await ffmpeg.writeFile(inputName, inputData)

      const selected = profiles[quality]

      setStage('Compressing video...')
      setProgress(5)

      // Limit output dimensions without enlarging smaller videos.
      const scaleFilter =
        `scale=w='min(${selected.maxWidth},iw)':h=-2`

      await ffmpeg.exec([
        '-i', inputName,

        '-vf', scaleFilter,

        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', selected.crf,

        '-threads', '1',

        '-c:a', 'aac',
        '-b:a', selected.audio,

        '-movflags', '+faststart',
        '-y',

        outputName,
      ])

      setStage('Creating your download...')
      setProgress(99)

      const data = await ffmpeg.readFile(outputName)

      const blob = new Blob(
        [data],
        { type: 'video/mp4' }
      )

      const resultUrl = URL.createObjectURL(blob)

      setCompressedUrl(resultUrl)
      setCompressedSize(blob.size)
      setProgress(100)
      setStage('')

      if (blob.size < videoFile.size) {
        const reduction = Math.round(
          (1 - blob.size / videoFile.size) * 100
        )

        setMessage(
          `Compression completed! Your video is ${reduction}% smaller.`
        )
      } else {
        setMessage(
          'Compression completed, but the output is not smaller. Try another setting.'
        )
      }

    } catch (err) {
      console.error('FFmpeg error:', err)

      setError(
        err?.message ||
        'Compression failed. Check the browser console, confirm the local FFmpeg files are installed, or try a shorter/lower-resolution video. 100 MB files need substantial free RAM.'
      )

      setStage('')

    } finally {
      if (ffmpeg) {
        try {
          await ffmpeg.deleteFile(inputName)
        } catch {}

        try {
          await ffmpeg.deleteFile(outputName)
        } catch {}
      }

      setLoading(false)
    }
  }

  // Download compressed video.
  const handleDownload = () => {
    if (!compressedUrl || !videoFile) return

    const link = document.createElement('a')

    link.href = compressedUrl
    link.download =
      `${videoFile.name.replace(/\.[^/.]+$/, '')}-compressed.mp4`

    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  // Reset compressor.
  const reset = () => {
    if (loading) return

    if (videoUrl) URL.revokeObjectURL(videoUrl)
    if (compressedUrl) URL.revokeObjectURL(compressedUrl)

    setVideoFile(null)
    setVideoUrl('')
    setCompressedUrl('')
    setCompressedSize(0)
    setProgress(0)
    setStage('')
    setError('')
    setMessage('')
    durationRef.current = 0

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const savedPercent =
    videoFile && compressedSize
      ? Math.round(
          (1 - compressedSize / videoFile.size) * 100
        )
      : 0

  return (
    <div className="video-compressor-page">

      <header className="vc-header">
        <a href="/" className="vc-brand">
          <span className="vc-brand-icon">
            <Video size={21} />
          </span>
          EasyTools
        </a>

        <a href="/" className="vc-back">
          <ArrowLeft size={17} />
          Back to tools
        </a>
      </header>

      <main className="vc-main">

        <div className="vc-heading">
          <span className="vc-eyebrow">VIDEO TOOLS</span>

          <h1>
            Video <span>Compressor.</span>
          </h1>

          <p>
            Compress your videos quickly while keeping
            good visual quality.
          </p>
        </div>

        <section className="vc-workspace">

          {!videoFile ? (

            <button
              className="vc-upload"
              onClick={() => inputRef.current?.click()}
            >
              <span className="vc-upload-icon">
                <Upload size={29} />
              </span>

              <strong>Upload your video</strong>

              <span>
                Click to browse or select a video
                from your device
              </span>

              <small>
                MP4, MOV, WebM · Up to 100 MB
              </small>
            </button>

          ) : (

            <div className="vc-content">

              <div className="vc-file-heading">
                <div className="vc-file-icon">
                  <Video size={23} />
                </div>

                <div className="vc-file-details">
                  <strong>{videoFile.name}</strong>
                  <span>{formatSize(videoFile.size)}</span>
                </div>

                <button
                  className="vc-reset"
                  onClick={reset}
                  disabled={loading}
                  aria-label="Remove video"
                >
                  <X size={19} />
                </button>
              </div>

              <div className="vc-preview">
                <video
                  src={videoUrl}
                  controls
                  onLoadedMetadata={(event) => {
                    durationRef.current =
                      event.currentTarget.duration
                  }}
                />
              </div>

              <div className="vc-quality">
                <div>
                  <strong>Compression level</strong>
                  <p>
                    Choose speed, quality or smaller file size.
                  </p>
                </div>

                <div className="vc-quality-options">

                  <button
                    className={quality === 'fast' ? 'selected' : ''}
                    onClick={() => setQuality('fast')}
                    disabled={loading}
                  >
                    <Zap size={15} />
                    Fast
                  </button>

                  <button
                    className={quality === 'balanced' ? 'selected' : ''}
                    onClick={() => setQuality('balanced')}
                    disabled={loading}
                  >
                    Balanced
                  </button>

                  <button
                    className={quality === 'small' ? 'selected' : ''}
                    onClick={() => setQuality('small')}
                    disabled={loading}
                  >
                    Smaller size
                  </button>

                </div>
              </div>

              <button
                className="vc-compress-btn"
                onClick={handleCompress}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <LoaderCircle
                      className="vc-spin"
                      size={19}
                    />
                    {stage || 'Processing video...'}
                  </>
                ) : (
                  <>
                    <Play size={18} />
                    Compress video
                  </>
                )}
              </button>

              {loading && (
                <div className="vc-progress">

                  <div className="vc-progress-heading">
                    <span>{stage}</span>
                    <strong>{progress}%</strong>
                  </div>

                  <div className="vc-progress-track">
                    <div
                      style={{
                        width: `${progress}%`,
                      }}
                    />
                  </div>

                  <small>
                    Keep this tab open while processing.
                  </small>

                </div>
              )}

              {error && (
                <div className="vc-error">
                  {error}
                </div>
              )}

              {message && (
                <div className="vc-success">
                  <CheckCircle2 size={19} />
                  {message}
                </div>
              )}

              {compressedUrl && (
                <div className="vc-result">

                  <h3>Compression result</h3>

                  <video
                    src={compressedUrl}
                    controls
                  />

                  <div className="vc-stats">
                    <div>
                      <span>Original size</span>
                      <strong>
                        {formatSize(videoFile.size)}
                      </strong>
                    </div>

                    <div>
                      <span>Compressed size</span>
                      <strong>
                        {formatSize(compressedSize)}
                      </strong>
                    </div>

                    <div>
                      <span>Size change</span>
                      <strong>
                        {savedPercent > 0
                          ? `${savedPercent}% smaller`
                          : `${Math.abs(savedPercent)}% larger`}
                      </strong>
                    </div>
                  </div>

                  <button
                    className="vc-download-btn"
                    onClick={handleDownload}
                  >
                    <Download size={18} />
                    Download compressed video
                  </button>

                </div>
              )}

            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="video/*"
            hidden
            onChange={(event) =>
              handleFile(event.target.files?.[0])
            }
          />

        </section>

        <div className="vc-privacy">
          <ShieldCheck size={19} />

          <div>
            <strong>Your privacy matters</strong>
            <p>
              Your video is processed in your browser
              and is not uploaded to our server.
            </p>
          </div>
        </div>

        {!engineReady && (
          <p className="vc-engine-note">
            The compression engine downloads on first use.
            An internet connection is required initially.
          </p>
        )}

      </main>
    </div>
  )
}

export default VideoCompressor
