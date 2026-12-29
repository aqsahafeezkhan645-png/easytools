
import { useMemo, useState } from 'react'
import { ArrowLeft, CalendarDays, RotateCcw, Cake, Clock3, CalendarCheck } from 'lucide-react'
import './Calculators.css'

const DAY_MS = 86400000

function dateOnly(value) {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function localDateValue(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function daysBetween(first, second) {
  return Math.round((second - first) / DAY_MS)
}

// Adds months while keeping the day valid.
function addMonthsClamped(date, amount) {
  const totalMonths = date.getUTCFullYear() * 12 + date.getUTCMonth() + amount
  const year = Math.floor(totalMonths / 12)
  const month = totalMonths % 12
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

  return new Date(Date.UTC(
    year,
    month,
    Math.min(date.getUTCDate(), lastDay)
  ))
}

function getAge(birth, today) {
  let years = today.getUTCFullYear() - birth.getUTCFullYear()

  let anniversary = addMonthsClamped(birth, years * 12)

  if (anniversary > today) {
    years--
    anniversary = addMonthsClamped(birth, years * 12)
  }

  let months =
    (today.getUTCFullYear() - anniversary.getUTCFullYear()) * 12 +
    today.getUTCMonth() - anniversary.getUTCMonth()

  let monthDate = addMonthsClamped(anniversary, months)

  if (monthDate > today) {
    months--
    monthDate = addMonthsClamped(anniversary, months)
  }

  const days = daysBetween(monthDate, today)

  return { years, months, days }
}

function getNextBirthday(birth, today) {
  const birthMonth = birth.getUTCMonth()
  const birthDay = birth.getUTCDate()

  let year = today.getUTCFullYear()

  const makeBirthday = (targetYear) => {
    const lastDay = new Date(
      Date.UTC(targetYear, birthMonth + 1, 0)
    ).getUTCDate()

    return new Date(Date.UTC(
      targetYear,
      birthMonth,
      Math.min(birthDay, lastDay)
    ))
  }

  let nextBirthday = makeBirthday(year)

  if (nextBirthday <= today) {
    year++
    nextBirthday = makeBirthday(year)
  }

  return {
    date: nextBirthday,
    days: daysBetween(today, nextBirthday)
  }
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export default function AgeCalculator() {
  const todayValue = localDateValue(new Date())

  const [birthDate, setBirthDate] = useState('')
  const [asOfDate, setAsOfDate] = useState(todayValue)

  const result = useMemo(() => {
    if (!birthDate || !asOfDate) return null

    const birth = dateOnly(birthDate)
    const today = dateOnly(asOfDate)

    if (
      Number.isNaN(birth.getTime()) ||
      Number.isNaN(today.getTime())
    ) {
      return { error: 'Please enter valid dates.' }
    }

    if (birth > today) {
      return { error: 'Date of birth cannot be after the calculation date.' }
    }

    const age = getAge(birth, today)
    const birthday = getNextBirthday(birth, today)

    return {
      ...age,
      totalDays: daysBetween(birth, today),
      nextBirthday: birthday.date,
      daysUntilBirthday: birthday.days,
    }
  }, [birthDate, asOfDate])

  const reset = () => {
    setBirthDate('')
    setAsOfDate(localDateValue(new Date()))
  }

  return (
    <main className="calc-page">
      <div className="calc-wrap">

        <button
          className="calc-back"
          onClick={() => window.location.reload()}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="calc-heading">
          <div className="calc-heading-icon">
            <CalendarDays size={25} />
          </div>

          <span>CALCULATORS</span>
          <h1>Age Calculator</h1>
          <p>
            Discover your exact age, total days lived and
            when your next birthday arrives.
          </p>
        </header>

        <section className="calc-panel">

          <div className="calc-fields">
            <label>
              <span>Date of birth</span>
              <input
                type="date"
                value={birthDate}
                max={asOfDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </label>

            <label>
              <span>Calculate age on</span>
              <input
                type="date"
                value={asOfDate}
                onChange={(e) => setAsOfDate(e.target.value)}
              />
            </label>
          </div>

          <div className="calc-result age-result">
            <span>YOUR EXACT AGE</span>

            {result?.error ? (
              <strong className="calc-error">
                {result.error}
              </strong>
            ) : result ? (
              <>
                <div className="age-numbers">
                  <div>
                    <strong>{result.years}</strong>
                    <small>Years</small>
                  </div>

                  <div>
                    <strong>{result.months}</strong>
                    <small>Months</small>
                  </div>

                  <div>
                    <strong>{result.days}</strong>
                    <small>Days</small>
                  </div>
                </div>

                <div className="age-extra-results">
                  <div>
                    <Clock3 size={18} />
                    <span>
                      <strong>
                        {result.totalDays.toLocaleString()}
                      </strong>
                      <small>Total days lived</small>
                    </span>
                  </div>

                  <div>
                    <Cake size={18} />
                    <span>
                      <strong>
                        {result.daysUntilBirthday} days
                      </strong>
                      <small>Until your next birthday</small>
                    </span>
                  </div>

                  <div>
                    <CalendarCheck size={18} />
                    <span>
                      <strong>
                        {formatDate(result.nextBirthday)}
                      </strong>
                      <small>Next birthday</small>
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <strong>Select your date of birth</strong>
            )}
          </div>

          <button className="calc-reset" onClick={reset}>
            <RotateCcw size={16} />
            Reset calculator
          </button>

        </section>

        <p className="calc-note">
          Instant calculations. Your dates stay in your browser
          and are never uploaded.
        </p>

      </div>
    </main>
  )
}
