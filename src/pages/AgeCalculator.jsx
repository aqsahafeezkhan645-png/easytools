import { useMemo, useState } from 'react'
import { ArrowLeft, CalendarDays, RotateCcw } from 'lucide-react'
import './Calculators.css'

function getAge(birth, today) {
  let years = today.getFullYear() - birth.getFullYear()
  let months = today.getMonth() - birth.getMonth()
  let days = today.getDate() - birth.getDate()

  if (days < 0) {
    months -= 1
    const daysInPreviousMonth = new Date(today.getFullYear(), today.getMonth(), 0).getDate()
    days += daysInPreviousMonth
  }
  if (months < 0) {
    years -= 1
    months += 12
  }
  return { years, months, days }
}

function dateOnly(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function localDateValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function AgeCalculator() {
  const todayValue = localDateValue(new Date())
  const [birthDate, setBirthDate] = useState('')
  const [asOfDate, setAsOfDate] = useState(todayValue)

  const result = useMemo(() => {
    if (!birthDate || !asOfDate) return null
    const birth = dateOnly(birthDate)
    const today = dateOnly(asOfDate)
    if (Number.isNaN(birth.getTime()) || Number.isNaN(today.getTime())) return { error: 'Please enter valid dates.' }
    if (birth > today) return { error: 'Date of birth cannot be after the selected calculation date.' }

    const age = getAge(birth, today)
    const nextBirthday = new Date(today.getFullYear(), birth.getMonth(), birth.getDate())
    if (nextBirthday <= today) nextBirthday.setFullYear(today.getFullYear() + 1)
    const daysUntilBirthday = Math.round((Date.UTC(nextBirthday.getFullYear(), nextBirthday.getMonth(), nextBirthday.getDate()) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86400000)

    return { ...age, nextBirthday, daysUntilBirthday }
  }, [birthDate, asOfDate])

  const reset = () => {
    setBirthDate('')
    setAsOfDate(localDateValue(new Date()))
  }

  return (
    <main className="calc-page">
      <div className="calc-wrap">
        <button className="calc-back" onClick={() => window.location.reload()}><ArrowLeft size={17} /> Back to all tools</button>
        <header className="calc-heading">
          <div className="calc-heading-icon"><CalendarDays size={25} /></div>
          <span>CALCULATORS</span>
          <h1>Age Calculator</h1>
          <p>Find your exact age in years, months and days.</p>
        </header>

        <section className="calc-panel">
          <div className="calc-fields">
            <label>
              <span>Date of birth</span>
              <input type="date" value={birthDate} max={asOfDate} onChange={(e) => setBirthDate(e.target.value)} />
            </label>
            <label>
              <span>Calculate age on</span>
              <input type="date" value={asOfDate} onChange={(e) => setAsOfDate(e.target.value)} />
            </label>
          </div>

          <div className="calc-result age-result">
            <span>YOUR AGE</span>
            {result?.error ? <strong className="calc-error">{result.error}</strong> : result ? (
              <>
                <div className="age-numbers">
                  <div><strong>{result.years}</strong><small>Years</small></div>
                  <div><strong>{result.months}</strong><small>Months</small></div>
                  <div><strong>{result.days}</strong><small>Days</small></div>
                </div>
                <small className="age-next">Next birthday: {result.nextBirthday.toLocaleDateString()} · {result.daysUntilBirthday} days away</small>
              </>
            ) : <strong>Select your date of birth</strong>}
          </div>

          <button className="calc-reset" onClick={reset}><RotateCcw size={16} /> Reset calculator</button>
        </section>
        <p className="calc-note">Your dates are calculated locally in your browser and are not uploaded.</p>
      </div>
    </main>
  )
}
