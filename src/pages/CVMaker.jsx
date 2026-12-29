import { useEffect, useMemo, useRef, useState } from 'react'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import {
  ArrowLeft, Download, Plus, Trash2, UserRound, BriefcaseBusiness,
  GraduationCap, Wrench, Award, Eye, EyeOff, ShieldCheck,
  Palette, Sparkles, FolderKanban, Languages, ImagePlus, X,
} from 'lucide-react'
import './CareerTools.css'

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`

const blankExperience = () => ({
  id: uid(), role: '', company: '', location: '', dates: '', details: '',
})

const blankEducation = () => ({
  id: uid(), degree: '', school: '', location: '', dates: '', details: '',
})

const blankProject = () => ({
  id: uid(), name: '', link: '', details: '',
})

const themes = [
  { name: 'Chocolate', value: '#70432e' },
  { name: 'Espresso', value: '#3e2921' },
  { name: 'Terracotta', value: '#ad684d' },
  { name: 'Olive', value: '#68745a' },
  { name: 'Navy', value: '#344b62' },
]

const MAX_PHOTO_SIZE = 5 * 1024 * 1024

export default function CVMaker() {
  const [preview, setPreview] = useState(false)
  const [template, setTemplate] = useState('executive')
  const [accent, setAccent] = useState('#70432e')
  const [photo, setPhoto] = useState('')
  const [photoName, setPhotoName] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [exporting, setExporting] = useState(false)
  const [pendingExport, setPendingExport] = useState(false)

  const cvPaperRef = useRef(null)
  const exportStartedRef = useRef(false)

  const [cv, setCv] = useState({
    name: '',
    title: '',
    email: '',
    phone: '',
    location: '',
    website: '',
    linkedin: '',
    summary: '',
    skills: '',
    experience: [blankExperience()],
    education: [blankEducation()],
    projects: [blankProject()],
    certifications: '',
    languages: '',
    achievements: '',
  })

  const handlePhoto = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setPhotoError('')

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('Please choose a JPG, PNG, or WEBP image.')
      event.target.value = ''
      return
    }

    if (file.size > MAX_PHOTO_SIZE) {
      setPhotoError('Please choose an image smaller than 5 MB.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      setPhoto(String(reader.result || ''))
      setPhotoName(file.name)
    }

    reader.onerror = () => {
      setPhotoError('Could not read this image. Please try another file.')
    }

    reader.readAsDataURL(file)
  }

  const removePhoto = () => {
    setPhoto('')
    setPhotoName('')
    setPhotoError('')
  }

  const update = (field, value) => {
    setCv(current => ({ ...current, [field]: value }))
  }

  const updateList = (field, id, key, value) => {
    setCv(current => ({
      ...current,
      [field]: current[field].map(item =>
        item.id === id ? { ...item, [key]: value } : item
      ),
    }))
  }

  const addList = (field, create) => {
    setCv(current => ({
      ...current,
      [field]: [...current[field], create()],
    }))
  }

  const removeList = (field, id) => {
    setCv(current => {
      const remaining = current[field].filter(item => item.id !== id)

      // Keep one editable row in each repeatable section.
      return {
        ...current,
        [field]: remaining.length ? remaining : (
          field === 'experience'
            ? [blankExperience()]
            : field === 'education'
              ? [blankEducation()]
              : [blankProject()]
        ),
      }
    })
  }

  const skillList = useMemo(
    () => cv.skills.split(/[,;\n]/).map(s => s.trim()).filter(Boolean),
    [cv.skills]
  )

  const languageList = useMemo(
    () => cv.languages.split(/[,;\n]/).map(s => s.trim()).filter(Boolean),
    [cv.languages]
  )

  const completion = useMemo(() => {
    const checks = [
      Boolean(cv.name.trim()),
      Boolean(cv.title.trim()),
      Boolean(cv.email.trim() || cv.phone.trim()),
      Boolean(cv.summary.trim()),
      Boolean(cv.skills.trim()),
      cv.education.some(item => item.degree.trim() || item.school.trim()),
    ]

    return Math.round(
      checks.filter(Boolean).length / checks.length * 100
    )
  }, [cv])

  const exportPDF = () => {
    if (exportStartedRef.current) return

    exportStartedRef.current = true
    setExporting(true)
    setPendingExport(true)

    if (!preview) {
      setPreview(true)
    }
  }

  useEffect(() => {
    if (!pendingExport || !preview) return

    let cancelled = false

    const createPDF = async () => {
      try {
        // Wait until React has rendered the selected CV template.
        await new Promise(resolve => {
          requestAnimationFrame(() => {
            requestAnimationFrame(resolve)
          })
        })

        if (cancelled || !cvPaperRef.current) return

        const element = cvPaperRef.current

        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: element.scrollWidth,
          height: element.scrollHeight,
          windowWidth: Math.max(
            document.documentElement.clientWidth,
            element.scrollWidth
          ),
          ignoreElements: node =>
            node.classList?.contains('cv-paper-footer'),
        })

        if (cancelled) return

        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
          compress: true,
        })

        const pageWidth = 210
        const pageHeight = 297
        const margin = 0
        const printableWidth = pageWidth - margin * 2
        const printableHeight = pageHeight - margin * 2

        const pixelsPerPage = Math.floor(
          canvas.width * printableHeight / printableWidth
        )

        const pageCanvas = document.createElement('canvas')
        const pageContext = pageCanvas.getContext('2d')

        if (!pageContext) {
          throw new Error('Could not prepare the PDF page.')
        }

        pageCanvas.width = canvas.width
        pageCanvas.height = Math.min(pixelsPerPage, canvas.height)

        let pageIndex = 0
        let sourceY = 0

        while (sourceY < canvas.height) {
          if (cancelled) return

          const sliceHeight = Math.min(
            pixelsPerPage,
            canvas.height - sourceY
          )

          pageCanvas.height = sliceHeight

          pageContext.fillStyle = '#ffffff'
          pageContext.fillRect(0, 0, pageCanvas.width, sliceHeight)

          pageContext.drawImage(
            canvas,
            0,
            sourceY,
            canvas.width,
            sliceHeight,
            0,
            0,
            canvas.width,
            sliceHeight
          )

          if (pageIndex > 0) {
            pdf.addPage()
          }

          const pageImage = pageCanvas.toDataURL('image/jpeg', 0.94)
          const renderedHeight = sliceHeight * printableWidth / canvas.width

          pdf.addImage(
            pageImage,
            'JPEG',
            margin,
            margin,
            printableWidth,
            renderedHeight,
            undefined,
            'FAST'
          )

          sourceY += sliceHeight
          pageIndex += 1
        }

        const safeName = (cv.name || 'My_CV')
          .trim()
          .replace(/[^a-z0-9_-]+/gi, '_')
          .replace(/^_+|_+$/g, '') || 'My_CV'

        if (!cancelled) {
          pdf.save(`${safeName}_CV.pdf`)
        }
      } catch (error) {
        console.error('CV PDF export failed:', error)

        if (!cancelled) {
          alert(
            'Could not create the PDF. Please try again, or use a smaller profile photo.'
          )
        }
      } finally {
        if (!cancelled) {
          setPendingExport(false)
          setExporting(false)
          exportStartedRef.current = false
        }
      }
    }

    createPDF()

    return () => {
      cancelled = true
    }
  }, [pendingExport, preview, cv.name])

  return (
    <main className="career-page cv-maker-page">
      <div className="career-wrap cv-wrap">

        <button
          type="button"
          className="career-back no-print"
          onClick={() => window.history.length > 1
            ? window.history.back()
            : window.location.assign('/')}
        >
          <ArrowLeft size={17} />
          Back to all tools
        </button>

        <header className="career-heading cv-maker-heading no-print">
          <div className="career-icon">
            <Sparkles size={26} />
          </div>

          <span>CAREER TOOLS</span>

          <h1>Build a CV that gets noticed.</h1>

          <p>
            Create a polished, professional CV with beautiful layouts,
            right in your browser.
          </p>

          <div className="career-local">
            <ShieldCheck size={15} />
            Private by design · Works offline · No account required
          </div>
        </header>

        <div className="cv-builder-toolbar no-print">
          <div className="cv-progress-wrap">
            <div className="cv-progress-label">
              <span>CV completeness</span>
              <strong>{completion}%</strong>
            </div>

            <div
              className="cv-progress-track"
              role="progressbar"
              aria-valuenow={completion}
              aria-valuemin="0"
              aria-valuemax="100"
            >
              <span style={{ width: `${completion}%` }} />
            </div>
          </div>

          <div className="cv-toolbar-actions">
            <button
              type="button"
              className={!preview ? 'career-primary' : 'career-secondary'}
              onClick={() => setPreview(false)}
            >
              <EyeOff size={16} />
              Edit
            </button>

            <button
              type="button"
              className={preview ? 'career-primary' : 'career-secondary'}
              onClick={() => setPreview(true)}
            >
              <Eye size={16} />
              Preview
            </button>

            <button
              type="button"
              className="career-secondary"
              onClick={exportPDF}
              disabled={exporting}
            >
              <Download size={16} />
              {exporting ? 'Creating PDF…' : 'Export PDF'}
            </button>
          </div>
        </div>

        {!preview ? (
          <section className="career-panel cv-editor no-print">

            <div className="cv-editor-intro">
              <div>
                <span className="cv-kicker">YOUR DETAILS</span>
                <h2>Let's create your story.</h2>
                <p>
                  Complete the sections below. Open Preview to see your CV.
                </p>
              </div>

              <div className="cv-intro-mark">
                <Sparkles size={24} />
              </div>
            </div>

            <div className="cv-section-title">
              <UserRound size={18} />
              <h2>Personal information</h2>
              <span>01</span>
            </div>

            <div className="cv-photo-upload">
              <div className="cv-photo-preview">
                {photo
                  ? <img src={photo} alt="CV profile preview" />
                  : <UserRound size={28} />}
              </div>

              <div className="cv-photo-copy">
                <strong>
                  Profile photo <span>(optional)</span>
                </strong>

                <p>
                  Add a professional headshot. JPG, PNG or WEBP, up to 5 MB.
                </p>

                <div className="cv-photo-actions">
                  <label className="cv-photo-button">
                    <ImagePlus size={15} />
                    {photo ? 'Change photo' : 'Upload photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhoto}
                    />
                  </label>

                  {photo && (
                    <button
                      type="button"
                      className="cv-photo-remove"
                      onClick={removePhoto}
                    >
                      <X size={14} />
                      Remove
                    </button>
                  )}
                </div>

                {photoName && <small>{photoName}</small>}
                {photoError && (
                  <p className="cv-photo-error" role="alert">
                    {photoError}
                  </p>
                )}
              </div>
            </div>

            <div className="cv-fields">
              <label>
                <span>Full name <i>*</i></span>
                <input
                  value={cv.name}
                  onChange={e => update('name', e.target.value)}
                  placeholder="e.g. Sarah Ahmed"
                  autoComplete="name"
                />
              </label>

              <label>
                <span>Professional headline <i>*</i></span>
                <input
                  value={cv.title}
                  onChange={e => update('title', e.target.value)}
                  placeholder="e.g. Frontend Developer"
                />
              </label>

              <label>
                <span>Email address</span>
                <input
                  type="email"
                  value={cv.email}
                  onChange={e => update('email', e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </label>

              <label>
                <span>Phone number</span>
                <input
                  value={cv.phone}
                  onChange={e => update('phone', e.target.value)}
                  placeholder="+92 300 1234567"
                  autoComplete="tel"
                />
              </label>

              <label>
                <span>City / Country</span>
                <input
                  value={cv.location}
                  onChange={e => update('location', e.target.value)}
                  placeholder="Lahore, Pakistan"
                />
              </label>

              <label>
                <span>Portfolio / Website</span>
                <input
                  value={cv.website}
                  onChange={e => update('website', e.target.value)}
                  placeholder="yourportfolio.com"
                />
              </label>

              <label className="cv-field-full">
                <span>LinkedIn profile</span>
                <input
                  value={cv.linkedin}
                  onChange={e => update('linkedin', e.target.value)}
                  placeholder="linkedin.com/in/yourname"
                />
              </label>
            </div>

            <div className="cv-section-title">
              <UserRound size={18} />
              <h2>Professional summary</h2>
              <span>02</span>
            </div>

            <label className="cv-wide">
              <span>Your professional introduction</span>
              <textarea
                rows="4"
                value={cv.summary}
                onChange={e => update('summary', e.target.value)}
                placeholder="Write 3–5 strong sentences about your experience, key strengths and the value you bring. Focus on results, not just adjectives."
              />
            </label>

            <div className="cv-section-title">
              <Wrench size={18} />
              <h2>Skills & expertise</h2>
              <span>03</span>
            </div>

            <label className="cv-wide">
              <span>Skills — separate each with a comma</span>
              <textarea
                rows="3"
                value={cv.skills}
                onChange={e => update('skills', e.target.value)}
                placeholder="React, JavaScript, UI Design, Communication, Problem Solving..."
              />
            </label>

            <div className="cv-section-title">
              <BriefcaseBusiness size={18} />
              <h2>Work experience</h2>
              <span>04</span>
            </div>

            <p className="cv-helper">
              Start with your most recent role. Add measurable achievements wherever possible.
            </p>

            {cv.experience.map((item, index) => (
              <div className="cv-repeat" key={item.id}>
                <div className="cv-repeat-head">
                  <strong>Position {index + 1}</strong>
                  <button
                    type="button"
                    onClick={() => removeList('experience', item.id)}
                    aria-label={`Remove position ${index + 1}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="cv-fields">
                  <label>
                    <span>Job title</span>
                    <input
                      value={item.role}
                      onChange={e => updateList('experience', item.id, 'role', e.target.value)}
                      placeholder="e.g. Marketing Executive"
                    />
                  </label>

                  <label>
                    <span>Company / Organization</span>
                    <input
                      value={item.company}
                      onChange={e => updateList('experience', item.id, 'company', e.target.value)}
                      placeholder="Company name"
                    />
                  </label>

                  <label>
                    <span>Location</span>
                    <input
                      value={item.location}
                      onChange={e => updateList('experience', item.id, 'location', e.target.value)}
                      placeholder="City, Country / Remote"
                    />
                  </label>

                  <label>
                    <span>Dates</span>
                    <input
                      value={item.dates}
                      onChange={e => updateList('experience', item.id, 'dates', e.target.value)}
                      placeholder="Jan 2023 – Present"
                    />
                  </label>

                  <label className="cv-field-full">
                    <span>Responsibilities & achievements</span>
                    <textarea
                      rows="4"
                      value={item.details}
                      onChange={e => updateList('experience', item.id, 'details', e.target.value)}
                      placeholder={'• Led a project that improved...\n• Increased results by 20% through...\n• Collaborated with a team of...'}
                    />
                  </label>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="career-add"
              onClick={() => addList('experience', blankExperience)}
            >
              <Plus size={16} />
              Add another position
            </button>

            <div className="cv-section-title">
              <GraduationCap size={18} />
              <h2>Education</h2>
              <span>05</span>
            </div>

            {cv.education.map((item, index) => (
              <div className="cv-repeat" key={item.id}>
                <div className="cv-repeat-head">
                  <strong>Qualification {index + 1}</strong>
                  <button
                    type="button"
                    onClick={() => removeList('education', item.id)}
                    aria-label={`Remove qualification ${index + 1}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="cv-fields">
                  <label>
                    <span>Degree / Qualification</span>
                    <input
                      value={item.degree}
                      onChange={e => updateList('education', item.id, 'degree', e.target.value)}
                      placeholder="BS Computer Science"
                    />
                  </label>

                  <label>
                    <span>Institution</span>
                    <input
                      value={item.school}
                      onChange={e => updateList('education', item.id, 'school', e.target.value)}
                      placeholder="University name"
                    />
                  </label>

                  <label>
                    <span>Location</span>
                    <input
                      value={item.location}
                      onChange={e => updateList('education', item.id, 'location', e.target.value)}
                      placeholder="City, Country"
                    />
                  </label>

                  <label>
                    <span>Dates</span>
                    <input
                      value={item.dates}
                      onChange={e => updateList('education', item.id, 'dates', e.target.value)}
                      placeholder="2021 – 2025"
                    />
                  </label>

                  <label className="cv-field-full">
                    <span>Highlights (optional)</span>
                    <textarea
                      rows="2"
                      value={item.details}
                      onChange={e => updateList('education', item.id, 'details', e.target.value)}
                      placeholder="GPA, honors, relevant coursework..."
                    />
                  </label>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="career-add"
              onClick={() => addList('education', blankEducation)}
            >
              <Plus size={16} />
              Add education
            </button>

            <div className="cv-section-title">
              <FolderKanban size={18} />
              <h2>Projects</h2>
              <span>06</span>
            </div>

            {cv.projects.map((item, index) => (
              <div className="cv-repeat" key={item.id}>
                <div className="cv-repeat-head">
                  <strong>Project {index + 1}</strong>
                  <button
                    type="button"
                    onClick={() => removeList('projects', item.id)}
                    aria-label={`Remove project ${index + 1}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="cv-fields">
                  <label>
                    <span>Project name</span>
                    <input
                      value={item.name}
                      onChange={e => updateList('projects', item.id, 'name', e.target.value)}
                      placeholder="Project title"
                    />
                  </label>

                  <label>
                    <span>Project link (optional)</span>
                    <input
                      value={item.link}
                      onChange={e => updateList('projects', item.id, 'link', e.target.value)}
                      placeholder="github.com/yourproject"
                    />
                  </label>

                  <label className="cv-field-full">
                    <span>What did you build or achieve?</span>
                    <textarea
                      rows="3"
                      value={item.details}
                      onChange={e => updateList('projects', item.id, 'details', e.target.value)}
                      placeholder="Describe the goal, your contribution, tools used and outcome."
                    />
                  </label>
                </div>
              </div>
            ))}

            <button
              type="button"
              className="career-add"
              onClick={() => addList('projects', blankProject)}
            >
              <Plus size={16} />
              Add project
            </button>

            <div className="cv-section-title">
              <Award size={18} />
              <h2>Certifications & achievements</h2>
              <span>07</span>
            </div>

            <label className="cv-wide">
              <span>Certifications — one per line</span>
              <textarea
                rows="3"
                value={cv.certifications}
                onChange={e => update('certifications', e.target.value)}
                placeholder={'Google UX Design Certificate — 2024\nEmployee of the Month — 2023'}
              />
            </label>

            <label className="cv-wide">
              <span>Additional achievements (optional)</span>
              <textarea
                rows="3"
                value={cv.achievements}
                onChange={e => update('achievements', e.target.value)}
                placeholder="Awards, volunteering, leadership, publications..."
              />
            </label>

            <div className="cv-section-title">
              <Languages size={18} />
              <h2>Languages</h2>
              <span>08</span>
            </div>

            <label className="cv-wide">
              <span>Languages and proficiency</span>
              <input
                value={cv.languages}
                onChange={e => update('languages', e.target.value)}
                placeholder="English — Fluent, Urdu — Native"
              />
            </label>

            <div className="cv-design-panel">
              <div className="cv-section-title">
                <Palette size={18} />
                <h2>Design your CV</h2>
              </div>

              <div className="cv-design-options">
                <div>
                  <span className="cv-option-label">Choose a layout</span>

                  <div className="cv-template-options">
                    <button
                      type="button"
                      className={template === 'executive' ? 'selected' : ''}
                      onClick={() => setTemplate('executive')}
                    >
                      <span className="template-thumb executive-thumb">
                        <i /><i /><b /><em />
                      </span>
                      <strong>Executive</strong>
                      <small>Bold sidebar</small>
                    </button>

                    <button
                      type="button"
                      className={template === 'modern' ? 'selected' : ''}
                      onClick={() => setTemplate('modern')}
                    >
                      <span className="template-thumb modern-thumb">
                        <i /><b /><i /><em />
                      </span>
                      <strong>Modern</strong>
                      <small>Clean and airy</small>
                    </button>

                    <button
                      type="button"
                      className={template === 'classic' ? 'selected' : ''}
                      onClick={() => setTemplate('classic')}
                    >
                      <span className="template-thumb classic-thumb">
                        <i /><i /><b /><em />
                      </span>
                      <strong>Classic</strong>
                      <small>ATS-friendly</small>
                    </button>

                    <button
                      type="button"
                      className={template === 'europass' ? 'selected' : ''}
                      onClick={() => setTemplate('europass')}
                    >
                      <span className="template-thumb europass-thumb">
                        <i /><i /><b /><em />
                      </span>
                      <strong>Europass</strong>
                      <small>Blue bordered CV</small>
                    </button>
                  </div>
                </div>

                <div>
                  <span className="cv-option-label">Accent color</span>

                  <div className="cv-color-options">
                    {themes.map(theme => (
                      <button
                        type="button"
                        key={theme.value}
                        className={accent === theme.value ? 'selected' : ''}
                        style={{ '--swatch': theme.value }}
                        onClick={() => setAccent(theme.value)}
                        aria-label={theme.name}
                        title={theme.name}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="cv-bottom-actions">
              <button
                type="button"
                className="career-primary cv-preview-button"
                onClick={() => setPreview(true)}
              >
                <Sparkles size={16} />
                Preview my professional CV
              </button>
            </div>
          </section>
        ) : (
          <section
            ref={cvPaperRef}
            className={`cv-paper cv-template-${template}`}
            style={{ '--cv-accent': accent }}
          >
            {template === 'europass' ? (
              <div className="europass-document">
                <div className="europass-top-rule" />

                <header className="europass-header">
                  <div className="europass-brand">
                    <span className="europass-flag">✦</span>
                    <strong>europass</strong>
                  </div>

                  <div className="europass-person">
                    {photo
                      ? <img src={photo} alt="Profile" className="europass-photo" />
                      : (
                        <div className="europass-photo europass-photo-empty">
                          {(cv.name || 'YN').split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase()).join('')}
                        </div>
                      )}

                    <div>
                      <h1>{cv.name || 'Your Name'}</h1>
                      <p>{cv.title || 'Professional Title'}</p>
                    </div>
                  </div>

                  <div className="europass-contact">
                    {[cv.email, cv.phone, cv.location, cv.website, cv.linkedin]
                      .filter(Boolean)
                      .map((value, index) => <span key={index}>{value}</span>)}
                  </div>
                </header>

                <div className="europass-content">
                  {cv.summary && (
                    <section>
                      <h2>ABOUT ME</h2>
                      <p>{cv.summary}</p>
                    </section>
                  )}

                  {cv.experience.some(x => x.role || x.company || x.details) && (
                    <section>
                      <h2>WORK EXPERIENCE</h2>

                      {cv.experience
                        .filter(x => x.role || x.company || x.details)
                        .map(item => (
                          <article key={item.id}>
                            <div className="europass-entry-head">
                              <strong>{item.role}</strong>
                              <span>{item.dates}</span>
                            </div>
                            <div className="europass-entry-sub">
                              {[item.company, item.location].filter(Boolean).join(' · ')}
                            </div>
                            {item.details && (
                              <p className="europass-preserve">{item.details}</p>
                            )}
                          </article>
                        ))}
                    </section>
                  )}

                  {cv.education.some(x => x.degree || x.school || x.details) && (
                    <section>
                      <h2>EDUCATION AND TRAINING</h2>

                      {cv.education
                        .filter(x => x.degree || x.school || x.details)
                        .map(item => (
                          <article key={item.id}>
                            <div className="europass-entry-head">
                              <strong>{item.degree}</strong>
                              <span>{item.dates}</span>
                            </div>
                            <div className="europass-entry-sub">
                              {[item.school, item.location].filter(Boolean).join(' · ')}
                            </div>
                            {item.details && <p>{item.details}</p>}
                          </article>
                        ))}
                    </section>
                  )}

                  {skillList.length > 0 && (
                    <section>
                      <h2>SKILLS</h2>
                      <ul className="europass-skills">
                        {skillList.map((skill, index) => (
                          <li key={index}>{skill}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {cv.projects.some(x => x.name || x.details) && (
                    <section>
                      <h2>PROJECTS</h2>

                      {cv.projects
                        .filter(x => x.name || x.details)
                        .map(item => (
                          <article key={item.id}>
                            <div className="europass-entry-head">
                              <strong>{item.name}</strong>
                              {item.link && <span>{item.link}</span>}
                            </div>
                            {item.details && <p>{item.details}</p>}
                          </article>
                        ))}
                    </section>
                  )}

                  {cv.certifications.trim() && (
                    <section>
                      <h2>CERTIFICATIONS</h2>
                      {cv.certifications.split('\n').filter(Boolean).map((item, index) => (
                        <p key={index}>{item}</p>
                      ))}
                    </section>
                  )}

                  {cv.achievements.trim() && (
                    <section>
                      <h2>ADDITIONAL INFORMATION</h2>
                      {cv.achievements.split('\n').filter(Boolean).map((item, index) => (
                        <p key={index}>{item}</p>
                      ))}
                    </section>
                  )}

                  {languageList.length > 0 && (
                    <section>
                      <h2>LANGUAGES</h2>
                      <p>{languageList.join(' · ')}</p>
                    </section>
                  )}
                </div>

                <div className="europass-bottom-rule" />
              </div>
            ) : (
              <>
                {template === 'executive' && (
                  <aside className="cv-paper-sidebar">
                    {photo
                      ? <img className="cv-profile-photo" src={photo} alt="Profile" />
                      : (
                        <div className="cv-sidebar-initials">
                          {(cv.name || 'YN').split(/\s+/).slice(0, 2).map(s => s[0]?.toUpperCase()).join('')}
                        </div>
                      )}

                    <h1>{cv.name || 'Your Name'}</h1>
                    <p className="cv-sidebar-title">{cv.title || 'Professional Title'}</p>

                    <div className="cv-sidebar-rule" />

                    <h3>CONTACT</h3>
                    {[cv.email, cv.phone, cv.location, cv.website, cv.linkedin]
                      .filter(Boolean)
                      .map((value, index) => (
                        <p className="cv-contact" key={index}>{value}</p>
                      ))}

                    {skillList.length > 0 && (
                      <>
                        <h3>CORE SKILLS</h3>
                        <ul className="cv-skill-list">
                          {skillList.map((skill, index) => (
                            <li key={index}>{skill}</li>
                          ))}
                        </ul>
                      </>
                    )}

                    {languageList.length > 0 && (
                      <>
                        <h3>LANGUAGES</h3>
                        {languageList.map((language, index) => (
                          <p className="cv-contact" key={index}>{language}</p>
                        ))}
                      </>
                    )}
                  </aside>
                )}

                <div className="cv-paper-main">
                  {template !== 'executive' && (
                    <header className="cv-paper-header">
                      {photo && (
                        <img
                          className="cv-profile-photo cv-header-photo"
                          src={photo}
                          alt="Profile"
                        />
                      )}
                      <h1>{cv.name || 'Your Name'}</h1>
                      <p>{cv.title || 'Professional Title'}</p>
                      <div>
                        {[cv.email, cv.phone, cv.location, cv.website, cv.linkedin]
                          .filter(Boolean).join('  •  ')}
                      </div>
                    </header>
                  )}

                  {cv.summary && (
                    <section>
                      <h2>Profile</h2>
                      <p>{cv.summary}</p>
                    </section>
                  )}

                  {template !== 'executive' && skillList.length > 0 && (
                    <section>
                      <h2>Core Skills</h2>
                      <div className="cv-skill-pills">
                        {skillList.map((skill, index) => (
                          <span key={index}>{skill}</span>
                        ))}
                      </div>
                    </section>
                  )}

                  {cv.experience.some(x => x.role || x.company || x.details) && (
                    <section>
                      <h2>Professional Experience</h2>

                      {cv.experience
                        .filter(x => x.role || x.company || x.details)
                        .map(item => (
                          <article key={item.id}>
                            <div className="cv-paper-row">
                              <strong>{item.role}</strong>
                              <span>{item.dates}</span>
                            </div>
                            <div className="cv-paper-sub">
                              {[item.company, item.location].filter(Boolean).join(' · ')}
                            </div>
                            {item.details && (
                              <p className="cv-preserve">{item.details}</p>
                            )}
                          </article>
                        ))}
                    </section>
                  )}

                  {cv.education.some(x => x.degree || x.school || x.details) && (
                    <section>
                      <h2>Education</h2>

                      {cv.education
                        .filter(x => x.degree || x.school || x.details)
                        .map(item => (
                          <article key={item.id}>
                            <div className="cv-paper-row">
                              <strong>{item.degree}</strong>
                              <span>{item.dates}</span>
                            </div>
                            <div className="cv-paper-sub">
                              {[item.school, item.location].filter(Boolean).join(' · ')}
                            </div>
                            {item.details && <p>{item.details}</p>}
                          </article>
                        ))}
                    </section>
                  )}

                  {cv.projects.some(x => x.name || x.details) && (
                    <section>
                      <h2>Selected Projects</h2>

                      {cv.projects
                        .filter(x => x.name || x.details)
                        .map(item => (
                          <article key={item.id}>
                            <div className="cv-paper-row">
                              <strong>{item.name}</strong>
                              {item.link && <span>{item.link}</span>}
                            </div>
                            {item.details && <p>{item.details}</p>}
                          </article>
                        ))}
                    </section>
                  )}

                  {cv.certifications.trim() && (
                    <section>
                      <h2>Certifications</h2>
                      {cv.certifications.split('\n').filter(Boolean).map((item, index) => (
                        <p key={index}>{item}</p>
                      ))}
                    </section>
                  )}

                  {cv.achievements.trim() && (
                    <section>
                      <h2>Achievements & Leadership</h2>
                      {cv.achievements.split('\n').filter(Boolean).map((item, index) => (
                        <p key={index}>{item}</p>
                      ))}
                    </section>
                  )}

                  {template !== 'executive' && languageList.length > 0 && (
                    <section>
                      <h2>Languages</h2>
                      <p>{languageList.join('  •  ')}</p>
                    </section>
                  )}
                </div>

                <div className="cv-paper-footer no-print">
                  <button
                    type="button"
                    className="career-secondary"
                    onClick={() => setPreview(false)}
                  >
                    Back to edit
                  </button>

                  <button
                    type="button"
                    className="career-primary"
                    onClick={exportPDF}
                    disabled={exporting}
                  >
                    <Download size={16} />
                    {exporting ? 'Creating PDF…' : 'Export PDF'}
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        <p className="cv-privacy-note no-print">
          <ShieldCheck size={14} />
          Your CV details stay on this device. They are not uploaded to a server.
        </p>
      </div>
    </main>
  )
}