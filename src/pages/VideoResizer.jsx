import { useEffect, useRef, useState } from 'react'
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
} from 'lucide-react'
import './VideoResizer.css'

// Put the matching FFmpeg 0.13.0 ESM core files in public/ffmpeg/.
// The URLs below are served by your own Vite app; no CDN is used.
const CORE_BASE = '/ffmpeg'
const MAX_FILE_SIZE = 200 * 1024 * 1024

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

function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function evenDimension(value) {
  const number = Math.max(2, Math.round(Number(value) || 2))
  return number % 2 === 0 ? number : number - 1
}

async function checkLocalAsset(path) {
  // Use a same-origin absolute URL. FFmpeg 0.13 dynamically imports the ESM
  // core inside its worker; blob URLs can fail during that import.
  const assetURL = new URL(path, window.location.href).href
  const response = await fetch(assetURL, { cache: 'no-store' })

  if (!response.ok) {
    throw new Error(
      `FFmpeg file not found: ${assetURL}. Copy the ESM core files into public/ffmpeg/.`
    )
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('text/html')) {
    throw new Error(
      `The URL ${assetURL} returned HTML instead of an FFmpeg file. Make sure the ESM files are in public/ffmpeg/.`
    )
  }

  // Do not read the whole 35 MB WASM file into memory just to test it.
  // FFmpeg will fetch the same cached URL when it initializes.
  if (response.body) {
    try {
      await response.body.cancel()
    } catch {
      // Ignore cancellation errors if the browser already closed the stream.
    }
  }

  return assetURL
}

export default function VideoResizer() {
  const ffmpegRef = useRef(null)
  const enginePromiseRef = useRef(null)
  const inputRef = useRef(null)
  const sourceUrlRef = useRef('')
  const resultUrlRef = useRef('')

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
  const [progress, setProgress] = useState(0)
  const [stage, setStage] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    sourceUrlRef.current = sourceUrl
  }, [sourceUrl])

  useEffect(() => {
    resultUrlRef.current = resultUrl
  }, [resultUrl])

  useEffect(() => {
    return () => {
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    }
  }, [])

  const clearResult = () => {
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
    resultUrlRef.current = ''
    setResultUrl('')
    setResultSize(0)
    setMessage('')
  }

  const loadEngine = () => {
    // Reuse the loaded engine, or the in-progress load, instead of starting
    // another worker/import when preload and the Resize button overlap.
    if (ffmpegRef.current?.ffmpeg) return Promise.resolve(ffmpegRef.current.ffmpeg)
    if (enginePromiseRef.current) return enginePromiseRef.current

    setStage('Loading local video engine...')
    const loadPromise = (async () => {
      const ffmpeg = new FFmpeg()

      ffmpeg.on('progress', ({ progress: amount }) => {
        if (Number.isFinite(amount)) {
          setProgress(Math.min(99, Math.max(1, Math.round(amount * 100))))
        }
      })

      // Vite uses module workers. FFmpeg 0.13 must load the ESM core,
      // and same-origin URLs should be passed directly (not converted to blob URLs).
      const coreURL = await checkLocalAsset(`${CORE_BASE}/ffmpeg-core.js`)
      const wasmURL = await checkLocalAsset(`${CORE_BASE}/ffmpeg-core.wasm`)

      try {
        await ffmpeg.load({ coreURL, wasmURL })
      } catch (loadError) {
        ffmpeg.terminate()
        console.error('FFmpeg core load failed:', loadError)
        throw new Error(
          `FFmpeg could not import its local ESM core. Confirm that public/ffmpeg/ffmpeg-core.js and ffmpeg-core.wasm are the ESM files from @ffmpeg/core@0.13.0. Original error: ${loadError?.message || loadError}`
        )
      }

      ffmpegRef.current = { ffmpeg }
      setEngineReady(true)
      return ffmpeg
    })()

    enginePromiseRef.current = loadPromise
    loadPromise.catch(() => {
      if (enginePromiseRef.current === loadPromise) enginePromiseRef.current = null
    })
    return loadPromise
  }

  // Preload the local engine as soon as this tool opens. It stays loaded while
  // this page is mounted, so the first resize click does not pay the startup cost.
  useEffect(() => {
    let cancelled = false
    loadEngine()
      .then(() => {
        if (!cancelled) setStage('Video engine ready')
      })
      .catch((loadError) => {
        if (!cancelled) {
          console.warn('Video engine preload failed; it will retry when Resize is pressed:', loadError)
          setStage('Video engine will load when you resize')
        }
      })

    return () => {
      cancelled = true
      if (ffmpegRef.current?.ffmpeg) {
        ffmpegRef.current.ffmpeg.terminate()
        ffmpegRef.current = null
      }
      enginePromiseRef.current = null
    }
  }, [])

  const handleFile = (selectedFile) => {
    if (!selectedFile) return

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

    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    clearResult()

    const url = URL.createObjectURL(selectedFile)
    sourceUrlRef.current = url
    setFile(selectedFile)
    setSourceUrl(url)
    setSourceWidth(0)
    setSourceHeight(0)
    setProgress(0)
    setStage('')
    setWidth('1280')
    setHeight('720')
    setSelectedPreset('720p')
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
      if (ratio >= 1) nextHeight = Math.round(nextWidth / ratio)
      else nextWidth = Math.round(nextHeight * ratio)
    }

    setWidth(String(evenDimension(nextWidth)))
    setHeight(String(evenDimension(nextHeight)))
    clearResult()
  }

  const changeWidth = (value) => {
    const nextWidth = value.replace(/[^\d]/g, '')
    setWidth(nextWidth)
    setSelectedPreset('custom')

    if (keepRatio && sourceWidth && sourceHeight && Number(nextWidth) > 0) {
      setHeight(String(evenDimension(Number(nextWidth) / (sourceWidth / sourceHeight))))
    }

    clearResult()
  }

  const changeHeight = (value) => {
    const nextHeight = value.replace(/[^\d]/g, '')
    setHeight(nextHeight)
    setSelectedPreset('custom')

    if (keepRatio && sourceWidth && sourceHeight && Number(nextHeight) > 0) {
      setWidth(String(evenDimension(Number(nextHeight) * (sourceWidth / sourceHeight))))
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

    if (outputWidth > 3840 || outputHeight > 3840) {
      setError('Please keep width and height at 3840 pixels or below.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setProgress(0)

    let ffmpeg
    const inputName = `input-${Date.now()}`
    const outputName = `resized-output.${format}`

    try {
      ffmpeg = await loadEngine()
      setStage('Preparing video...')
      await ffmpeg.writeFile(inputName, new Uint8Array(await file.arrayBuffer()))

      const crf = quality === 'high' ? '20' : quality === 'small' ? '30' : '25'
      const commonVideoFilter =
        `scale=${outputWidth}:${outputHeight}:force_original_aspect_ratio=decrease,` +
        `pad=${outputWidth}:${outputHeight}:(ow-iw)/2:(oh-ih)/2`

      let codecArgs

      if (format === 'webm') {
        // These encoders must be present in the locally supplied FFmpeg build.
        codecArgs = [
          '-c:v', 'libvpx-vp9',
          '-crf', quality === 'high' ? '28' : quality === 'small' ? '42' : '35',
          '-b:v', '0',
          '-deadline', 'realtime',
          '-cpu-used', '8',
          '-c:a', 'libopus',
          '-b:a', '96k',
        ]
      } else {
        codecArgs = [
          '-c:v', 'libx264',
          '-preset', quality === 'high' ? 'ultrafast' : 'veryfast',
          '-crf', crf,
          '-pix_fmt', 'yuv420p',
          '-threads', '0',
          '-c:a', 'aac',
          '-b:a', '128k',
        ]
      }

      setStage(`Resizing and converting to ${format.toUpperCase()}...`)
      setProgress(1)

      await ffmpeg.exec([
        '-i', inputName,
        '-map', '0:v:0',
        '-map', '0:a?',
        '-vf', commonVideoFilter,
        ...codecArgs,
        ...(format === 'mp4' || format === 'mov' ? ['-movflags', '+faststart'] : []),
        '-y',
        outputName,
      ])

      setStage('Preparing download...')
      setProgress(99)

      const data = await ffmpeg.readFile(outputName)
      const mimeType = format === 'webm' ? 'video/webm' : format === 'mov' ? 'video/quicktime' : 'video/mp4'
      const blob = new Blob([data], { type: mimeType })
      const url = URL.createObjectURL(blob)

      clearResult()
      resultUrlRef.current = url
      setResultUrl(url)
      setResultSize(blob.size)
      setProgress(100)
      setStage('')
      setMessage(`Video resized and exported as ${format.toUpperCase()}.`)
    } catch (err) {
      console.error('Video resizer error:', err)

      const detail = err?.message || String(err)
      if (detail.includes('Unknown encoder') || detail.includes('Encoder')) {
        setError(
          `Your local FFmpeg build does not include the encoder required for ${format.toUpperCase()}. Try MP4 first, or use an FFmpeg build that includes the selected format's encoder.`
        )
      } else if (detail.toLowerCase().includes('ffmpeg file not found') ||
                 detail.toLowerCase().includes('returned html')) {
        setError(
          `${detail} Confirm that public/ffmpeg/ contains ffmpeg-core.js and ffmpeg-core.wasm, then restart the Vite server.`
        )
      } else {
        setError(detail || 'Resizing failed. Try a smaller video or lower resolution.')
      }

      setStage('')
    } finally {
      if (ffmpeg) {
        try { await ffmpeg.deleteFile(inputName) } catch {}
        try { await ffmpeg.deleteFile(outputName) } catch {}
      }
      setLoading(false)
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

    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    sourceUrlRef.current = ''
    clearResult()

    setFile(null)
    setSourceUrl('')
    setSourceWidth(0)
    setSourceHeight(0)
    setWidth('1280')
    setHeight('720')
    setSelectedPreset('720p')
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
          <span className="vr-brand-icon"><Video size={21} /></span>
          EasyTools
        </a>
        <a href="/" className="vr-back"><ArrowLeft size={17} /> Back to tools</a>
      </header>

      <main className="vr-main">
        <div className="vr-heading">
          <span className="vr-eyebrow">VIDEO TOOLS</span>
          <h1>Video <span>Resizer.</span></h1>
          <p>Resize your video and choose its output format. Processing happens locally in your browser.</p>
        </div>

        <section className="vr-workspace">
          {!file ? (
            <button className="vr-upload" onClick={() => inputRef.current?.click()}>
              <span className="vr-upload-icon"><Upload size={29} /></span>
              <strong>Upload your video</strong>
              <span>Click to browse and choose a video from your device</span>
              <small>MP4, MOV, WebM · Maximum 200 MB</small>
            </button>
          ) : (
            <div className="vr-content">
              <div className="vr-file-heading">
                <div className="vr-file-icon"><Video size={23} /></div>
                <div className="vr-file-details">
                  <strong>{file.name}</strong>
                  <span>{formatSize(file.size)}</span>
                </div>
                <button className="vr-reset" onClick={reset} disabled={loading} aria-label="Remove video">
                  <X size={19} />
                </button>
              </div>

              <div className="vr-preview">
                <video
                  src={sourceUrl}
                  controls
                  onLoadedMetadata={(event) => {
                    const video = event.currentTarget
                    setSourceWidth(video.videoWidth)
                    setSourceHeight(video.videoHeight)

                    if (video.videoWidth && video.videoHeight) {
                      const initialWidth = Math.min(1280, video.videoWidth)
                      setWidth(String(evenDimension(initialWidth)))
                      setHeight(String(evenDimension(initialWidth * video.videoHeight / video.videoWidth)))
                    }
                  }}
                />
                {sourceWidth > 0 && (
                  <span className="vr-source-dimensions">
                    Original: {sourceWidth} × {sourceHeight}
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
                      key={preset.label}
                      className={selectedPreset === preset.label ? 'selected' : ''}
                      onClick={() => applyPreset(preset)}
                      disabled={loading}
                    >
                      <strong>{preset.label}</strong>
                      <span>{preset.width} × {preset.height}</span>
                    </button>
                  ))}
                </div>

                <div className="vr-custom-heading">
                  <h2>Custom dimensions</h2>
                  <button
                    className={`vr-ratio-toggle ${keepRatio ? 'active' : ''}`}
                    onClick={() => setKeepRatio((value) => !value)}
                    disabled={loading}
                  >
                    {keepRatio ? <Lock size={15} /> : <Unlock size={15} />}
                    {keepRatio ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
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
                <p className="vr-hint">Dimensions are adjusted to even numbers for MP4 and MOV compatibility.</p>

                <div className="vr-format-section">
                  <h2>Output video format</h2>
                  <p>Choose the file type you want to download.</p>
                  <div className="vr-format-options">
                    {FORMATS.map((item) => (
                      <button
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
                    <p className="vr-hint">WebM needs VP9 and Opus encoders in your local FFmpeg build. If they are unavailable, choose MP4 or MOV.</p>
                  )}
                </div>

                <div className="vr-quality">
                  <h2>Output quality</h2>
                  <div className="vr-quality-options">
                    <button className={quality === 'high' ? 'selected' : ''} onClick={() => setQuality('high')} disabled={loading}>
                      Better quality
                    </button>
                    <button className={quality === 'balanced' ? 'selected' : ''} onClick={() => setQuality('balanced')} disabled={loading}>
                      Balanced
                    </button>
                    <button className={quality === 'small' ? 'selected' : ''} onClick={() => setQuality('small')} disabled={loading}>
                      Smaller file
                    </button>
                  </div>
                </div>

                <div className="vr-output-summary">
                  <Maximize2 size={17} />
                  Output: <strong>{evenDimension(width)} × {evenDimension(height)} {format.toUpperCase()}</strong>
                </div>

                <button className="vr-resize-btn" onClick={handleResize} disabled={loading}>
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
                    <div className="vr-progress-heading"><span>{stage}</span><strong>{progress}%</strong></div>
                    <div className="vr-progress-track"><div style={{ width: `${progress}%` }} /></div>
                    <small>Keep this tab open while processing.</small>
                  </div>
                )}

                {error && <div className="vr-error">{error}</div>}
                {message && <div className="vr-success"><CheckCircle2 size={19} />{message}</div>}

                {resultUrl && (
                  <div className="vr-result">
                    <h2>Processed video</h2>
                    <video src={resultUrl} controls />
                    <div className="vr-result-stats">
                      <div><span>Original</span><strong>{formatSize(file.size)}</strong></div>
                      <div><span>Output</span><strong>{formatSize(resultSize)}</strong></div>
                      <div><span>Size change</span><strong>{reduction >= 0 ? `${reduction}% smaller` : `${Math.abs(reduction)}% larger`}</strong></div>
                    </div>
                    <button className="vr-download-btn" onClick={downloadResult}>
                      <Download size={18} /> Download {format.toUpperCase()} video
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
            onChange={(event) => handleFile(event.target.files?.[0])}
          />
        </section>

        <div className="vr-privacy">
          <ShieldCheck size={19} />
          <div>
            <strong>Your privacy matters</strong>
            <p>Your video is processed locally in your browser. No video is uploaded to a server. For offline use, place the matching FFmpeg 0.13.0 engine files in public/ffmpeg/ and ensure your PWA caches them.</p>
          </div>
        </div>
        <p className="vr-footnote">Large videos and high resolutions may take longer and use significant device memory. MP4 and MOV use H.264/AAC; WebM requires VP9/Opus support in the supplied FFmpeg build.</p>
      </main>
    </div>
  )
}
