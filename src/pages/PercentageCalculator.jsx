
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  Calculator,
  RotateCcw,
  Percent,
  TrendingUp,
  Divide,
  CheckCircle2,
} from 'lucide-react'
import './Calculators.css'

const modes = [
  { id: 'of', label: 'X% of Y', icon: Percent },
  { id: 'is', label: 'X is what % of Y?', icon: Divide },
  { id: 'change', label: 'Percentage change', icon: TrendingUp },
]

function cleanNumber(value) {
  if (!Number.isFinite(value)) return '—'

  return Number(value.toFixed(6)).toLocaleString(undefined, {
    maximumFractionDigits: 6,
  })
}

export default function PercentageCalculator() {
  const [mode, setMode] = useState('of')
  const [first, setFirst] = useState('20')
  const [second, setSecond] = useState('150')

  const result = useMemo(() => {
    const a = Number(first)
    const b = Number(second)

    if (
      first.trim() === '' ||
      second.trim() === '' ||
      !Number.isFinite(a) ||
      !Number.isFinite(b)
    ) {
      return null
    }

    if (mode === 'of') {
      return {
        value: (a / 100) * b,
        label: `${cleanNumber(a)}% of ${cleanNumber(b)}`,
      }
    }

    if (mode === 'is') {
      if (b === 0) {
        return { error: 'The second value cannot be zero.' }
      }

      return {
        value: (a / b) * 100,
        suffix: '%',
        label: `${cleanNumber(a)} is what percentage of ${cleanNumber(b)}?`,
      }
    }

    if (a === 0) {
      return {
        error: 'The starting value cannot be zero when calculating percentage change.',
      }
    }

    return {
      value: ((b - a) / Math.abs(a)) * 100,
      suffix: '%',
      label: `Change from ${cleanNumber(a)} to ${cleanNumber(b)}`,
    }
  }, [mode, first, second])

  const reset = () => {
    setMode('of')
    setFirst('20')
    setSecond('150')
  }

  const activeMode = modes.find((item) => item.id === mode)

  return (
    <main className="calc-page">
      <div className="calc-wrap">

        <button
          className="calc-back"
          type="button"
          onClick={() => window.location.reload()}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="calc-heading">
          <div className="calc-heading-icon">
            <Calculator size={25} />
          </div>

          <span>CALCULATORS</span>
          <h1>Percentage Calculator</h1>
          <p>
            Calculate percentages, find proportions, and measure percentage
            changes instantly.
          </p>

          <div className="calc-privacy">
            <CheckCircle2 size={16} />
            Instant calculations · No data uploaded
          </div>
        </header>

        <section className="calc-panel">

          <div className="calc-panel-heading">
            <h2>Choose calculation type</h2>
            <p>Select what you want to calculate.</p>
          </div>

          <div className="calc-tabs">
            {modes.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.id}
                  type="button"
                  className={mode === item.id ? 'active' : ''}
                  onClick={() => setMode(item.id)}
                  aria-pressed={mode === item.id}
                >
                  <Icon size={17} />
                  {item.label}
                </button>
              )
            })}
          </div>

          <div className="calc-fields">
            <label>
              <span>
                {mode === 'change'
                  ? 'Starting value'
                  : mode === 'is'
                    ? 'Value (X)'
                    : 'Percentage (%)'}
              </span>

              <input
                type="number"
                value={first}
                onChange={(event) => setFirst(event.target.value)}
                placeholder="Enter a number"
                step="any"
              />
            </label>

            <label>
              <span>
                {mode === 'change'
                  ? 'New value'
                  : mode === 'is'
                    ? 'Total value (Y)'
                    : 'Number (Y)'}
              </span>

              <input
                type="number"
                value={second}
                onChange={(event) => setSecond(event.target.value)}
                placeholder="Enter a number"
                step="any"
              />
            </label>
          </div>

          <div className="calc-result">
            <div className="calc-result-top">
              <span>YOUR RESULT</span>
              <div className="calc-result-icon">
                <Calculator size={18} />
              </div>
            </div>

            {result?.error ? (
              <strong className="calc-error">{result.error}</strong>
            ) : (
              <>
                <strong className="calc-result-value">
                  {result
                    ? `${cleanNumber(result.value)}${result.suffix || ''}`
                    : 'Enter both values'}
                </strong>

                {result && (
                  <small className="calc-result-description">
                    {result.label}
                  </small>
                )}
              </>
            )}
          </div>

          <div className="calc-active-mode">
            <span>Calculation type</span>
            <strong>{activeMode?.label}</strong>
          </div>

          <button
            className="calc-reset"
            type="button"
            onClick={reset}
          >
            <RotateCcw size={16} />
            Reset calculator
          </button>
        </section>

        <p className="calc-note">
          All calculations happen instantly in your browser.
          Your values are never uploaded.
        </p>

      </div>
    </main>
  )
}
