import { useMemo, useState } from 'react'
import { ArrowLeft, Calculator, RotateCcw } from 'lucide-react'
import './Calculators.css'

const modes = [
  { id: 'of', label: 'X% of Y' },
  { id: 'is', label: 'X is what % of Y?' },
  { id: 'change', label: 'Percentage change' },
]

function cleanNumber(value) {
  if (!Number.isFinite(value)) return '—'
  return Number(value.toFixed(6)).toLocaleString(undefined, { maximumFractionDigits: 6 })
}

export default function PercentageCalculator() {
  const [mode, setMode] = useState('of')
  const [first, setFirst] = useState('20')
  const [second, setSecond] = useState('150')

  const result = useMemo(() => {
    const a = Number(first)
    const b = Number(second)
    if (first.trim() === '' || second.trim() === '' || !Number.isFinite(a) || !Number.isFinite(b)) return null

    if (mode === 'of') return { value: (a / 100) * b, label: `${cleanNumber(a)}% of ${cleanNumber(b)}` }
    if (mode === 'is') {
      if (b === 0) return { error: 'The second value cannot be zero.' }
      return { value: (a / b) * 100, suffix: '%', label: `${cleanNumber(a)} is what percentage of ${cleanNumber(b)}?` }
    }
    if (a === 0) return { error: 'The starting value cannot be zero when calculating percentage change.' }
    return { value: ((b - a) / Math.abs(a)) * 100, suffix: '%', label: `Change from ${cleanNumber(a)} to ${cleanNumber(b)}` }
  }, [mode, first, second])

  const reset = () => {
    setMode('of')
    setFirst('20')
    setSecond('150')
  }

  return (
    <main className="calc-page">
      <div className="calc-wrap">
        <button className="calc-back" onClick={() => window.location.reload()}><ArrowLeft size={17} /> Back to all tools</button>
        <header className="calc-heading">
          <div className="calc-heading-icon"><Calculator size={25} /></div>
          <span>CALCULATORS</span>
          <h1>Percentage Calculator</h1>
          <p>Calculate percentages and percentage changes in seconds.</p>
        </header>

        <section className="calc-panel">
          <div className="calc-tabs">
            {modes.map((item) => (
              <button key={item.id} className={mode === item.id ? 'active' : ''} onClick={() => setMode(item.id)}>{item.label}</button>
            ))}
          </div>

          <div className="calc-fields">
            <label>
              <span>{mode === 'change' ? 'Starting value' : mode === 'is' ? 'Value (X)' : 'Percentage (%)'}</span>
              <input type="number" value={first} onChange={(e) => setFirst(e.target.value)} placeholder="Enter a number" />
            </label>
            <label>
              <span>{mode === 'change' ? 'New value' : mode === 'is' ? 'Total value (Y)' : 'Number (Y)'}</span>
              <input type="number" value={second} onChange={(e) => setSecond(e.target.value)} placeholder="Enter a number" />
            </label>
          </div>

          <div className="calc-result">
            <span>RESULT</span>
            {result?.error ? <strong className="calc-error">{result.error}</strong> : (
              <>
                <strong>{result ? `${cleanNumber(result.value)}${result.suffix || ''}` : 'Enter both values'}</strong>
                {result && <small>{result.label}</small>}
              </>
            )}
          </div>

          <button className="calc-reset" onClick={reset}><RotateCcw size={16} /> Reset calculator</button>
        </section>
        <p className="calc-note">Calculations happen instantly in your browser. No data is uploaded.</p>
      </div>
    </main>
  )
}
