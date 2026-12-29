import { useEffect, useMemo, useRef, useState } from 'react'
import { jsPDF } from 'jspdf'
import html2canvas from 'html2canvas'
import {
  ArrowLeft, Download, Plus, Trash2, UserRound, BriefcaseBusiness,
  GraduationCap, Wrench, Award, Eye, EyeOff, Printer, ShieldCheck,
  Palette, Sparkles, Globe, FolderKanban, Languages, Heart, Link2, ImagePlus, X,
} from 'lucide-react'
import './CareerTools.css'

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`
const blankExperience = () => ({ id: uid(), role: '', company: '', location: '', dates: '', details: '' })
const blankEducation = () => ({ id: uid(), degree: '', school: '', location: '', dates: '', details: '' })
const blankProject = () => ({ id: uid(), name: '', link: '', details: '' })

const themes = [
  { name: 'Midnight', value: '#27364b' },
  { name: 'Royal violet', value: '#7565a8' },
  { name: 'Forest', value: '#477363' },
  { name: 'Terracotta', value: '#b66d55' },
  { name: 'Ocean', value: '#397b91' },
]

export default function CVMaker() {
  const [preview, setPreview] = useState(false)
  const [template, setTemplate] = useState('executive')
  const [accent, setAccent] = useState('#7565a8')
  const [photo, setPhoto] = useState('')
  const [photoName, setPhotoName] = useState('')
  const [exporting, setExporting] = useState(false)
  const [pendingExport, setPendingExport] = useState(false)
  const cvPaperRef = useRef(null)
  const [cv, setCv] = useState({
    name: '', title: '', email: '', phone: '', location: '', website: '', linkedin: '',
    summary: '', skills: '', experience: [blankExperience()], education: [blankEducation()],
    projects: [blankProject()], certifications: '', languages: '', achievements: '',
  })

  const handlePhoto = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please choose an image file.')
      event.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Please choose an image smaller than 5 MB.')
      event.target.value = ''
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setPhoto(String(reader.result || ''))
      setPhotoName(file.name)
    }
    reader.onerror = () => alert('Could not read this image. Please try another file.')
    reader.readAsDataURL(file)
  }

  const removePhoto = () => {
    setPhoto('')
    setPhotoName('')
  }

  const update = (field, value) => setCv(current => ({ ...current, [field]: value }))
  const updateList = (field, id, key, value) => setCv(current => ({
    ...current, [field]: current[field].map(item => item.id === id ? { ...item, [key]: value } : item),
  }))
  const addList = (field, create) => setCv(current => ({ ...current, [field]: [...current[field], create()] }))
  const removeList = (field, id) => setCv(current => ({
    ...current, [field]: current[field].filter(item => item.id !== id),
  }))

  const completion = useMemo(() => {
    const checks = [
      Boolean(cv.name.trim()), Boolean(cv.title.trim()), Boolean(cv.email.trim() || cv.phone.trim()),
      Boolean(cv.summary.trim()), Boolean(cv.skills.trim()),
      cv.education.some(x => x.degree.trim() || x.school.trim()),
    ]
    return Math.round(checks.filter(Boolean).length / checks.length * 100)
  }, [cv])

  const exportPDF = () => {
    if (exporting) return
    setExporting(true)
    setPendingExport(true)
    if (!preview) setPreview(true)
  }

  useEffect(() => {
    if (!pendingExport || !preview) return

    let cancelled = false

    const createPDF = async () => {
      try {
        // Wait for React to render the selected CV layout before capturing it.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        if (cancelled || !cvPaperRef.current) return

        const element = cvPaperRef.current
        const canvas = await html2canvas(element, {
          scale: 2,
          useCORS: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: element.scrollWidth,
          height: element.scrollHeight,
          windowWidth: Math.max(document.documentElement.clientWidth, element.scrollWidth),
          ignoreElements: node => node.classList?.contains('cv-paper-footer'),
        })

        if (cancelled) return

        const imageData = canvas.toDataURL('image/jpeg', 0.96)
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
        const pageWidth = 210
        const pageHeight = 297
        const imageHeight = (canvas.height * pageWidth) / canvas.width
        const pageCount = Math.max(1, Math.ceil(imageHeight / pageHeight))

        for (let page = 0; page < pageCount; page += 1) {
          if (page > 0) pdf.addPage()
          pdf.addImage(imageData, 'JPEG', 0, -(page * pageHeight), pageWidth, imageHeight, undefined, 'FAST')
        }

        const safeName = (cv.name || 'My_CV')
          .trim()
          .replace(/[^a-z0-9_-]+/gi, '_')
          .replace(/^_+|_+$/g, '') || 'My_CV'

        pdf.save(`${safeName}_CV.pdf`)
      } catch (error) {
        console.error('CV PDF export failed:', error)
        alert('Could not create the PDF. Please try again, or use a smaller profile photo.')
      } finally {
        if (!cancelled) {
          setPendingExport(false)
          setExporting(false)
        }
      }
    }

    createPDF()

    return () => {
      cancelled = true
    }
  }, [pendingExport, preview, cv.name])
  const skillList = cv.skills.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)
  const languages = cv.languages.split(/[,;\n]/).map(s => s.trim()).filter(Boolean)

  return (
    <main className="career-page cv-maker-page">
      <div className="career-wrap cv-wrap">
        <button className="career-back no-print" onClick={() => window.location.reload()}>
          <ArrowLeft size={17}/> Back to all tools
        </button>

        <header className="career-heading cv-maker-heading no-print">
          <div className="career-icon"><Sparkles size={26}/></div>
          <span>CAREER TOOLS</span>
          <h1>Build a CV that gets noticed.</h1>
          <p>A polished, professional CV with beautiful layouts — made right in your browser.</p>
          <div className="career-local"><ShieldCheck size={15}/> Private by design · Works offline · No account required</div>
        </header>

        <div className="cv-builder-toolbar no-print">
          <div className="cv-progress-wrap">
            <div className="cv-progress-label"><span>CV completeness</span><strong>{completion}%</strong></div>
            <div className="cv-progress-track"><span style={{ width: `${completion}%` }}/></div>
          </div>
          <div className="cv-toolbar-actions">
            <button className={!preview ? 'career-primary' : 'career-secondary'} onClick={() => setPreview(false)}><EyeOff size={16}/> Edit</button>
            <button className={preview ? 'career-primary' : 'career-secondary'} onClick={() => setPreview(true)}><Eye size={16}/> Preview</button>
            <button className="career-secondary" onClick={exportPDF} disabled={exporting}><Download size={16}/> {exporting ? 'Creating PDF…' : 'Export PDF'}</button>
          </div>
        </div>

        {!preview ? (
          <section className="career-panel cv-editor no-print">
            <div className="cv-editor-intro">
              <div><span className="cv-kicker">YOUR DETAILS</span><h2>Let's create your story.</h2><p>Complete the sections below. Your CV preview updates when you open Preview.</p></div>
              <div className="cv-intro-mark"><Sparkles size={24}/></div>
            </div>

            <div className="cv-section-title"><UserRound size={18}/><h2>Personal information</h2><span>01</span></div>
            <div className="cv-photo-upload">
              <div className="cv-photo-preview">
                {photo ? <img src={photo} alt="CV profile preview" /> : <UserRound size={28} />}
              </div>
              <div className="cv-photo-copy">
                <strong>Profile photo <span>(optional)</span></strong>
                <p>Add a professional headshot. JPG, PNG or WEBP, up to 5 MB.</p>
                <div className="cv-photo-actions">
                  <label className="cv-photo-button">
                    <ImagePlus size={15} /> {photo ? 'Change photo' : 'Upload photo'}
                    <input type="file" accept="image/png,image/jpeg,image/webp,image/*" onChange={handlePhoto} />
                  </label>
                  {photo && <button type="button" className="cv-photo-remove" onClick={removePhoto}><X size={14}/> Remove</button>}
                </div>
                {photoName && <small>{photoName}</small>}
              </div>
            </div>
            <div className="cv-fields">
              <label><span>Full name <i>*</i></span><input value={cv.name} onChange={e => update('name', e.target.value)} placeholder="e.g. Sarah Ahmed"/></label>
              <label><span>Professional headline <i>*</i></span><input value={cv.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Frontend Developer"/></label>
              <label><span>Email address</span><input type="email" value={cv.email} onChange={e => update('email', e.target.value)} placeholder="you@example.com"/></label>
              <label><span>Phone number</span><input value={cv.phone} onChange={e => update('phone', e.target.value)} placeholder="+92 300 1234567"/></label>
              <label><span>City / Country</span><input value={cv.location} onChange={e => update('location', e.target.value)} placeholder="Lahore, Pakistan"/></label>
              <label><span>Portfolio / Website</span><input value={cv.website} onChange={e => update('website', e.target.value)} placeholder="yourportfolio.com"/></label>
              <label className="cv-field-full"><span>LinkedIn profile</span><input value={cv.linkedin} onChange={e => update('linkedin', e.target.value)} placeholder="linkedin.com/in/yourname"/></label>
            </div>

            <div className="cv-section-title"><UserRound size={18}/><h2>Professional summary</h2><span>02</span></div>
            <label className="cv-wide"><span>Your professional introduction</span><textarea rows="4" value={cv.summary} onChange={e => update('summary', e.target.value)} placeholder="Write 3–5 strong sentences about your experience, key strengths and the value you bring. Focus on results, not just adjectives."/></label>

            <div className="cv-section-title"><Wrench size={18}/><h2>Skills & expertise</h2><span>03</span></div>
            <label className="cv-wide"><span>Skills — separate each with a comma</span><textarea rows="3" value={cv.skills} onChange={e => update('skills', e.target.value)} placeholder="React, JavaScript, UI Design, Communication, Problem Solving..."/></label>

            <div className="cv-section-title"><BriefcaseBusiness size={18}/><h2>Work experience</h2><span>04</span></div>
            <p className="cv-helper">Start with your most recent role. Add measurable achievements wherever possible.</p>
            {cv.experience.map((item, index) => (
              <div className="cv-repeat" key={item.id}>
                <div className="cv-repeat-head"><strong>Position {index + 1}</strong><button onClick={() => removeList('experience', item.id)} disabled={cv.experience.length === 1} aria-label="Remove experience"><Trash2 size={15}/></button></div>
                <div className="cv-fields">
                  <label><span>Job title</span><input value={item.role} onChange={e => updateList('experience', item.id, 'role', e.target.value)} placeholder="e.g. Marketing Executive"/></label>
                  <label><span>Company / Organization</span><input value={item.company} onChange={e => updateList('experience', item.id, 'company', e.target.value)} placeholder="Company name"/></label>
                  <label><span>Location</span><input value={item.location} onChange={e => updateList('experience', item.id, 'location', e.target.value)} placeholder="City, Country / Remote"/></label>
                  <label><span>Dates</span><input value={item.dates} onChange={e => updateList('experience', item.id, 'dates', e.target.value)} placeholder="Jan 2023 – Present"/></label>
                  <label className="cv-field-full"><span>Responsibilities & achievements</span><textarea rows="4" value={item.details} onChange={e => updateList('experience', item.id, 'details', e.target.value)} placeholder="• Led a project that improved...&#10;• Increased results by 20% through...&#10;• Collaborated with a team of..."/></label>
                </div>
              </div>
            ))}
            <button className="career-add" onClick={() => addList('experience', blankExperience)}><Plus size={16}/> Add another position</button>

            <div className="cv-section-title"><GraduationCap size={18}/><h2>Education</h2><span>05</span></div>
            {cv.education.map((item, index) => (
              <div className="cv-repeat" key={item.id}>
                <div className="cv-repeat-head"><strong>Qualification {index + 1}</strong><button onClick={() => removeList('education', item.id)} disabled={cv.education.length === 1} aria-label="Remove education"><Trash2 size={15}/></button></div>
                <div className="cv-fields">
                  <label><span>Degree / Qualification</span><input value={item.degree} onChange={e => updateList('education', item.id, 'degree', e.target.value)} placeholder="BS Computer Science"/></label>
                  <label><span>Institution</span><input value={item.school} onChange={e => updateList('education', item.id, 'school', e.target.value)} placeholder="University name"/></label>
                  <label><span>Location</span><input value={item.location} onChange={e => updateList('education', item.id, 'location', e.target.value)} placeholder="City, Country"/></label>
                  <label><span>Dates</span><input value={item.dates} onChange={e => updateList('education', item.id, 'dates', e.target.value)} placeholder="2021 – 2025"/></label>
                  <label className="cv-field-full"><span>Highlights (optional)</span><textarea rows="2" value={item.details} onChange={e => updateList('education', item.id, 'details', e.target.value)} placeholder="GPA, honors, relevant coursework..."/></label>
                </div>
              </div>
            ))}
            <button className="career-add" onClick={() => addList('education', blankEducation)}><Plus size={16}/> Add education</button>

            <div className="cv-section-title"><FolderKanban size={18}/><h2>Projects</h2><span>06</span></div>
            {cv.projects.map((item, index) => (
              <div className="cv-repeat" key={item.id}>
                <div className="cv-repeat-head"><strong>Project {index + 1}</strong><button onClick={() => removeList('projects', item.id)} disabled={cv.projects.length === 1} aria-label="Remove project"><Trash2 size={15}/></button></div>
                <div className="cv-fields">
                  <label><span>Project name</span><input value={item.name} onChange={e => updateList('projects', item.id, 'name', e.target.value)} placeholder="Project title"/></label>
                  <label><span>Project link (optional)</span><input value={item.link} onChange={e => updateList('projects', item.id, 'link', e.target.value)} placeholder="github.com/yourproject"/></label>
                  <label className="cv-field-full"><span>What did you build or achieve?</span><textarea rows="3" value={item.details} onChange={e => updateList('projects', item.id, 'details', e.target.value)} placeholder="Describe the goal, your contribution, tools used and outcome."/></label>
                </div>
              </div>
            ))}
            <button className="career-add" onClick={() => addList('projects', blankProject)}><Plus size={16}/> Add project</button>

            <div className="cv-section-title"><Award size={18}/><h2>Certifications & achievements</h2><span>07</span></div>
            <label className="cv-wide"><span>One achievement per line</span><textarea rows="3" value={cv.certifications} onChange={e => update('certifications', e.target.value)} placeholder="Google UX Design Certificate — 2024&#10;Employee of the Month — 2023"/></label>
            <label className="cv-wide"><span>Additional achievements (optional)</span><textarea rows="3" value={cv.achievements} onChange={e => update('achievements', e.target.value)} placeholder="Awards, volunteering, leadership, publications..."/></label>

            <div className="cv-section-title"><Languages size={18}/><h2>Languages</h2><span>08</span></div>
            <label className="cv-wide"><span>Languages and proficiency</span><input value={cv.languages} onChange={e => update('languages', e.target.value)} placeholder="English — Fluent, Urdu — Native"/></label>

            <div className="cv-design-panel">
              <div className="cv-section-title"><Palette size={18}/><h2>Design your CV</h2></div>
              <div className="cv-design-options">
                <div><span className="cv-option-label">Choose a layout</span><div className="cv-template-options">
                  <button className={template === 'executive' ? 'selected' : ''} onClick={() => setTemplate('executive')}><span className="template-thumb executive-thumb"><i/><i/><b/><em/></span><strong>Executive</strong><small>Bold sidebar</small></button>
                  <button className={template === 'modern' ? 'selected' : ''} onClick={() => setTemplate('modern')}><span className="template-thumb modern-thumb"><i/><b/><i/><em/></span><strong>Modern</strong><small>Clean and airy</small></button>
                  <button className={template === 'classic' ? 'selected' : ''} onClick={() => setTemplate('classic')}><span className="template-thumb classic-thumb"><i/><i/><b/><em/></span><strong>Classic</strong><small>ATS-friendly</small></button>
                  <button className={template === 'europass' ? 'selected' : ''} onClick={() => setTemplate('europass')}><span className="template-thumb europass-thumb"><i/><i/><b/><em/></span><strong>Europass</strong><small>Blue bordered CV</small></button>
                </div></div>
                <div><span className="cv-option-label">Accent color</span><div className="cv-color-options">{themes.map(theme => <button key={theme.value} className={accent === theme.value ? 'selected' : ''} style={{ '--swatch': theme.value }} onClick={() => setAccent(theme.value)} aria-label={theme.name} title={theme.name}/>)}</div></div>
              </div>
            </div>

            <div className="cv-bottom-actions">
              <button className="career-primary cv-preview-button" onClick={() => setPreview(true)}><Sparkles size={16}/> Preview my professional CV</button>
            </div>
          </section>
        ) : (
          <section ref={cvPaperRef} className={`cv-paper cv-template-${template}`} style={{ '--cv-accent': accent }}>
            {template === 'europass' ? (
              <div className="europass-document">
                <div className="europass-top-rule" />
                <header className="europass-header">
                  <div className="europass-brand"><span className="europass-flag">✦</span><strong>europass</strong></div>
                  <div className="europass-person">
                    {photo ? <img src={photo} alt="Profile" className="europass-photo" /> : <div className="europass-photo europass-photo-empty">{(cv.name || 'YN').split(/\s+/).slice(0,2).map(s => s[0]?.toUpperCase()).join('')}</div>}
                    <div><h1>{cv.name || 'Your Name'}</h1><p>{cv.title || 'Professional Title'}</p></div>
                  </div>
                  <div className="europass-contact">{[cv.email, cv.phone, cv.location, cv.website, cv.linkedin].filter(Boolean).map((v, i) => <span key={i}>{v}</span>)}</div>
                </header>
                <div className="europass-content">
                  {cv.summary && <section><h2>ABOUT ME</h2><p>{cv.summary}</p></section>}
                  {cv.experience.some(x => x.role || x.company || x.details) && <section><h2>WORK EXPERIENCE</h2>{cv.experience.filter(x => x.role || x.company || x.details).map(x => <article key={x.id}><div className="europass-entry-head"><strong>{x.role}</strong><span>{x.dates}</span></div><div className="europass-entry-sub">{[x.company, x.location].filter(Boolean).join(' · ')}</div>{x.details && <p className="europass-preserve">{x.details}</p>}</article>)}</section>}
                  {cv.education.some(x => x.degree || x.school || x.details) && <section><h2>EDUCATION AND TRAINING</h2>{cv.education.filter(x => x.degree || x.school || x.details).map(x => <article key={x.id}><div className="europass-entry-head"><strong>{x.degree}</strong><span>{x.dates}</span></div><div className="europass-entry-sub">{[x.school, x.location].filter(Boolean).join(' · ')}</div>{x.details && <p>{x.details}</p>}</article>)}</section>}
                  {skillList.length > 0 && <section><h2>SKILLS</h2><ul className="europass-skills">{skillList.map((s, i) => <li key={i}>{s}</li>)}</ul></section>}
                  {cv.projects.some(x => x.name || x.details) && <section><h2>PROJECTS</h2>{cv.projects.filter(x => x.name || x.details).map(x => <article key={x.id}><div className="europass-entry-head"><strong>{x.name}</strong>{x.link && <span>{x.link}</span>}</div>{x.details && <p>{x.details}</p>}</article>)}</section>}
                  {cv.certifications.trim() && <section><h2>CERTIFICATIONS</h2>{cv.certifications.split('\n').filter(Boolean).map((x, i) => <p key={i}>{x}</p>)}</section>}
                  {cv.achievements.trim() && <section><h2>ADDITIONAL INFORMATION</h2>{cv.achievements.split('\n').filter(Boolean).map((x, i) => <p key={i}>{x}</p>)}</section>}
                  {languages.length > 0 && <section><h2>LANGUAGES</h2><p>{languages.join(' · ')}</p></section>}
                </div>
                <div className="europass-bottom-rule" />
              </div>
            ) : <>
            {template === 'executive' && (
              <aside className="cv-paper-sidebar">
                {photo ? <img className="cv-profile-photo" src={photo} alt="Profile" /> : <div className="cv-sidebar-initials">{(cv.name || 'YN').split(/\s+/).slice(0,2).map(s => s[0]?.toUpperCase()).join('')}</div>}
                <h1>{cv.name || 'Your Name'}</h1><p className="cv-sidebar-title">{cv.title || 'Professional Title'}</p>
                <div className="cv-sidebar-rule"/>
                <h3>CONTACT</h3>
                {[cv.email, cv.phone, cv.location, cv.website, cv.linkedin].filter(Boolean).map((v,i)=><p className="cv-contact" key={i}>{v}</p>)}
                {skillList.length > 0 && <><h3>CORE SKILLS</h3><ul className="cv-skill-list">{skillList.map((s,i)=><li key={i}>{s}</li>)}</ul></>}
                {languages.length > 0 && <><h3>LANGUAGES</h3>{languages.map((s,i)=><p className="cv-contact" key={i}>{s}</p>)}</>}
              </aside>
            )}
            <div className="cv-paper-main">
              {template !== 'executive' && <header className="cv-paper-header">{photo && <img className="cv-profile-photo cv-header-photo" src={photo} alt="Profile" />}<h1>{cv.name || 'Your Name'}</h1><p>{cv.title || 'Professional Title'}</p><div>{[cv.email,cv.phone,cv.location,cv.website,cv.linkedin].filter(Boolean).join('  •  ')}</div></header>}
              {cv.summary && <section><h2>Profile</h2><p>{cv.summary}</p></section>}
              {template !== 'executive' && skillList.length > 0 && <section><h2>Core Skills</h2><div className="cv-skill-pills">{skillList.map((s,i)=><span key={i}>{s}</span>)}</div></section>}
              {cv.experience.some(x=>x.role||x.company||x.details) && <section><h2>Professional Experience</h2>{cv.experience.filter(x=>x.role||x.company||x.details).map(x=><article key={x.id}><div className="cv-paper-row"><strong>{x.role}</strong><span>{x.dates}</span></div><div className="cv-paper-sub">{[x.company,x.location].filter(Boolean).join(' · ')}</div>{x.details&&<p className="cv-preserve">{x.details}</p>}</article>)}</section>}
              {cv.education.some(x=>x.degree||x.school||x.details) && <section><h2>Education</h2>{cv.education.filter(x=>x.degree||x.school||x.details).map(x=><article key={x.id}><div className="cv-paper-row"><strong>{x.degree}</strong><span>{x.dates}</span></div><div className="cv-paper-sub">{[x.school,x.location].filter(Boolean).join(' · ')}</div>{x.details&&<p>{x.details}</p>}</article>)}</section>}
              {cv.projects.some(x=>x.name||x.details) && <section><h2>Selected Projects</h2>{cv.projects.filter(x=>x.name||x.details).map(x=><article key={x.id}><div className="cv-paper-row"><strong>{x.name}</strong>{x.link&&<span>{x.link}</span>}</div>{x.details&&<p>{x.details}</p>}</article>)}</section>}
              {cv.certifications.trim() && <section><h2>Certifications</h2>{cv.certifications.split('\n').filter(Boolean).map((x,i)=><p key={i}>{x}</p>)}</section>}
              {cv.achievements.trim() && <section><h2>Achievements & Leadership</h2>{cv.achievements.split('\n').filter(Boolean).map((x,i)=><p key={i}>{x}</p>)}</section>}
              {template !== 'executive' && languages.length > 0 && <section><h2>Languages</h2><p>{languages.join('  •  ')}</p></section>}
            </div>
            <div className="cv-paper-footer no-print">
              <button className="career-secondary" onClick={() => setPreview(false)}>Back to edit</button>
              <button className="career-primary" onClick={exportPDF} disabled={exporting}><Download size={16}/> {exporting ? 'Creating PDF…' : 'Export PDF'}</button>
            </div>
            </>}
          </section>
        )}
        <p className="cv-privacy-note no-print"><ShieldCheck size={14}/> Your CV details stay on this device. They are not uploaded to a server.</p>
      </div>
    </main>
  )
}