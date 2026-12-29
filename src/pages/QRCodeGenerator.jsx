
import { useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import {
  ArrowLeft,
  Download,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Wifi,
  Globe,
  Type,
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react'
import './GeneratorTools.css'

function escapeWifiValue(value) {
  return value.replace(/[\\;,":]/g, '\\$&')
}

export default function QRCodeGenerator() {
  const [type, setType] = useState('url')
  const [value, setValue] = useState('')
  const [wifiName, setWifiName] = useState('')
  const [wifiPassword, setWifiPassword] = useState('')
  const [wifiSecurity, setWifiSecurity] = useState('WPA')
  const [size, setSize] = useState('320')
  const [dark, setDark] = useState('#4B281A')
  const [light, setLight] = useState('#FFFFFF')
  const [qrData, setQrData] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const payload = useMemo(() => {
    if (type === 'wifi') {
      return `WIFI:T:${wifiSecurity};S:${escapeWifiValue(
        wifiName
      )};P:${escapeWifiValue(wifiPassword)};;`
    }

    return value.trim()
  }, [type, value, wifiName, wifiPassword, wifiSecurity])

  useEffect(() => {
    setQrData('')
    setError('')
  }, [type, value, wifiName, wifiPassword, wifiSecurity, size, dark, light])

  const generate = async () => {
    setError('')

    if (!payload.trim() || (type === 'wifi' && !wifiName.trim())) {
      setError(
        type === 'wifi'
          ? 'Please enter your Wi-Fi network name.'
          : 'Please enter text or a link first.'
      )
      return
    }

    if (
      type === 'url' &&
      !/^https?:\/\/.+/i.test(payload)
    ) {
      setError('Please enter a valid website URL starting with http:// or https://.')
      return
    }

    if (type === 'wifi' && wifiSecurity !== 'nopass' && !wifiPassword) {
      setError('Enter your Wi-Fi password or select No password.')
      return
    }

    setBusy(true)

    try {
      const data = await QRCode.toDataURL(payload, {
        width: Number(size),
        margin: 2,
        errorCorrectionLevel: 'H',
        color: {
          dark,
          light,
        },
      })

      setQrData(data)
    } catch (err) {
      setError(err.message || 'Could not create the QR code.')
    } finally {
      setBusy(false)
    }
  }

  const download = () => {
    if (!qrData) return

    const link = document.createElement('a')
    link.href = qrData
    link.download = 'easytools-qr-code.png'
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  const reset = () => {
    setValue('')
    setWifiName('')
    setWifiPassword('')
    setWifiSecurity('WPA')
    setSize('320')
    setDark('#4B281A')
    setLight('#FFFFFF')
    setQrData('')
    setError('')
  }

  return (
    <main className="gt-page">
      <div className="gt-wrap">

        <button
          className="gt-back"
          type="button"
          onClick={() => window.location.reload()}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="gt-heading">
          <div className="gt-heading-icon">
            <QrCode size={26} />
          </div>

          <span>QR & GENERATORS</span>
          <h1>QR Code Generator</h1>
          <p>
            Create beautiful QR codes for websites, messages, and Wi-Fi networks.
          </p>

          <div className="gt-privacy">
            <ShieldCheck size={15} />
            Generated locally in your browser
          </div>
        </header>

        <section className="gt-panel">

          <div className="gt-panel-intro">
            <h2>Create your QR code</h2>
            <p>Choose a QR type and customize its appearance.</p>
          </div>

          <div className="gt-tabs">
            <button
              type="button"
              className={type === 'url' ? 'active' : ''}
              onClick={() => setType('url')}
            >
              <Globe size={16} />
              Website / Link
            </button>

            <button
              type="button"
              className={type === 'text' ? 'active' : ''}
              onClick={() => setType('text')}
            >
              <Type size={16} />
              Plain text
            </button>

            <button
              type="button"
              className={type === 'wifi' ? 'active' : ''}
              onClick={() => setType('wifi')}
            >
              <Wifi size={16} />
              Wi-Fi
            </button>
          </div>

          {type === 'wifi' ? (
            <div className="gt-fields">

              <label>
                <span>Wi-Fi network name (SSID)</span>
                <input
                  value={wifiName}
                  onChange={(event) => setWifiName(event.target.value)}
                  placeholder="My Wi-Fi"
                  autoComplete="off"
                />
              </label>

              <label>
                <span>Wi-Fi password</span>
                <input
                  type="password"
                  value={wifiPassword}
                  onChange={(event) => setWifiPassword(event.target.value)}
                  placeholder="Network password"
                  autoComplete="new-password"
                  disabled={wifiSecurity === 'nopass'}
                />
              </label>

              <label>
                <span>Security type</span>
                <select
                  value={wifiSecurity}
                  onChange={(event) => {
                    setWifiSecurity(event.target.value)
                    if (event.target.value === 'nopass') {
                      setWifiPassword('')
                    }
                  }}
                >
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">No password</option>
                </select>
              </label>

              <div className="gt-info-note">
                <ShieldCheck size={16} />
                Anyone scanning this QR code may be able to connect to your network.
              </div>
            </div>
          ) : (
            <label className="gt-full-field">
              <span>
                {type === 'url' ? 'Website URL' : 'Text to encode'}
              </span>

              <textarea
                rows="4"
                value={value}
                onChange={(event) => setValue(event.target.value)}
                placeholder={
                  type === 'url'
                    ? 'https://example.com'
                    : 'Write your message here...'
                }
              />

              {type === 'url' && (
                <small>Include https:// or http:// at the beginning.</small>
              )}
            </label>
          )}

          <div className="gt-options">
            <label>
              <span>QR size</span>
              <select
                value={size}
                onChange={(event) => setSize(event.target.value)}
              >
                <option value="240">240 × 240</option>
                <option value="320">320 × 320</option>
                <option value="480">480 × 480</option>
                <option value="640">640 × 640</option>
              </select>
            </label>

            <label>
              <span>QR color</span>
              <div className="gt-color-control">
                <input
                  type="color"
                  value={dark}
                  onChange={(event) => setDark(event.target.value)}
                />
                <small>{dark.toUpperCase()}</small>
              </div>
            </label>

            <label>
              <span>Background</span>
              <div className="gt-color-control">
                <input
                  type="color"
                  value={light}
                  onChange={(event) => setLight(event.target.value)}
                />
                <small>{light.toUpperCase()}</small>
              </div>
            </label>
          </div>

          {error && (
            <div className="gt-error">
              {error}
            </div>
          )}

          <div className="gt-action-row">
            <button
              type="button"
              className="gt-reset"
              onClick={reset}
            >
              <RefreshCw size={16} />
              Reset
            </button>

            <button
              className="gt-primary"
              type="button"
              onClick={generate}
              disabled={busy}
            >
              {busy ? (
                <>
                  <LoaderCircle className="gt-spin" size={17} />
                  Generating...
                </>
              ) : (
                <>
                  <QrCode size={17} />
                  Generate QR code
                </>
              )}
            </button>
          </div>

          {qrData && (
            <div className="gt-qr-result">
              <div className="gt-result-badge">
                <CheckCircle2 size={16} />
                QR code generated successfully
              </div>

              <div className="gt-qr-preview">
                <img
                  src={qrData}
                  alt="Generated QR code"
                />
              </div>

              <strong>Your QR code is ready</strong>
              <span>Scan it with a phone camera to test it.</span>

              <button
                className="gt-secondary"
                type="button"
                onClick={download}
              >
                <Download size={17} />
                Download PNG
              </button>
            </div>
          )}

        </section>

        <p className="gt-note">
          Your QR code is generated in your browser. No text, links, or Wi-Fi
          details are uploaded to our server.
        </p>

      </div>
    </main>
  )
}
