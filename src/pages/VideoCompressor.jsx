
import { useEffect, useRef, useState } from 'react'
import { FFmpeg } from '@ffmpeg/ffmpeg'
import { toBlobURL } from '@ffmpeg/util'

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

// These files must exist inside public/ffmpeg/
const CORE_URL = '/ffmpeg/ffmpeg-core.js'
const WASM_URL = '/ffmpeg/ffmpeg-core.wasm'

const PROFILES = {
  fast: {
    label: 'Fast',
    crf: '32',
    maxWidth: 854,
    audio: '96k',
    preset: 'ultrafast',
  },

  balanced: {
    label: 'Balanced',
    crf: '28',
    maxWidth: 1280,
    audio: '112k',
    preset: 'ultrafast',
  },

  small: {
    label: 'Smaller size',
    crf: '35',
    maxWidth: 854,
    audio: '80k',
    preset: 'ultrafast',
  },
}

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function VideoCompressor() {
  const ffmpegRef = useRef(null)
  const loadPromiseRef = useRef(null)
  const inputRef = useRef(null)

  const videoUrlRef = useRef('')
  const compressedUrlRef = useRef('')
  const jobRef = useRef(0)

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

  // Revoke object URLs when the component unmounts.
  useEffect(() => {
    return () => {
      jobRef.current += 1

      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current)
      }

      if (compressedUrlRef.current) {
        URL.revokeObjectURL(compressedUrlRef.current)
      }
    }
  }, [])

  // Load FFmpeg once and reuse it.
  const loadEngine = async () => {
    if (ffmpegRef.current) {
      return ffmpegRef.current
    }

    if (loadPromiseRef.current) {
      return loadPromiseRef.current
    }

    loadPromiseRef.current = (async () => {
      setStage('Loading compression engine...')
      setProgress(2)

      const ffmpeg = new FFmpeg()

      ffmpeg.on('progress', ({ progress }) => {
        if (Number.isFinite(progress)) {
          const percentage = Math.round(
            5 + Math.min(1, Math.max(0, progress)) * 90
          )

          setProgress(Math.min(95, percentage))
        }
      })

      ffmpeg.on('log', ({ message }) => {
        console.log('[Video Compressor]', message)
      })

      try {
        const coreURL = await toBlobURL(
          CORE_URL,
          'text/javascript'
        )

        const wasmURL = await toBlobURL(
          WASM_URL,
          'application/wasm'
        )

        await ffmpeg.load({
          coreURL,
          wasmURL,
        })

        ffmpegRef.current = ffmpeg
        setEngineReady(true)

        return ffmpeg
      } catch (err) {
        loadPromiseRef.current = null

        throw new Error(
          `Could not load FFmpeg. Make sure ${CORE_URL} and ${WASM_URL} exist in your public/ffmpeg folder. ${err?.message || ''}`
        )
      }
    })()

    try {
      return await loadPromiseRef.current
    } catch (err) {
      loadPromiseRef.current = null
      throw err
    }
  }

  // Remove previous compressed result safely.
  const clearCompressedResult = () => {
    if (compressedUrlRef.current) {
      URL.revokeObjectURL(compressedUrlRef.current)
      compressedUrlRef.current = ''
    }

    setCompressedUrl('')
    setCompressedSize(0)
  }

  // Select a video.
  const handleFile = (file) => {
    if (!file || loading) return

    if (!file.type.startsWith('video/')) {
      setError('Please select a valid video file.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(
        'Maximum video size is 100 MB. Please choose a smaller video.'
      )
      return
    }

    jobRef.current += 1

    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current)
    }

    clearCompressedResult()

    const newUrl = URL.createObjectURL(file)

    videoUrlRef.current = newUrl

    setVideoFile(file)
    setVideoUrl(newUrl)

    setProgress(0)
    setStage('')
    setError('')
    setMessage('')

    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  // Compress video.
  const handleCompress = async () => {
    if (!videoFile || loading) return

    const currentJob = ++jobRef.current

    setLoading(true)
    setError('')
    setMessage('')
    setProgress(0)
    setCompressedSize(0)

    clearCompressedResult()

    let ffmpeg = null
    let outputWritten = false

    const inputName = 'easytools-input.mp4'
    const outputName = 'easytools-compressed.mp4'

    try {
      // Load FFmpeg only once.
      ffmpeg = await loadEngine()

      if (currentJob !== jobRef.current) return

      const selected = PROFILES[quality]

      // Prepare the input file.
      setStage('Preparing video...')
      setProgress(4)

      const inputData = new Uint8Array(
        await videoFile.arrayBuffer()
      )

      if (currentJob !== jobRef.current) return

      setStage('Loading video into memory...')
      setProgress(7)

      // Remove any leftover virtual files.
      try {
        await ffmpeg.deleteFile(inputName)
      } catch {}

      try {
        await ffmpeg.deleteFile(outputName)
      } catch {}

      // FFmpeg may transfer this buffer to its worker.
      // Do not call inputData.fill() after this operation.
      await ffmpeg.writeFile(inputName, inputData)

      if (currentJob !== jobRef.current) return

      setStage('Compressing video...')
      setProgress(10)

      // Scale down large videos without enlarging small videos.
      const scaleFilter =
        `scale=w='min(${selected.maxWidth},iw)':h=-2:flags=fast_bilinear`

      await ffmpeg.exec([
        '-i',
        inputName,

        '-map',
        '0:v:0',

        '-map',
        '0:a?',

        '-vf',
        scaleFilter,

        '-c:v',
        'libx264',

        '-preset',
        selected.preset,

        '-crf',
        selected.crf,

        '-threads',
        '1',

        '-c:a',
        'aac',

        '-b:a',
        selected.audio,

        '-sn',
        '-dn',

        '-movflags',
        '+faststart',

        '-max_muxing_queue_size',
        '1024',

        '-y',
        outputName,
      ])

      outputWritten = true

      if (currentJob !== jobRef.current) return

      // Read the compressed output.
      setStage('Preparing your download...')
      setProgress(97)

      const data = await ffmpeg.readFile(outputName)

      if (currentJob !== jobRef.current) return

      const blob = new Blob(
        [data],
        { type: 'video/mp4' }
      )

      const resultUrl = URL.createObjectURL(blob)

      compressedUrlRef.current = resultUrl

      setCompressedUrl(resultUrl)
      setCompressedSize(blob.size)
      setProgress(100)
      setStage('')

      if (blob.size < videoFile.size) {
        const reduction = Math.round(
          (1 - blob.size / videoFile.size) * 100
        )

        setMessage(
          `Done! Your video is ${reduction}% smaller.`
        )
      } else if (blob.size > videoFile.size) {
        setMessage(
          'Compression completed, but the new file is larger. Try the Smaller size option.'
        )
      } else {
        setMessage('Video compression completed successfully.')
      }

    } catch (err) {
      console.error('Video compression error:', err)

      if (currentJob === jobRef.current) {
        setError(
          err?.message ||
          'Compression failed. Try another video or check your FFmpeg files.'
        )

        setStage('')
      }

    } finally {
      // Clean FFmpeg's virtual filesystem.
      if (ffmpeg) {
        try {
          await ffmpeg.deleteFile(inputName)
        } catch {}

        if (outputWritten) {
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

  // Reset the compressor.
  const reset = () => {
    if (loading) return

    jobRef.current += 1

    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current)
      videoUrlRef.current = ''
    }

    clearCompressedResult()

    setVideoFile(null)
    setVideoUrl('')
    setCompressedSize(0)

    setProgress(0)
    setStage('')
    setError('')
    setMessage('')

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
          <span className="vc-eyebrow">
            VIDEO TOOLS
          </span>

          <h1>
            Video <span>Compressor.</span>
          </h1>

          <p>
            Reduce video file size quickly while
            keeping good visual quality.
          </p>
        </div>

        <section className="vc-workspace">

          {!videoFile ? (

            <button
              type="button"
              className="vc-upload"
              onClick={() => inputRef.current?.click()}
            >
              <span className="vc-upload-icon">
                <Upload size={29} />
              </span>

              <strong>Upload your video</strong>

              <span>
                Click to browse and select a video
                from your device.
              </span>

              <small>
                MP4, MOV, WebM and more · Up to 100 MB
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
                  type="button"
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
                  preload="metadata"
                />
              </div>

              <div className="vc-quality">

                <div>
                  <strong>Compression level</strong>

                  <p>
                    Choose the option that suits your needs.
                  </p>
                </div>

                <div className="vc-quality-options">

                  <button
                    type="button"
                    className={quality === 'fast' ? 'selected' : ''}
                    onClick={() => setQuality('fast')}
                    disabled={loading}
                  >
                    <Zap size={15} />
                    Fast
                  </button>

                  <button
                    type="button"
                    className={quality === 'balanced' ? 'selected' : ''}
                    onClick={() => setQuality('balanced')}
                    disabled={loading}
                  >
                    Balanced
                  </button>

                  <button
                    type="button"
                    className={quality === 'small' ? 'selected' : ''}
                    onClick={() => setQuality('small')}
                    disabled={loading}
                  >
                    Smaller size
                  </button>

                </div>
              </div>

              <button
                type="button"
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
                    Keep this tab open while your video is processing.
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
                  <span>{message}</span>
                </div>
              )}

              {compressedUrl && (
                <div className="vc-result">

                  <h3>Compression result</h3>

                  <video
                    src={compressedUrl}
                    controls
                    preload="metadata"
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
                          : savedPercent < 0
                            ? `${Math.abs(savedPercent)}% larger`
                            : 'No change'}
                      </strong>
                    </div>

                  </div>

                  <button
                    type="button"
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
            disabled={loading}
            onChange={(event) => {
              handleFile(event.target.files?.[0])
            }}
          />

        </section>

        <div className="vc-privacy">
          <ShieldCheck size={19} />

          <div>
            <strong>Your privacy matters</strong>

            <p>
              Your video is processed in your browser.
              It is not uploaded to our server.
            </p>
          </div>
        </div>

        {!engineReady && (
          <p className="vc-engine-note">
            FFmpeg loads the first time you compress a video.
            An internet connection is required for the initial load.
          </p>
        )}

      </main>
    </div>
  )
}

export default VideoCompressor
