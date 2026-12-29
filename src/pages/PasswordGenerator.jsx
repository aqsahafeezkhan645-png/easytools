import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft, KeyRound, RefreshCw, Copy, Check, Eye, EyeOff,
  Save, Trash2, Search, ShieldCheck, LockKeyhole, UnlockKeyhole,
  Plus, Pencil, X, Clipboard,
} from 'lucide-react'
import './GeneratorTools.css'

const VAULT_KEY = 'easytools-password-vault-v1'
const encoder = new TextEncoder()
const decoder = new TextDecoder()

function randomInt(max) {
  const values = new Uint32Array(1)
  crypto.getRandomValues(values)
  return values[0] % max
}

function makePassword(length, options) {
  const groups = []
  if (options.upper) groups.push('ABCDEFGHJKLMNPQRSTUVWXYZ')
  if (options.lower) groups.push('abcdefghijkmnopqrstuvwxyz')
  if (options.numbers) groups.push('23456789')
  if (options.symbols) groups.push('!@#$%^&*()-_=+[]{}?')
  if (!groups.length) throw new Error('Select at least one character type.')

  const all = groups.join('')
  const chars = groups.map(group => group[randomInt(group.length)])
  while (chars.length < length) chars.push(all[randomInt(all.length)])

  // Cryptographically secure Fisher–Yates shuffle.
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

function toBase64(bytes) {
  let binary = ''
  bytes.forEach(byte => { binary += String.fromCharCode(byte) })
  return btoa(binary)
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0))
}

async function deriveKey(masterPassword, salt) {
  const material = await crypto.subtle.importKey(
    'raw', encoder.encode(masterPassword), 'PBKDF2', false, ['deriveKey']
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  )
}

async function encryptVault(entries, masterPassword) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(masterPassword, salt)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoder.encode(JSON.stringify(entries))
  )
  return {
    version: 1,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(encrypted)),
  }
}

async function decryptVault(record, masterPassword) {
  const key = await deriveKey(masterPassword, fromBase64(record.salt))
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(record.iv) },
    key,
    fromBase64(record.data)
  )
  return JSON.parse(decoder.decode(decrypted))
}

function makeEntry() {
  return { id: crypto.randomUUID(), site: '', username: '', password: '', notes: '' }
}

export default function PasswordGenerator({ initialTab = 'generate', standalone = false }) {
  const [tab, setTab] = useState(initialTab)
  const [length, setLength] = useState(16)
  const [options, setOptions] = useState({ upper: true, lower: true, numbers: true, symbols: true })
  const [generated, setGenerated] = useState('')
  const [copied, setCopied] = useState(false)

  const [vaultExists, setVaultExists] = useState(Boolean(localStorage.getItem(VAULT_KEY)))
  const [unlocked, setUnlocked] = useState(false)
  const [masterPassword, setMasterPassword] = useState('')
  const [confirmMaster, setConfirmMaster] = useState('')
  const [entries, setEntries] = useState([])
  const [vaultError, setVaultError] = useState('')
  const [query, setQuery] = useState('')
  const [showPasswords, setShowPasswords] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState(makeEntry())
  const [saveBusy, setSaveBusy] = useState(false)
  const [toast, setToast] = useState('')

  const secureAvailable = Boolean(globalThis.crypto?.subtle && globalThis.isSecureContext)

  const notify = message => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2200)
  }

  const generate = () => {
    try {
      setGenerated(makePassword(length, options))
      setCopied(false)
    } catch (error) {
      setVaultError(error.message)
    }
  }

  const copyText = async (value, message = 'Copied to clipboard') => {
    try {
      await navigator.clipboard.writeText(value)
      notify(message)
    } catch {
      setVaultError('Clipboard access was blocked by your browser. Select and copy the text manually.')
    }
  }

  const unlockVault = async () => {
    setVaultError('')
    if (!secureAvailable) {
      setVaultError('Secure browser encryption is unavailable. Open EasyTools on localhost or HTTPS.')
      return
    }
    if (!masterPassword) {
      setVaultError('Enter your master password.')
      return
    }
    setSaveBusy(true)
    try {
      const record = localStorage.getItem(VAULT_KEY)
      if (!record) {
        if (masterPassword.length < 8) throw new Error('Choose a master password with at least 8 characters.')
        if (masterPassword !== confirmMaster) throw new Error('Master passwords do not match.')
        const initial = await encryptVault([], masterPassword)
        localStorage.setItem(VAULT_KEY, JSON.stringify(initial))
        setVaultExists(true)
        setEntries([])
      } else {
        const parsed = JSON.parse(record)
        const decoded = await decryptVault(parsed, masterPassword)
        setEntries(Array.isArray(decoded) ? decoded : [])
      }
      setMasterSession(masterPassword)
      setUnlocked(true)
      setMasterPassword('')
      setConfirmMaster('')
      notify('Password notebook unlocked')
    } catch (error) {
      setVaultError(recordError(error))
    } finally {
      setSaveBusy(false)
    }
  }


  const lockVault = () => {
    setUnlocked(false)
    setEntries([])
    setMasterPassword('')
    setMasterSession('')
    setDraft(makeEntry())
    setEditingId(null)
    setShowPasswords({})
  }

  const openNewEntry = (password = '') => {
    setDraft({ ...makeEntry(), password })
    setEditingId(null)
    setTab('notebook')
  }

  const saveEntry = async () => {
    if (!draft.site.trim() || !draft.password) {
      setVaultError('Enter at least a website/account name and a password.')
      return
    }
    setVaultError('')
    setSaveBusy(true)
    try {
      const next = editingId
        ? entries.map(item => item.id === editingId ? { ...draft, id: editingId } : item)
        : [...entries, { ...draft, id: crypto.randomUUID(), createdAt: Date.now() }]
      const encrypted = await encryptVault(next, masterSession)
      localStorage.setItem(VAULT_KEY, JSON.stringify(encrypted))
      setEntries(next)
      setDraft(makeEntry())
      setEditingId(null)
      notify(editingId ? 'Password updated' : 'Password saved securely')
    } catch (error) {
      setVaultError(error.message || 'Could not save this password.')
    } finally {
      setSaveBusy(false)
    }
  }

  const [masterSession, setMasterSession] = useState('')

  const startEditing = entry => {
    setDraft({ ...entry })
    setEditingId(entry.id)
    setTab('notebook')
  }

  const removeEntry = async id => {
    if (!window.confirm('Delete this saved password? This cannot be undone.')) return
    const next = entries.filter(item => item.id !== id)
    try {
      const encrypted = await encryptVault(next, masterSession)
      localStorage.setItem(VAULT_KEY, JSON.stringify(encrypted))
      setEntries(next)
      notify('Password deleted')
    } catch (error) {
      setVaultError(error.message || 'Could not delete the password.')
    }
  }

  const filteredEntries = useMemo(() => entries.filter(item =>
    `${item.site} ${item.username} ${item.notes}`.toLowerCase().includes(query.toLowerCase())
  ), [entries, query])

  function recordError(error) {
    if (error?.name === 'OperationError' || error instanceof SyntaxError) return 'Incorrect master password or damaged vault. Your saved entries have not been changed.'
    return error.message || 'Could not open the password notebook.'
  }

  // Clear the sensitive in-memory vault when the user leaves this tool.
  useEffect(() => () => {
    setEntries([])
  }, [])

  return (
    <main className="gt-page">
      <div className="gt-wrap">
        <button className="gt-back" onClick={() => window.location.reload()}><ArrowLeft size={17}/> Back to all tools</button>
        <header className="gt-heading">
          <div className="gt-heading-icon"><KeyRound size={26}/></div>
          <span>QR & GENERATORS</span>
          <h1>{tab === 'notebook' ? 'Password Notebook' : 'Password Generator'}</h1>
          <p>{tab === 'notebook' ? 'Save and manage your passwords in a private encrypted notebook.' : 'Create strong passwords for your accounts.'}</p>
          <div className="gt-privacy"><ShieldCheck size={15}/> Offline · Encrypted on this device</div>
        </header>

        <section className="gt-panel">
          {!standalone && (
            <div className="gt-tabs">
              <button className={tab === 'generate' ? 'active' : ''} onClick={() => setTab('generate')}>Password Generator</button>
              <button className={tab === 'notebook' ? 'active' : ''} onClick={() => setTab('notebook')}>Password Notebook</button>
            </div>
          )}

          {tab === 'generate' && (
            <div className="pw-section">
              <h2>Create a strong password</h2>
              <p>Choose the length and character types for your password.</p>
              <label className="pw-range"><span>Password length <strong>{length}</strong></span><input type="range" min="8" max="64" value={length} onChange={e => setLength(Number(e.target.value))}/></label>
              <div className="pw-checks">
                {[
                  ['upper', 'Uppercase letters (A–Z)'],
                  ['lower', 'Lowercase letters (a–z)'],
                  ['numbers', 'Numbers (0–9)'],
                  ['symbols', 'Symbols (!@#$)'],
                ].map(([key, label]) => <label key={key}><input type="checkbox" checked={options[key]} onChange={e => setOptions(current => ({ ...current, [key]: e.target.checked }))}/>{label}</label>)}
              </div>
              <button className="gt-primary" onClick={generate}><RefreshCw size={17}/> Generate password</button>
              {generated && <div className="pw-generated"><code>{generated}</code><button onClick={() => copyText(generated)}><Copy size={17}/></button><button onClick={() => openNewEntry(generated)} title="Save to notebook"><Save size={17}/></button></div>}
              {generated && <p className="pw-save-hint">Use the save icon to add this password to your notebook.</p>}
            </div>
          )}

          {tab === 'notebook' && (
            <div className="pw-section">
              {!unlocked ? (
                <div className="pw-vault-lock">
                  <div className="pw-lock-icon"><LockKeyhole size={25}/></div>
                  <h2>{vaultExists ? 'Unlock your notebook' : 'Create your password notebook'}</h2>
                  <p>{vaultExists ? 'Enter your master password to decrypt your saved entries on this device.' : 'Choose a master password. It encrypts your notebook before anything is saved to this browser.'}</p>
                  <label className="gt-full-field"><span>Master password</span><input type="password" value={masterPassword} onChange={e => setMasterPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="current-password"/></label>
                  {!vaultExists && <label className="gt-full-field"><span>Confirm master password</span><input type="password" value={confirmMaster} onChange={e => setConfirmMaster(e.target.value)} placeholder="Enter it again" autoComplete="new-password"/></label>}
                  <button className="gt-primary" onClick={unlockVault} disabled={saveBusy}>{saveBusy ? 'Please wait…' : <><UnlockKeyhole size={17}/>{vaultExists ? 'Unlock notebook' : 'Create encrypted notebook'}</>}</button>
                  <small className="pw-warning">Important: If you forget the master password, this app cannot recover your saved passwords. Keep it somewhere safe.</small>
                </div>
              ) : (
                <>
                  <div className="pw-vault-top">
                    <div><h2>My Password Notebook</h2><p>{entries.length} saved account{entries.length === 1 ? '' : 's'}</p></div>
                    <button className="gt-secondary" onClick={lockVault}><LockKeyhole size={16}/> Lock</button>
                  </div>

                  <div className="pw-entry-form">
                    <h3>{editingId ? 'Edit saved password' : 'Add a password'}</h3>
                    <label className="gt-full-field"><span>Website / Account name *</span><input value={draft.site} onChange={e => setDraft(current => ({ ...current, site: e.target.value }))} placeholder="e.g. Gmail, Instagram, bank"/></label>
                    <label className="gt-full-field"><span>Username / Email</span><input value={draft.username} onChange={e => setDraft(current => ({ ...current, username: e.target.value }))} placeholder="username or email address"/></label>
                    <label className="gt-full-field"><span>Password *</span><input value={draft.password} onChange={e => setDraft(current => ({ ...current, password: e.target.value }))} placeholder="Type or paste any password" autoComplete="off"/></label>
                    <label className="gt-full-field"><span>Notes (optional)</span><textarea rows="2" value={draft.notes} onChange={e => setDraft(current => ({ ...current, notes: e.target.value }))} placeholder="Recovery details or other notes (avoid sensitive recovery codes)"/></label>
                    <div className="pw-form-actions">
                      <button className="gt-primary" onClick={saveEntry} disabled={saveBusy}><Save size={17}/>{editingId ? 'Update password' : 'Save password'}</button>
                      {editingId && <button className="gt-secondary" onClick={() => { setEditingId(null); setDraft(makeEntry()) }}><X size={16}/> Cancel</button>}
                    </div>
                  </div>

                  <div className="pw-list-heading"><h3>Saved passwords</h3><span>{entries.length} total</span></div>
                  <label className="pw-search"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search website or account…"/></label>
                  {filteredEntries.length ? (
                    <div className="pw-list">
                      {filteredEntries.map(entry => (
                        <article className="pw-entry" key={entry.id}>
                          <div className="pw-entry-main"><strong>{entry.site}</strong>{entry.username && <span>{entry.username}</span>}<code>{showPasswords[entry.id] ? entry.password : '••••••••••••'}</code>{entry.notes && <small>{entry.notes}</small>}</div>
                          <div className="pw-entry-actions">
                            <button title="Reveal / hide" onClick={() => setShowPasswords(current => ({ ...current, [entry.id]: !current[entry.id] }))}>{showPasswords[entry.id] ? <EyeOff size={16}/> : <Eye size={16}/>}</button>
                            <button title="Copy password" onClick={() => copyText(entry.password)}><Copy size={16}/></button>
                            <button title="Edit" onClick={() => startEditing(entry)}><Pencil size={16}/></button>
                            <button title="Delete" onClick={() => removeEntry(entry.id)}><Trash2 size={16}/></button>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : <div className="pw-empty"><KeyRound size={24}/><strong>{entries.length ? 'No matching passwords' : 'Your notebook is empty'}</strong><span>Add a password above, or save one from the generator.</span></div>}
                </>
              )}
            </div>
          )}

          {vaultError && <div className="gt-error">{vaultError}</div>}
          {toast && <div className="gt-toast"><Check size={15}/>{toast}</div>}
        </section>
      </div>
    </main>
  )
}
