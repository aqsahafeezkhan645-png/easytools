
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  KeyRound,
  RefreshCw,
  Copy,
  Check,
  Eye,
  EyeOff,
  Save,
  Trash2,
  Search,
  ShieldCheck,
  LockKeyhole,
  UnlockKeyhole,
  Pencil,
  X,
} from 'lucide-react'

import './GeneratorTools.css'

const VAULT_KEY = 'easytools-password-vault-v1'
const VAULT_VERSION = 1
const PBKDF2_ITERATIONS = 310000

const encoder = new TextEncoder()
const decoder = new TextDecoder()

/* =========================================
   SECURE RANDOM NUMBER GENERATION
========================================= */

function randomInt(max) {
  if (!Number.isInteger(max) || max < 1) {
    throw new Error('Invalid random number range.')
  }

  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('Secure random number generation is unavailable.')
  }

  // Rejection sampling avoids modulo bias.
  const range = 2 ** 32
  const limit = Math.floor(range / max) * max
  const values = new Uint32Array(1)

  let value

  do {
    crypto.getRandomValues(values)
    value = values[0]
  } while (value >= limit)

  return value % max
}

/* =========================================
   PASSWORD GENERATOR
========================================= */

function makePassword(length, options) {
  const groups = []

  if (options.upper) {
    groups.push('ABCDEFGHJKLMNPQRSTUVWXYZ')
  }

  if (options.lower) {
    groups.push('abcdefghijkmnopqrstuvwxyz')
  }

  if (options.numbers) {
    groups.push('23456789')
  }

  if (options.symbols) {
    groups.push('!@#$%^&*()-_=+[]{}?')
  }

  if (!groups.length) {
    throw new Error('Select at least one character type.')
  }

  const allCharacters = groups.join('')

  // Ensure at least one character from each selected group.
  const characters = groups.map(
    group => group[randomInt(group.length)]
  )

  while (characters.length < length) {
    characters.push(
      allCharacters[randomInt(allCharacters.length)]
    )
  }

  // Cryptographically secure Fisher-Yates shuffle.
  for (let i = characters.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)

    ;[characters[i], characters[j]] = [
      characters[j],
      characters[i],
    ]
  }

  return characters.join('')
}

/* =========================================
   BASE64 HELPERS
========================================= */

function toBase64(bytes) {
  let binary = ''

  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }

  return btoa(binary)
}

function fromBase64(value) {
  if (typeof value !== 'string') {
    throw new Error('Invalid encrypted notebook data.')
  }

  const binary = atob(value)

  return Uint8Array.from(
    binary,
    character => character.charCodeAt(0)
  )
}

/* =========================================
   ENCRYPTION KEY DERIVATION
========================================= */

async function deriveKey(masterPassword, salt) {
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(masterPassword),
    'PBKDF2',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    material,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  )
}

/* =========================================
   ENCRYPT NOTEBOOK
========================================= */

async function encryptVault(entries, masterPassword) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))

  const key = await deriveKey(masterPassword, salt)

  const encrypted = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encoder.encode(JSON.stringify(entries))
  )

  return {
    version: VAULT_VERSION,
    salt: toBase64(salt),
    iv: toBase64(iv),
    data: toBase64(new Uint8Array(encrypted)),
  }
}

/* =========================================
   DECRYPT NOTEBOOK
========================================= */

async function decryptVault(record, masterPassword) {
  if (
    !record ||
    record.version !== VAULT_VERSION ||
    !record.salt ||
    !record.iv ||
    !record.data
  ) {
    throw new Error('Invalid or unsupported notebook format.')
  }

  const salt = fromBase64(record.salt)
  const iv = fromBase64(record.iv)
  const encryptedData = fromBase64(record.data)

  if (salt.length !== 16 || iv.length !== 12) {
    throw new Error('The encrypted notebook data is damaged.')
  }

  const key = await deriveKey(masterPassword, salt)

  const decrypted = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encryptedData
  )

  const parsed = JSON.parse(
    decoder.decode(decrypted)
  )

  if (!Array.isArray(parsed)) {
    throw new Error('Invalid notebook contents.')
  }

  return parsed
}

/* =========================================
   ENTRY HELPERS
========================================= */

function makeEntry() {
  return {
    id: crypto.randomUUID(),
    site: '',
    username: '',
    password: '',
    notes: '',
  }
}

function recordError(error) {
  if (
    error?.name === 'OperationError' ||
    error instanceof SyntaxError
  ) {
    return 'Incorrect master password or damaged notebook. Your saved entries have not been changed.'
  }

  return error?.message || 'Something went wrong.'
}

/* =========================================
   MAIN COMPONENT
========================================= */

export default function PasswordGenerator({
  initialTab = 'generate',
  standalone = false,
}) {
  /* PASSWORD GENERATOR STATE */

  const [tab, setTab] = useState(initialTab)
  const [length, setLength] = useState(16)

  const [options, setOptions] = useState({
    upper: true,
    lower: true,
    numbers: true,
    symbols: true,
  })

  const [generated, setGenerated] = useState('')

  /* NOTEBOOK STATE */

  const [vaultExists, setVaultExists] = useState(() => {
    try {
      return Boolean(localStorage.getItem(VAULT_KEY))
    } catch {
      return false
    }
  })

  const [unlocked, setUnlocked] = useState(false)

  const [masterPassword, setMasterPassword] = useState('')
  const [confirmMaster, setConfirmMaster] = useState('')
  const [masterSession, setMasterSession] = useState('')

  const [entries, setEntries] = useState([])
  const [vaultError, setVaultError] = useState('')
  const [query, setQuery] = useState('')
  const [showPasswords, setShowPasswords] = useState({})
  const [editingId, setEditingId] = useState(null)
  const [draft, setDraft] = useState(makeEntry())

  /* UI STATE */

  const [saveBusy, setSaveBusy] = useState(false)
  const [toast, setToast] = useState('')

  /* REFS */

  const busyRef = useRef(false)
  const toastTimerRef = useRef(null)

  const secureAvailable = Boolean(
    globalThis.crypto?.subtle &&
    globalThis.crypto?.getRandomValues &&
    globalThis.isSecureContext
  )

  /* =========================================
     NOTIFICATIONS
  ========================================= */

  const notify = message => {
    setToast(message)

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current)
    }

    toastTimerRef.current = window.setTimeout(() => {
      setToast('')
      toastTimerRef.current = null
    }, 2500)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  /* =========================================
     BUSY STATE HELPER
  ========================================= */

  const startBusy = () => {
    if (busyRef.current) return false

    busyRef.current = true
    setSaveBusy(true)

    return true
  }

  const finishBusy = () => {
    busyRef.current = false
    setSaveBusy(false)
  }

  /* =========================================
     GENERATE PASSWORD
  ========================================= */

  const generate = () => {
    setVaultError('')

    try {
      const password = makePassword(length, options)

      setGenerated(password)

      notify('Strong password generated')
    } catch (error) {
      setVaultError(error.message)
    }
  }

  /* =========================================
     COPY TEXT
  ========================================= */

  const copyText = async (
    value,
    message = 'Copied to clipboard'
  ) => {
    try {
      await navigator.clipboard.writeText(value)

      notify(message)
    } catch {
      setVaultError(
        'Clipboard access was blocked. Select and copy the text manually.'
      )
    }
  }

  /* =========================================
     UNLOCK / CREATE NOTEBOOK
  ========================================= */

  const unlockVault = async () => {
    setVaultError('')

    if (!secureAvailable) {
      setVaultError(
        'Secure browser encryption is unavailable. Open EasyTools using localhost or HTTPS.'
      )
      return
    }

    if (!masterPassword) {
      setVaultError('Enter your master password.')
      return
    }

    if (!startBusy()) return

    try {
      const record = localStorage.getItem(VAULT_KEY)

      let decryptedEntries = []

      if (!record) {
        if (masterPassword.length < 8) {
          throw new Error(
            'Choose a master password with at least 8 characters.'
          )
        }

        if (masterPassword !== confirmMaster) {
          throw new Error('Master passwords do not match.')
        }

        const encrypted = await encryptVault(
          [],
          masterPassword
        )

        localStorage.setItem(
          VAULT_KEY,
          JSON.stringify(encrypted)
        )

        setVaultExists(true)
      } else {
        const parsed = JSON.parse(record)

        decryptedEntries = await decryptVault(
          parsed,
          masterPassword
        )
      }

      setEntries(decryptedEntries)
      setMasterSession(masterPassword)
      setUnlocked(true)

      setMasterPassword('')
      setConfirmMaster('')
      setVaultError('')

      notify('Password notebook unlocked')
    } catch (error) {
      setVaultError(recordError(error))
    } finally {
      finishBusy()
    }
  }

  /* =========================================
     LOCK NOTEBOOK
  ========================================= */

  const lockVault = () => {
    if (busyRef.current) return

    setUnlocked(false)

    setEntries([])
    setMasterPassword('')
    setConfirmMaster('')
    setMasterSession('')

    setDraft(makeEntry())
    setEditingId(null)

    setQuery('')
    setShowPasswords({})

    setVaultError('')
    setToast('')

    notify('Password notebook locked')
  }

  /* =========================================
     OPEN NEW ENTRY
  ========================================= */

  const openNewEntry = (password = '') => {
    setDraft({
      ...makeEntry(),
      password,
    })

    setEditingId(null)
    setVaultError('')
    setTab('notebook')
  }

  /* =========================================
     SAVE / UPDATE ENTRY
  ========================================= */

  const saveEntry = async () => {
    setVaultError('')

    if (!unlocked || !masterSession) {
      setVaultError('Unlock your notebook first.')
      return
    }

    if (!draft.site.trim() || !draft.password) {
      setVaultError(
        'Enter at least a website/account name and a password.'
      )
      return
    }

    if (!startBusy()) return

    try {
      const next = editingId
        ? entries.map(item =>
            item.id === editingId
              ? { ...draft, id: editingId }
              : item
          )
        : [
            ...entries,
            {
              ...draft,
              site: draft.site.trim(),
              id: crypto.randomUUID(),
              createdAt: Date.now(),
            },
          ]

      const encrypted = await encryptVault(
        next,
        masterSession
      )

      localStorage.setItem(
        VAULT_KEY,
        JSON.stringify(encrypted)
      )

      setEntries(next)
      setDraft(makeEntry())
      setEditingId(null)
      setShowPasswords({})

      notify(
        editingId
          ? 'Password updated'
          : 'Password saved securely'
      )
    } catch (error) {
      setVaultError(
        error.message || 'Could not save this password.'
      )
    } finally {
      finishBusy()
    }
  }

  /* =========================================
     EDIT ENTRY
  ========================================= */

  const startEditing = entry => {
    if (busyRef.current) return

    setDraft({ ...entry })
    setEditingId(entry.id)
    setVaultError('')
    setTab('notebook')
  }

  /* =========================================
     DELETE ENTRY
  ========================================= */

  const removeEntry = async id => {
    if (!unlocked || !masterSession) {
      setVaultError('Unlock your notebook first.')
      return
    }

    if (busyRef.current) return

    const confirmed = window.confirm(
      'Delete this saved password? This cannot be undone.'
    )

    if (!confirmed) return

    if (!startBusy()) return

    try {
      const next = entries.filter(
        item => item.id !== id
      )

      const encrypted = await encryptVault(
        next,
        masterSession
      )

      localStorage.setItem(
        VAULT_KEY,
        JSON.stringify(encrypted)
      )

      setEntries(next)

      setShowPasswords(current => {
        const updated = { ...current }
        delete updated[id]
        return updated
      })

      if (editingId === id) {
        setEditingId(null)
        setDraft(makeEntry())
      }

      notify('Password deleted')
    } catch (error) {
      setVaultError(
        error.message || 'Could not delete the password.'
      )
    } finally {
      finishBusy()
    }
  }

  /* =========================================
     FILTER ENTRIES
  ========================================= */

  const filteredEntries = useMemo(() => {
    const search = query.trim().toLowerCase()

    if (!search) return entries

    return entries.filter(item =>
      `${item.site} ${item.username} ${item.notes}`
        .toLowerCase()
        .includes(search)
    )
  }, [entries, query])

  /* =========================================
     RENDER
  ========================================= */

  return (
    <main className="gt-page">
      <div className="gt-wrap">

        <button
          type="button"
          className="gt-back"
          onClick={() => window.location.reload()}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        {/* HEADER */}

        <header className="gt-heading">
          <div className="gt-heading-icon">
            <KeyRound size={26} />
          </div>

          <span>QR & GENERATORS</span>

          <h1>
            {tab === 'notebook'
              ? 'Password Notebook'
              : 'Password Generator'}
          </h1>

          <p>
            {tab === 'notebook'
              ? 'Save and manage your passwords in a private encrypted notebook.'
              : 'Create strong passwords for your accounts.'}
          </p>

          <div className="gt-privacy">
            <ShieldCheck size={15} />
            Offline · Encrypted on this device
          </div>
        </header>

        {/* MAIN PANEL */}

        <section className="gt-panel">

          {!standalone && (
            <div className="gt-tabs">
              <button
                type="button"
                className={
                  tab === 'generate' ? 'active' : ''
                }
                onClick={() => {
                  setTab('generate')
                  setVaultError('')
                }}
              >
                Password Generator
              </button>

              <button
                type="button"
                className={
                  tab === 'notebook' ? 'active' : ''
                }
                onClick={() => {
                  setTab('notebook')
                  setVaultError('')
                }}
              >
                Password Notebook
              </button>
            </div>
          )}

          {/* PASSWORD GENERATOR */}

          {tab === 'generate' && (
            <div className="pw-section">

              <h2>Create a strong password</h2>

              <p>
                Choose the length and character types for your password.
              </p>

              <label className="pw-range">
                <span>
                  Password length
                  <strong>{length}</strong>
                </span>

                <input
                  type="range"
                  min="8"
                  max="64"
                  value={length}
                  onChange={event =>
                    setLength(Number(event.target.value))
                  }
                />
              </label>

              <div className="pw-checks">
                {[
                  ['upper', 'Uppercase letters (A–Z)'],
                  ['lower', 'Lowercase letters (a–z)'],
                  ['numbers', 'Numbers (0–9)'],
                  ['symbols', 'Symbols (!@#$)'],
                ].map(([key, label]) => (
                  <label key={key}>
                    <input
                      type="checkbox"
                      checked={options[key]}
                      onChange={event => {
                        setOptions(current => ({
                          ...current,
                          [key]: event.target.checked,
                        }))
                      }}
                    />

                    {label}
                  </label>
                ))}
              </div>

              <button
                type="button"
                className="gt-primary"
                onClick={generate}
              >
                <RefreshCw size={17} />
                Generate password
              </button>

              {generated && (
                <>
                  <div className="pw-generated">
                    <code>{generated}</code>

                    <button
                      type="button"
                      title="Copy password"
                      onClick={() =>
                        copyText(generated, 'Password copied')
                      }
                    >
                      <Copy size={17} />
                    </button>

                    <button
                      type="button"
                      title="Save to notebook"
                      onClick={() => openNewEntry(generated)}
                    >
                      <Save size={17} />
                    </button>
                  </div>

                  <p className="pw-save-hint">
                    Use the save icon to add this password to your notebook.
                  </p>
                </>
              )}
            </div>
          )}

          {/* PASSWORD NOTEBOOK */}

          {tab === 'notebook' && (
            <div className="pw-section">

              {!unlocked ? (

                /* LOCK / CREATE SCREEN */

                <div className="pw-vault-lock">

                  <div className="pw-lock-icon">
                    <LockKeyhole size={25} />
                  </div>

                  <h2>
                    {vaultExists
                      ? 'Unlock your notebook'
                      : 'Create your password notebook'}
                  </h2>

                  <p>
                    {vaultExists
                      ? 'Enter your master password to decrypt your saved entries on this device.'
                      : 'Choose a master password. It encrypts your notebook before anything is saved to this browser.'}
                  </p>

                  <label className="gt-full-field">
                    <span>Master password</span>

                    <input
                      type="password"
                      value={masterPassword}
                      onChange={event =>
                        setMasterPassword(event.target.value)
                      }
                      placeholder="At least 8 characters"
                      autoComplete="current-password"
                      disabled={saveBusy}
                    />
                  </label>

                  {!vaultExists && (
                    <label className="gt-full-field">
                      <span>Confirm master password</span>

                      <input
                        type="password"
                        value={confirmMaster}
                        onChange={event =>
                          setConfirmMaster(event.target.value)
                        }
                        placeholder="Enter it again"
                        autoComplete="new-password"
                        disabled={saveBusy}
                      />
                    </label>
                  )}

                  <button
                    type="button"
                    className="gt-primary"
                    onClick={unlockVault}
                    disabled={saveBusy}
                  >
                    {saveBusy ? (
                      'Please wait…'
                    ) : (
                      <>
                        <UnlockKeyhole size={17} />

                        {vaultExists
                          ? 'Unlock notebook'
                          : 'Create encrypted notebook'}
                      </>
                    )}
                  </button>

                  <small className="pw-warning">
                    Important: If you forget the master password,
                    this app cannot recover your saved passwords.
                    Keep it somewhere safe.
                  </small>

                </div>

              ) : (

                /* UNLOCKED NOTEBOOK */

                <>

                  <div className="pw-vault-top">
                    <div>
                      <h2>My Password Notebook</h2>

                      <p>
                        {entries.length} saved account
                        {entries.length === 1 ? '' : 's'}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="gt-secondary"
                      onClick={lockVault}
                      disabled={saveBusy}
                    >
                      <LockKeyhole size={16} />
                      Lock
                    </button>
                  </div>

                  {/* ADD / EDIT FORM */}

                  <div className="pw-entry-form">

                    <h3>
                      {editingId
                        ? 'Edit saved password'
                        : 'Add a password'}
                    </h3>

                    <label className="gt-full-field">
                      <span>Website / Account name *</span>

                      <input
                        value={draft.site}
                        onChange={event =>
                          setDraft(current => ({
                            ...current,
                            site: event.target.value,
                          }))
                        }
                        placeholder="e.g. Gmail, Instagram, bank"
                        disabled={saveBusy}
                      />
                    </label>

                    <label className="gt-full-field">
                      <span>Username / Email</span>

                      <input
                        value={draft.username}
                        onChange={event =>
                          setDraft(current => ({
                            ...current,
                            username: event.target.value,
                          }))
                        }
                        placeholder="username or email address"
                        disabled={saveBusy}
                      />
                    </label>

                    <label className="gt-full-field">
                      <span>Password *</span>

                      <input
                        type="password"
                        value={draft.password}
                        onChange={event =>
                          setDraft(current => ({
                            ...current,
                            password: event.target.value,
                          }))
                        }
                        placeholder="Type or paste any password"
                        autoComplete="off"
                        disabled={saveBusy}
                      />
                    </label>

                    <label className="gt-full-field">
                      <span>Notes (optional)</span>

                      <textarea
                        rows="2"
                        value={draft.notes}
                        onChange={event =>
                          setDraft(current => ({
                            ...current,
                            notes: event.target.value,
                          }))
                        }
                        placeholder="Optional notes"
                        disabled={saveBusy}
                      />
                    </label>

                    <div className="pw-form-actions">

                      <button
                        type="button"
                        className="gt-primary"
                        onClick={saveEntry}
                        disabled={saveBusy}
                      >
                        <Save size={17} />

                        {saveBusy
                          ? 'Saving…'
                          : editingId
                            ? 'Update password'
                            : 'Save password'}
                      </button>

                      {editingId && (
                        <button
                          type="button"
                          className="gt-secondary"
                          disabled={saveBusy}
                          onClick={() => {
                            setEditingId(null)
                            setDraft(makeEntry())
                            setVaultError('')
                          }}
                        >
                          <X size={16} />
                          Cancel
                        </button>
                      )}

                    </div>
                  </div>

                  {/* SAVED PASSWORDS */}

                  <div className="pw-list-heading">
                    <h3>Saved passwords</h3>

                    <span>{entries.length} total</span>
                  </div>

                  <label className="pw-search">
                    <Search size={17} />

                    <input
                      value={query}
                      onChange={event =>
                        setQuery(event.target.value)
                      }
                      placeholder="Search website or account…"
                    />
                  </label>

                  {filteredEntries.length > 0 ? (

                    <div className="pw-list">

                      {filteredEntries.map(entry => (
                        <article
                          className="pw-entry"
                          key={entry.id}
                        >

                          <div className="pw-entry-main">

                            <strong>{entry.site}</strong>

                            {entry.username && (
                              <span>{entry.username}</span>
                            )}

                            <code>
                              {showPasswords[entry.id]
                                ? entry.password
                                : '••••••••••••'}
                            </code>

                            {entry.notes && (
                              <small>{entry.notes}</small>
                            )}

                          </div>

                          <div className="pw-entry-actions">

                            <button
                              type="button"
                              title="Reveal / hide"
                              disabled={saveBusy}
                              onClick={() =>
                                setShowPasswords(current => ({
                                  ...current,
                                  [entry.id]: !current[entry.id],
                                }))
                              }
                            >
                              {showPasswords[entry.id] ? (
                                <EyeOff size={16} />
                              ) : (
                                <Eye size={16} />
                              )}
                            </button>

                            <button
                              type="button"
                              title="Copy password"
                              disabled={saveBusy}
                              onClick={() =>
                                copyText(
                                  entry.password,
                                  'Password copied'
                                )
                              }
                            >
                              <Copy size={16} />
                            </button>

                            <button
                              type="button"
                              title="Edit"
                              disabled={saveBusy}
                              onClick={() => startEditing(entry)}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              type="button"
                              title="Delete"
                              disabled={saveBusy}
                              onClick={() => removeEntry(entry.id)}
                            >
                              <Trash2 size={16} />
                            </button>

                          </div>

                        </article>
                      ))}

                    </div>

                  ) : (

                    <div className="pw-empty">
                      <KeyRound size={24} />

                      <strong>
                        {entries.length
                          ? 'No matching passwords'
                          : 'Your notebook is empty'}
                      </strong>

                      <span>
                        Add a password above, or save one from the generator.
                      </span>
                    </div>

                  )}

                </>
              )}

            </div>
          )}

          {/* ERROR MESSAGE */}

          {vaultError && (
            <div className="gt-error" role="alert">
              {vaultError}
            </div>
          )}

          {/* SUCCESS NOTIFICATION */}

          {toast && (
            <div className="gt-toast" role="status">
              <Check size={15} />
              {toast}
            </div>
          )}

        </section>
      </div>
    </main>
  )
}
