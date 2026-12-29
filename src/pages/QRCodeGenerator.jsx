import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { ArrowLeft, Download, QrCode, RefreshCw, ShieldCheck } from 'lucide-react'
import './GeneratorTools.css'

export default function QRCodeGenerator() {
  const [type, setType] = useState('url')
  const [value, setValue] = useState('')
  const [wifiName, setWifiName] = useState('')
  const [wifiPassword, setWifiPassword] = useState('')
  const [wifiSecurity, setWifiSecurity] = useState('WPA')
  const [size, setSize] = useState('320')
  const [dark, setDark] = useState('#25251f')
  const [light, setLight] = useState('#ffffff')
  const [qrData, setQrData] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const payload = type === 'wifi'
    ? `WIFI:T:${wifiSecurity};S:${wifiName.replace(/[\\;,":]/g, '\\$&')};P:${wifiPassword.replace(/[\\;,":]/g, '\\$&')};;`
    : value.trim()

  const generate = async () => {
    setError('')
    if (!payload.trim() || (type === 'wifi' && !wifiName.trim())) {
      setError(type === 'wifi' ? 'Enter your Wi-Fi network name.' : 'Enter text or a link first.')
      return
    }
    setBusy(true)
    try {
      const data = await QRCode.toDataURL(payload, {
        width: Number(size),
        margin: 2,
        errorCorrectionLevel: 'H',
        color: { dark, light },
      })
      setQrData(data)
    } catch (err) {
      setError(err.message || 'Could not create the QR code.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    setQrData('')
  }, [type, value, wifiName, wifiPassword, wifiSecurity, size, dark, light])

  const download = () => {
    if (!qrData) return
    const link = document.createElement('a')
    link.href = qrData
    link.download = 'easytools-qr-code.png'
    link.click()
  }

  return (
    <main className="gt-page">
      <div className="gt-wrap">
        <button className="gt-back" onClick={() => window.location.reload()}><ArrowLeft size={17}/> Back to all tools</button>
        <header className="gt-heading">
          <div className="gt-heading-icon"><QrCode size={26}/></div>
          <span>QR & GENERATORS</span>
          <h1>QR Code Generator</h1>
          <p>Create a QR code for a link, text, or Wi-Fi network.</p>
          <div className="gt-privacy"><ShieldCheck size={15}/> Generated locally in your browser</div>
        </header>

        <section className="gt-panel">
          <div className="gt-tabs">
            <button className={type === 'url' ? 'active' : ''} onClick={() => setType('url')}>Website / Link</button>
            <button className={type === 'text' ? 'active' : ''} onClick={() => setType('text')}>Plain text</button>
            <button className={type === 'wifi' ? 'active' : ''} onClick={() => setType('wifi')}>Wi-Fi</button>
          </div>

          {type === 'wifi' ? (
            <div className="gt-fields">
              <label><span>Wi-Fi network name (SSID)</span><input value={wifiName} onChange={e => setWifiName(e.target.value)} placeholder="My Wi-Fi"/></label>
              <label><span>Wi-Fi password</span><input value={wifiPassword} onChange={e => setWifiPassword(e.target.value)} placeholder="Network password"/></label>
              <label><span>Security type</span><select value={wifiSecurity} onChange={e => setWifiSecurity(e.target.value)}><option value="WPA">WPA / WPA2</option><option value="WEP">WEP</option><option value="nopass">No password</option></select></label>
            </div>
          ) : (
            <label className="gt-full-field">
              <span>{type === 'url' ? 'Website URL' : 'Text to encode'}</span>
              <textarea rows="4" value={value} onChange={e => setValue(e.target.value)} placeholder={type === 'url' ? 'https://example.com' : 'Write your message here...'}/>
            </label>
          )}

          <div className="gt-options">
            <label><span>QR size</span><select value={size} onChange={e => setSize(e.target.value)}><option value="240">240 × 240</option><option value="320">320 × 320</option><option value="480">480 × 480</option><option value="640">640 × 640</option></select></label>
            <label><span>QR color</span><input type="color" value={dark} onChange={e => setDark(e.target.value)}/></label>
            <label><span>Background</span><input type="color" value={light} onChange={e => setLight(e.target.value)}/></label>
          </div>

          {error && <div className="gt-error">{error}</div>}
          <button className="gt-primary" onClick={generate} disabled={busy}>{busy ? 'Generating…' : <><RefreshCw size={17}/> Generate QR code</>}</button>

          {qrData && (
            <div className="gt-qr-result">
              <img src={qrData} alt="Generated QR code"/>
              <strong>Your QR code is ready</strong>
              <span>Scan it with a phone camera to test it.</span>
              <button className="gt-secondary" onClick={download}><Download size={17}/> Download PNG</button>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
