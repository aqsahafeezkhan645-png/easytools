import { useMemo, useState } from 'react'
import {
  ArrowLeft, GraduationCap, Plus, Trash2, Calculator,
  RotateCcw, CheckCircle2, Info,
} from 'lucide-react'
import './GPACalculator.css'

const gradeBands = [
  { grade: 'A+', min: 90, max: 100, lowGP: 4.00, highGP: 4.00, performance: 'Outstanding' },
  { grade: 'A', min: 85, max: 89.999999, lowGP: 3.75, highGP: 3.95, performance: 'Excellent' },
  { grade: 'A-', min: 80, max: 84.999999, lowGP: 3.50, highGP: 3.70, performance: 'Very Good' },
  { grade: 'B+', min: 75, max: 79.999999, lowGP: 3.25, highGP: 3.45, performance: 'Good' },
  { grade: 'B', min: 70, max: 74.999999, lowGP: 3.00, highGP: 3.20, performance: 'Above Average' },
  { grade: 'B-', min: 65, max: 69.999999, lowGP: 2.75, highGP: 2.95, performance: 'Average' },
  { grade: 'C+', min: 60, max: 64.999999, lowGP: 2.50, highGP: 2.70, performance: 'Satisfactory' },
  { grade: 'C', min: 55, max: 59.999999, lowGP: 2.25, highGP: 2.45, performance: 'Pass' },
  { grade: 'C-', min: 50, max: 54.999999, lowGP: 2.00, highGP: 2.20, performance: 'Minimum Pass' },
  { grade: 'F', min: 0, max: 49.999999, lowGP: 0, highGP: 0, performance: 'Fail' },
]

const makeSubject = () => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  name: '',
  total: '',
  obtained: '',
  credits: '',
  status: 'Completed',
})

const round2 = (number) => Math.round((number + Number.EPSILON) * 100) / 100
const show2 = (number) => Number(number).toFixed(2)

function getGrade(percent) {
  const band = gradeBands.find((item) => percent >= item.min && percent <= item.max)
  if (!band) return { grade: '—', gp: 0, performance: '—' }
  if (band.grade === 'A+' || band.grade === 'F') {
    return { grade: band.grade, gp: band.lowGP, performance: band.performance }
  }
  // Linear interpolation across the percentage band.
  const progress = Math.max(0, Math.min(1, (percent - band.min) / 4))
  const gp = band.lowGP + progress * (band.highGP - band.lowGP)
  return { grade: band.grade, gp: round2(gp), performance: band.performance }
}

function subjectResult(subject) {
  const total = Number(subject.total)
  const obtained = Number(subject.obtained)
  const credits = Number(subject.credits)
  if (subject.total === '' || subject.obtained === '' || subject.credits === '' ||
      !Number.isFinite(total) || !Number.isFinite(obtained) || !Number.isFinite(credits) ||
      total <= 0 || obtained < 0 || obtained > total || credits <= 0) return null
  const percentage = (obtained / total) * 100
  const grade = getGrade(percentage)
  return { percentage, ...grade, weighted: grade.gp * credits, credits }
}

export default function GPACalculator() {
  const [subjects, setSubjects] = useState([makeSubject()])
  const [previousCGPA, setPreviousCGPA] = useState('')
  const [previousCredits, setPreviousCredits] = useState('')
  const [showCGPA, setShowCGPA] = useState(false)

  const updateSubject = (id, field, value) => {
    setSubjects((current) => current.map((subject) =>
      subject.id === id ? { ...subject, [field]: value } : subject
    ))
    setShowCGPA(false)
  }

  const addSubject = () => {
    setSubjects((current) => [...current, makeSubject()])
    setShowCGPA(false)
  }

  const removeSubject = (id) => {
    setSubjects((current) => current.length === 1 ? current : current.filter((subject) => subject.id !== id))
    setShowCGPA(false)
  }

  const calculated = useMemo(() => {
    const rows = subjects.map((subject) => ({ subject, result: subjectResult(subject) }))
    const counted = rows.filter(({ subject, result }) =>
      result && subject.status === 'Completed'
    )
    const totalMarks = counted.reduce((sum, { subject }) => sum + Number(subject.total), 0)
    const obtainedMarks = counted.reduce((sum, { subject }) => sum + Number(subject.obtained), 0)
    const credits = counted.reduce((sum, { result }) => sum + result.credits, 0)
    const weightedPoints = counted.reduce((sum, { result }) => sum + result.weighted, 0)
    const semesterGPA = credits ? weightedPoints / credits : null
    const semesterPercentage = totalMarks ? (obtainedMarks / totalMarks) * 100 : null
    const semesterGrade = semesterPercentage === null ? null : getGrade(semesterPercentage)
    return { rows, counted, totalMarks, obtainedMarks, credits, weightedPoints, semesterGPA, semesterPercentage, semesterGrade }
  }, [subjects])

  const previousValid = previousCGPA !== '' && previousCredits !== '' &&
    Number.isFinite(Number(previousCGPA)) && Number(previousCGPA) >= 0 &&
    Number(previousCGPA) <= 4 && Number(previousCredits) >= 0 &&
    Number.isFinite(Number(previousCredits))

  const cumulative = showCGPA && previousValid && calculated.semesterGPA !== null
    ? (Number(previousCGPA) * Number(previousCredits) + calculated.weightedPoints) /
      (Number(previousCredits) + calculated.credits || 1)
    : null

  const resetAll = () => {
    setSubjects([makeSubject()])
    setPreviousCGPA('')
    setPreviousCredits('')
    setShowCGPA(false)
  }

  return (
    <main className="gpa-page">
      <div className="gpa-wrap">
        <button className="gpa-back" onClick={() => window.location.reload()}>
          <ArrowLeft size={17} /> Back to all tools
        </button>

        <header className="gpa-heading">
          <div className="gpa-heading-icon"><GraduationCap size={26} /></div>
          <span>CALCULATORS</span>
          <h1>GPA & CGPA Calculator</h1>
          <p>Calculate subject grades, semester GPA and cumulative CGPA.</p>
          <div className="gpa-offline"><CheckCircle2 size={16} /> Fully offline · Your academic data stays on this device</div>
        </header>

        <section className="gpa-panel">
          <div className="gpa-section-title">
            <div><span className="gpa-step">STEP 1</span><h2>Enter your subjects</h2></div>
            <span className="gpa-muted">{subjects.length} subject{subjects.length === 1 ? '' : 's'}</span>
          </div>
          <p className="gpa-description">Enter the total marks, obtained marks and credit hours for each subject. The grade and grade points are calculated automatically.</p>

          <div className="gpa-subject-list">
            {calculated.rows.map(({ subject, result }, index) => (
              <article className="gpa-subject-card" key={subject.id}>
                <div className="gpa-subject-head">
                  <strong>Subject {index + 1}</strong>
                  <button className="gpa-icon-button" onClick={() => removeSubject(subject.id)} disabled={subjects.length === 1} title="Remove subject"><Trash2 size={16} /></button>
                </div>
                <div className="gpa-fields">
                  <label className="gpa-field gpa-name-field">
                    <span>Subject name</span>
                    <input value={subject.name} onChange={(e) => updateSubject(subject.id, 'name', e.target.value)} placeholder={`Subject ${index + 1}`} />
                  </label>
                  <label className="gpa-field">
                    <span>Total marks</span>
                    <input type="number" min="1" value={subject.total} onChange={(e) => updateSubject(subject.id, 'total', e.target.value)} placeholder="100" />
                  </label>
                  <label className="gpa-field">
                    <span>Obtained marks</span>
                    <input type="number" min="0" value={subject.obtained} onChange={(e) => updateSubject(subject.id, 'obtained', e.target.value)} placeholder="85" />
                  </label>
                  <label className="gpa-field">
                    <span>Credit hours</span>
                    <input type="number" min="0.5" step="0.5" value={subject.credits} onChange={(e) => updateSubject(subject.id, 'credits', e.target.value)} placeholder="3" />
                  </label>
                  <label className="gpa-field">
                    <span>Course status</span>
                    <select value={subject.status} onChange={(e) => updateSubject(subject.id, 'status', e.target.value)}>
                      <option value="Completed">Completed</option>
                      <option value="W">Withdrawn (W)</option>
                      <option value="I">Incomplete (I)</option>
                    </select>
                  </label>
                </div>

                <div className="gpa-subject-result">
                  {subject.status !== 'Completed' ? (
                    <span className="gpa-excluded">{subject.status === 'W' ? 'Withdrawn — excluded from GPA' : 'Incomplete — excluded until completed'}</span>
                  ) : result ? (
                    <>
                      <div><small>Percentage</small><strong>{show2(result.percentage)}%</strong></div>
                      <div><small>Letter grade</small><strong>{result.grade}</strong></div>
                      <div><small>Grade points</small><strong>{show2(result.gp)}</strong></div>
                      <div><small>Weighted points</small><strong>{show2(result.weighted)}</strong></div>
                    </>
                  ) : <span className="gpa-hint">Enter valid marks and credit hours to calculate this subject.</span>}
                </div>
                {subject.status === 'Completed' && subject.total !== '' && subject.obtained !== '' &&
                  (Number(subject.total) <= 0 || Number(subject.obtained) < 0 || Number(subject.obtained) > Number(subject.total)) && (
                    <p className="gpa-validation">Obtained marks must be between 0 and total marks.</p>
                  )}
              </article>
            ))}
          </div>

          <button className="gpa-add-button" onClick={addSubject}><Plus size={17} /> Add another subject</button>

          <div className="gpa-summary">
            <span className="gpa-step">STEP 2 · CURRENT SEMESTER</span>
            <h2>Semester result</h2>
            <div className="gpa-summary-grid">
              <div><small>Total obtained marks</small><strong>{calculated.obtainedMarks.toLocaleString()}</strong></div>
              <div><small>Total marks</small><strong>{calculated.totalMarks.toLocaleString()}</strong></div>
              <div><small>Overall percentage</small><strong>{calculated.semesterPercentage === null ? '—' : `${show2(calculated.semesterPercentage)}%`}</strong></div>
              <div><small>Semester grade</small><strong>{calculated.semesterGrade?.grade || '—'}</strong></div>
              <div><small>Counted credit hours</small><strong>{show2(calculated.credits)}</strong></div>
              <div className="gpa-highlight"><small>Semester GPA</small><strong>{calculated.semesterGPA === null ? '—' : show2(calculated.semesterGPA)}</strong></div>
            </div>
            <p className="gpa-formula">Semester GPA = Total weighted grade points ÷ counted credit hours</p>
          </div>

          <div className="gpa-summary gpa-cgpa-section">
            <span className="gpa-step">STEP 3 · CUMULATIVE RESULT</span>
            <h2>Previous academic record</h2>
            <p className="gpa-description">Enter your CGPA and total completed credit hours from previous semesters. If this is your first semester, enter 0 for both.</p>
            <div className="gpa-fields gpa-previous-fields">
              <label className="gpa-field">
                <span>Previous CGPA (out of 4.00)</span>
                <input type="number" min="0" max="4" step="0.01" value={previousCGPA} onChange={(e) => { setPreviousCGPA(e.target.value); setShowCGPA(false) }} placeholder="e.g. 3.45" />
              </label>
              <label className="gpa-field">
                <span>Previous completed credit hours</span>
                <input type="number" min="0" step="0.5" value={previousCredits} onChange={(e) => { setPreviousCredits(e.target.value); setShowCGPA(false) }} placeholder="e.g. 30" />
              </label>
            </div>
            <button className="gpa-calculate-button" disabled={!previousValid || calculated.semesterGPA === null} onClick={() => setShowCGPA(true)}>
              <Calculator size={17} /> Calculate CGPA
            </button>
            {showCGPA && cumulative !== null && (
              <div className="gpa-cgpa-result">
                <span>UPDATED CUMULATIVE GPA</span>
                <strong>{show2(cumulative)} <small>/ 4.00</small></strong>
                <p>({show2(Number(previousCGPA))} × {show2(Number(previousCredits))} + {show2(calculated.semesterGPA)} × {show2(calculated.credits)}) ÷ {show2(Number(previousCredits) + calculated.credits)}</p>
              </div>
            )}
          </div>

          <div className="gpa-scale">
            <div className="gpa-scale-heading"><Info size={17} /><strong>Grading scale used</strong></div>
            <div className="gpa-scale-table">
              <div className="gpa-scale-row gpa-scale-header"><span>Grade</span><span>Percentage</span><span>Grade points</span></div>
              {gradeBands.map((band) => (
                <div className="gpa-scale-row" key={band.grade}>
                  <strong>{band.grade}</strong>
                  <span>{band.grade === 'A+' ? '90% and above' : band.grade === 'F' ? 'Below 50%' : `${band.min}–${band.min + 4}%`}</span>
                  <span>{band.lowGP.toFixed(2)}{band.lowGP !== band.highGP ? `–${band.highGP.toFixed(2)}` : ''}</span>
                </div>
              ))}
            </div>
            <p>For grades with a grade-point range, points are interpolated linearly within the percentage band. W and I courses are excluded until applicable.</p>
          </div>

          <button className="gpa-reset" onClick={resetAll}><RotateCcw size={16} /> Reset all entries</button>
        </section>

        <p className="gpa-footer-note">All calculations run locally in your browser. No subjects, marks or CGPA details are uploaded or stored.</p>
      </div>
    </main>
  )
}
