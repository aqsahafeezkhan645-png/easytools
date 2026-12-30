import { useEffect, useMemo, useState } from 'react'
import {
  Search, Image, Images, Video, Clapperboard, FileText, Calculator, QrCode,
  BriefcaseBusiness, Sparkles, ArrowUpRight, Menu, X,
  ShieldCheck, Zap, Globe2, LockKeyhole, Scan, FileImage,
  Type, Percent, CalendarDays, KeyRound, Heart, Command,
  ArrowRight, Layers3, WandSparkles, Download, Maximize2,
  GraduationCap, MoreVertical, Shuffle, Compass, Clock3,
  Keyboard, Info,
} from 'lucide-react'

import ImageCompressor from './pages/ImageCompressor'
import VideoCompressor from './pages/VideoCompressor'
import ImageResizer from './pages/ImageResizer'
import VideoResizer from './pages/VideoResizer'
import PDFMerger from './pages/PDFMerger'
import PDFSplitter from './pages/PDFSplitter'
import PDFToJPG from './pages/PDFToJPG'
import PDFCompressor from './pages/PDFCompressor'
import ImagesToPDF from './pages/ImagesToPDF'
import PercentageCalculator from './pages/PercentageCalculator'
import AgeCalculator from './pages/AgeCalculator'
import GPACalculator from './pages/GPACalculator'
import QRCodeGenerator from './pages/QRCodeGenerator'
import PasswordGenerator from './pages/PasswordGenerator'
import WordCounter from './pages/WordCounter'
import CVMaker from './pages/CVMaker'

import './App.css'

const categories = [
  {
    name: 'Image Tools',
    description: 'Compress, resize and convert images',
    icon: Images,
    count: '2 tools',
    features: ['Image Compressor', 'Image Resizer'],
  },
  {
    name: 'Video Tools',
    description: 'Compress, resize and convert videos',
    icon: Clapperboard,
    count: '2 tools',
    features: ['Video Compressor', 'Video Resizer'],
  },
  {
    name: 'PDF Tools',
    description: 'Manage and organize PDF files',
    icon: FileText,
    count: '5 tools',
    features: ['PDF Merger', 'PDF Splitter', 'PDF Compressor', 'PDF to JPG', 'Images to PDF'],
  },
  {
    name: 'Calculators',
    description: 'Quick calculations for everyday life',
    icon: Calculator,
    count: '3 tools',
    features: ['Percentage Calculator', 'Age Calculator', 'GPA Calculator'],
  },
  {
    name: 'QR Generator',
    description: 'QR Code Generator · Password Generator · Password Notebook',
    icon: QrCode,
    count: '3 tools',
    features: ['QR Code Generator', 'Password Generator', 'Password Notebook'],
  },
  {
    name: 'Career Tools',
    description: 'Create your CV and improve your writing',
    icon: BriefcaseBusiness,
    count: '2 tools',
    features: ['CV Maker', 'Word Counter'],
  },
]

const tools = [
  {
    id: 1,
    name: 'Image Compressor',
    description: 'Reduce image file size while keeping good quality.',
    category: 'Image Tools',
    icon: Image,
    tag: 'Popular',
    color: 'lavender',
  },
  {
    id: 3,
    name: 'Image Resizer',
    description: 'Set custom width and height, keep the original proportions with aspect-ratio control, preview the resized image, and download it. Your image is processed locally in your browser.',
    category: 'Image Tools',
    icon: Scan,
    tag: 'New',
    color: 'peach',
  },
  {
    id: 2,
    name: 'Video Compressor',
    description: 'Reduce video file size while keeping good quality.',
    category: 'Video Tools',
    icon: Video,
    tag: 'New',
    color: 'peach',
  },
  {
    id: 15,
    name: 'Video Resizer',
    description: 'Set custom video width and height, choose a resolution, maintain the original aspect ratio, preview your output settings, and resize videos locally in your browser without uploading them to a server.',
    category: 'Video Tools',
    icon: Maximize2,
    tag: 'New',
    color: 'lavender',
  },
  {
    id: 5,
    name: 'PDF Merger',
    description: 'Combine multiple PDF files into one document.',
    category: 'PDF Tools',
    icon: Layers3,
    tag: 'New',
    color: 'peach',
  },
  {
    id: 6,
    name: 'PDF Splitter',
    description: 'Extract selected pages from a PDF document.',
    category: 'PDF Tools',
    icon: FileText,
    tag: 'New',
    color: 'lavender',
  },
  {
    id: 7,
    name: 'PDF to JPG',
    description: 'Convert PDF pages into high-quality JPG images. Select pages, adjust quality, preview, and download each image.',
    category: 'PDF Tools',
    icon: FileImage,
    tag: 'New',
    color: 'sage',
  },
  {
    id: 19,
    name: 'PDF Compressor',
    description: 'Reduce PDF file size by optimizing page images locally in your browser.',
    category: 'PDF Tools',
    icon: Download,
    tag: 'New',
    color: 'sage',
  },
  {
    id: 17,
    name: 'Images to PDF',
    description: 'Combine multiple images into one PDF document.',
    category: 'PDF Tools',
    icon: Images,
    tag: 'New',
    color: 'lavender',
  },
  {
    id: 8,
    name: 'QR Code Generator',
    description: 'Create QR codes for links and text.',
    category: 'QR Generator',
    icon: QrCode,
    tag: 'New',
    color: 'lavender',
  },
  {
    id: 9,
    name: 'Password Generator',
    description: 'Generate strong and secure passwords.',
    category: 'QR Generator',
    icon: KeyRound,
    tag: 'New',
    color: 'sage',
  },
  {
    id: 20,
    name: 'Password Notebook',
    description: 'Save, organize, search and manage passwords in your private encrypted notebook.',
    category: 'QR Generator',
    icon: LockKeyhole,
    tag: 'New',
    color: 'peach',
  },
  {
    id: 10,
    name: 'Percentage Calculator',
    description: 'Calculate percentages quickly and easily.',
    category: 'Calculators',
    icon: Percent,
    tag: 'New',
    color: 'peach',
  },
  {
    id: 11,
    name: 'Age Calculator',
    description: 'Calculate your age in years, months and days.',
    category: 'Calculators',
    icon: CalendarDays,
    tag: 'New',
    color: 'lavender',
  },
  {
    id: 18,
    name: 'GPA Calculator',
    description: 'Calculate your GPA and academic performance.',
    category: 'Calculators',
    icon: GraduationCap,
    tag: 'New',
    color: 'sage',
  },
  {
    id: 12,
    name: 'Word Counter',
    description: 'Count words, characters and reading time.',
    category: 'Career Tools',
    icon: Type,
    tag: 'New',
    color: 'sage',
  },
  {
    id: 13,
    name: 'CV Maker',
    description: 'Create a professional CV with a simple editor.',
    category: 'Career Tools',
    icon: BriefcaseBusiness,
    tag: 'New',
    color: 'peach',
  },
]

function App() {
  const [search, setSearch] = useState('')
  const [activeCategory, setActiveCategory] = useState('All Tools')
  const [expandedCategory, setExpandedCategory] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [darkMode, setDarkMode] = useState(false)
  const [activeTool, setActiveTool] = useState(null)
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const filteredTools = useMemo(() => tools.filter((tool) => {
    const matchesCategory = activeCategory === 'All Tools' || tool.category === activeCategory
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || [tool.name, tool.description, tool.category]
      .some((value) => value.toLowerCase().includes(query))
    return matchesCategory && matchesSearch
  }), [search, activeCategory])

  const goToTools = () => {
    setActiveCategory('All Tools')
    document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })
  }

  const chooseCategory = (category) => {
    setActiveCategory(category)
    setSearch('')
    setMenuOpen(false)
    document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })
  }

  const openRandomTool = () => {
    const pick = tools[Math.floor(Math.random() * tools.length)]
    setQuickMenuOpen(false)
    openTool(pick)
  }

  const showNotice = (message) => {
    setNotice(message)
    setQuickMenuOpen(false)
    window.setTimeout(() => setNotice(''), 3200)
  }

  const openTool = (tool) => {
    if (!tool) return

    const availableTools = [
      'Image Compressor', 'Video Compressor', 'Image Resizer', 'Video Resizer',
      'PDF Merger', 'PDF Splitter', 'PDF to JPG', 'PDF Compressor',
      'Images to PDF', 'Percentage Calculator', 'Age Calculator',
      'GPA Calculator', 'QR Code Generator', 'Password Generator',
      'Password Notebook', 'Word Counter', 'CV Maker',
    ]

    if (availableTools.includes(tool.name)) {
      setActiveTool(tool.name)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      alert(`${tool.name} is coming soon!`)
    }
  }

  if (activeTool === 'Image Compressor') return <ImageCompressor />
  if (activeTool === 'Video Compressor') return <VideoCompressor />
  if (activeTool === 'Image Resizer') return <ImageResizer />
  if (activeTool === 'Video Resizer') return <VideoResizer />
  if (activeTool === 'PDF Merger') return <PDFMerger />
  if (activeTool === 'PDF Splitter') return <PDFSplitter />
  if (activeTool === 'PDF to JPG') return <PDFToJPG />
  if (activeTool === 'PDF Compressor') return <PDFCompressor />
  if (activeTool === 'Images to PDF') return <ImagesToPDF />
  if (activeTool === 'Percentage Calculator') return <PercentageCalculator />
  if (activeTool === 'Age Calculator') return <AgeCalculator />
  if (activeTool === 'GPA Calculator') return <GPACalculator />
  if (activeTool === 'QR Code Generator') return <QRCodeGenerator />
  if (activeTool === 'Password Generator') return <PasswordGenerator initialTab="generate" standalone />
  if (activeTool === 'Password Notebook') return <PasswordGenerator initialTab="notebook" standalone />
  if (activeTool === 'Word Counter') return <WordCounter />
  if (activeTool === 'CV Maker') return <CVMaker />

  const trendingNames = ['Image Compressor', 'Video Compressor', 'Images to PDF', 'CV Maker']
  const trendingTools = trendingNames.map((name) => tools.find((tool) => tool.name === name)).filter(Boolean)

  return (
    <div className={`app-shell ${darkMode ? 'dark-theme' : ''}`}>
      <header className="site-header">
        <div className="header-inner">
          <a href="#home" className="brand" aria-label="EasyTools home">
            <span className="brand-mark"><Command size={21} /></span>
            <span className="brand-copy">
              <span className="brand-name">Easy<span>Tools</span></span>
              <small>Everyday Digital Tools</small>
            </span>
          </a>

          <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`}>
            <a className="nav-active" href="#home" onClick={() => setMenuOpen(false)}>Home</a>
            <a href="#categories" onClick={() => setMenuOpen(false)}>Categories</a>
            <a href="#tools" onClick={() => setMenuOpen(false)}>All Tools</a>
            <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          </nav>

          <div className="header-actions">
            <button className="header-icon" aria-label="Go to search" onClick={() => {
              document.getElementById('hero-search-input')?.focus()
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}><Search size={18} /></button>
            <button className="header-icon" aria-label="Toggle dark mode" onClick={() => setDarkMode((value) => !value)}>
              {darkMode ? <Sparkles size={18} /> : <span className="moon-icon">☾</span>}
            </button>
            <button className="menu-toggle" onClick={() => setMenuOpen((value) => !value)} aria-label="Toggle navigation">
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <section className="category-section" id="categories" aria-labelledby="categories-title">
          <div className="category-section-heading">
            <div>
              <span className="section-kicker">BROWSE BY CATEGORY</span>
              <h2 id="categories-title">What do you want to do today?</h2>
            </div>
            <span className="category-total">6 tool categories ✦</span>
          </div>

          <div className="category-grid">
            {categories.map((category, index) => {
              const Icon = category.icon
              const isExpanded = expandedCategory === category.name
              const categoryTools = category.features
                .map((feature) => tools.find((tool) => tool.name === feature))
                .filter(Boolean)
              return (
                <div
                  key={category.name}
                  className={`category-item ${isExpanded ? 'category-item-expanded' : ''}`}
                  onMouseEnter={() => {
                    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setExpandedCategory(category.name)
                  }}
                  onMouseLeave={() => {
                    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) setExpandedCategory(null)
                  }}
                >
                  <button
                    type="button"
                    className={`category-card category-card-${index + 1}`}
                    onClick={() => setExpandedCategory((current) => current === category.name ? null : category.name)}
                    aria-label={`${isExpanded ? 'Close' : 'Open'} ${category.name} tools`}
                    aria-expanded={isExpanded}
                    aria-controls={`category-tools-${index}`}
                  >
                    <span className="category-icon-wrap"><Icon size={18} strokeWidth={1.9} /></span>
                    <h3>{category.name}</h3>
                    <p>{category.description}</p>
                    <span className="category-count">{category.count}</span>
                    <span className={`category-expand-indicator ${isExpanded ? 'is-open' : ''}`} aria-hidden="true">⌄</span>
                  </button>
                  <div id={`category-tools-${index}`} className={`category-tools-panel ${isExpanded ? 'is-open' : ''}`} aria-hidden={!isExpanded}>
                    {categoryTools.map((tool) => {
                      const ToolIcon = tool.icon
                      return (
                        <button
                          type="button"
                          key={tool.id}
                          className="category-tool-link"
                          tabIndex={isExpanded ? 0 : -1}
                          onClick={() => openTool(tool)}
                        >
                          <span className="category-tool-icon"><ToolIcon size={17} /></span>
                          <span>{tool.name}</span>
                          <ArrowUpRight size={16} className="category-tool-arrow" />
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="hero-section" id="home">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={15} /> YOUR EVERYDAY DIGITAL TOOLKIT</span>
            <h1>Everyday Problems.<br /><span>Simple Solutions.</span></h1>
            <p className="hero-description">Free, fast and easy-to-use online tools for your everyday digital tasks.</p>

            <form className="hero-search" onSubmit={(event) => {
              event.preventDefault()
              goToTools()
            }}>
              <Search size={21} />
              <input
                id="hero-search-input"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setActiveCategory('All Tools')
                }}
                placeholder="Search for a tool... (e.g. compress image, make CV, merge PDF)"
              />
              <button type="submit">Search <ArrowRight size={17} /></button>
            </form>

            <div className="hero-benefits">
              <span><ShieldCheck size={16} /> Privacy focused</span>
              <span><Zap size={16} /> Fast & simple</span>
              <span><Globe2 size={16} /> Works Online</span>
            </div>
          </div>

          <div className="hero-decoration">
            <div className="hero-orbit"></div>

            <div className="hero-tool-panel">
              <div className="panel-top">
                <span></span><span></span><span></span><b>EasyTools</b>

                <div className="panel-menu-wrap">
                  <button
                    className="panel-more"
                    aria-label="Open EasyTools quick menu"
                    aria-expanded={quickMenuOpen}
                    onClick={() => setQuickMenuOpen((open) => !open)}
                  >
                    <MoreVertical size={19} />
                  </button>

                  {quickMenuOpen && (
                    <div className="quick-menu">
                      <div className="quick-menu-heading">Quick actions</div>
                      <button onClick={openRandomTool}>
                        <Shuffle size={16} /> Surprise me
                        <span>Try a random tool</span>
                      </button>
                      <button onClick={() => {
                        setQuickMenuOpen(false)
                        goToTools()
                      }}>
                        <Compass size={16} /> Explore all tools
                        <span>Browse the full collection</span>
                      </button>
                      <button onClick={() => {
                        setQuickMenuOpen(false)
                        chooseCategory('PDF Tools')
                      }}>
                        <Clock3 size={16} /> Quick PDF desk
                        <span>Open PDF utilities</span>
                      </button>
                      <button onClick={() => showNotice('EasyTools keeps the experience simple: choose a tool, add your file or details, then download your result.')}>
                        <Info size={16} /> How it works
                        <span>A 10-second guide</span>
                      </button>
                      <button onClick={() => showNotice('Tip: use the search bar to find a tool by name or task. You can also choose a category shortcut.')}>
                        <Keyboard size={16} /> Quick tip
                        <span>Find tools faster</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="panel-title">Make things<br /><em>easier.</em></div>
              <div className="panel-progress"><i /></div>
              <div className="panel-caption">Pick a shortcut to get started</div>

              <div className="panel-apps">
                <button className="app-pdf" onClick={() => chooseCategory('PDF Tools')} aria-label="Open PDF tools">
                  <FileText size={23} /><small>PDF</small>
                </button>
                <button className="app-image" onClick={() => chooseCategory('Image Tools')} aria-label="Open image tools">
                  <Image size={23} /><small>Images</small>
                </button>
                <button className="app-video" onClick={() => chooseCategory('Video Tools')} aria-label="Open video tools">
                  <Video size={23} /><small>Video</small>
                </button>
                <button className="app-calc" onClick={() => chooseCategory('Calculators')} aria-label="Open calculators">
                  <Calculator size={23} /><small>Calc</small>
                </button>
                <button className="app-qr" onClick={() => chooseCategory('QR Generator')} aria-label="Open QR and generators">
                  <QrCode size={23} /><small>QR & more</small>
                </button>
                <button className="app-career" onClick={() => chooseCategory('Career Tools')} aria-label="Open career tools">
                  <BriefcaseBusiness size={23} /><small>Career</small>
                </button>
              </div>
            </div>

            <span className="deco-spark deco-one">✦</span>
            <span className="deco-spark deco-two">✧</span>
          </div>
        </section>

        <section className="trending-section" aria-labelledby="trending-title">
          <div className="section-heading trending-heading">
            <div><h2 id="trending-title">Trending Tools</h2></div>
            <button className="outline-link" onClick={goToTools}>Explore all <ArrowRight size={18} /></button>
          </div>

          <div className="trending-grid">
            {trendingTools.map((tool, index) => {
              const Icon = tool.name === 'Images to PDF' ? Images : tool.icon
              return (
                <button
                  key={tool.id}
                  className={`trending-card ${index === 3 ? 'featured-card' : ''}`}
                  onClick={() => openTool(tool)}
                  title={`Open ${tool.name}`}
                >
                  <span className="trending-icon"><Icon size={31} strokeWidth={1.8} /></span>
                  <h3>{tool.name}</h3>
                </button>
              )
            })}
          </div>
        </section>

        <section className="all-tools-section" id="tools">
          <div className="section-heading">
            <div>
              <span className="section-kicker">THE COMPLETE COLLECTION</span>
              <h2>Explore All Tools</h2>
              <p>Choose a category or search to find exactly what you need.</p>
            </div>
          </div>

          <div className="tools-controls">
            <div className="tool-filters">
              {['All Tools', ...categories.map((category) => category.name)].map((category) => (
                <button
                  key={category}
                  className={activeCategory === category ? 'filter-active' : ''}
                  onClick={() => {
                    setActiveCategory(category)
                    setSearch('')
                  }}
                >
                  {category}
                </button>
              ))}
            </div>

            <label className="tools-search">
              <Search size={17} />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setActiveCategory('All Tools')
                }}
                placeholder="Search tools..."
              />
              {search && (
                <button onClick={() => setSearch('')} aria-label="Clear search">
                  <X size={16} />
                </button>
              )}
            </label>
          </div>

          <div className="tool-grid">
            {filteredTools.map((tool) => {
              const Icon = tool.icon
              const isAvailable = true

              return (
                <button className="tool-card" key={tool.id} onClick={() => openTool(tool)}>
                  <span className={`tool-icon ${tool.color}`}><Icon size={24} /></span>
                  <span className="tool-tag">{tool.name === 'Image Compressor' ? 'Popular' : isAvailable ? 'Available' : 'Coming soon'}</span>
                  <h3>{tool.name}</h3>
                  <p>{tool.description}</p>
                  <span className="tool-card-link">{isAvailable ? 'Open tool' : 'Coming soon'} <ArrowUpRight size={17} /></span>
                </button>
              )
            })}
          </div>

          {filteredTools.length === 0 && (
            <div className="empty-state">
              <Search size={28} />
              <h3>No tools found</h3>
              <p>Try another search or category.</p>
              <button onClick={() => {
                setSearch('')
                setActiveCategory('All Tools')
              }}>Clear filters</button>
            </div>
          )}
        </section>

        <section className="about-section" id="about">
          <div className="about-panel">
            <div>
              <span className="section-kicker">A LITTLE ABOUT EASYTOOLS</span>
              <h2>Useful digital tools,<br /><em>made simple.</em></h2>
              <p>EasyTools brings everyday online utilities together in one clean, easy-to-use place. No complicated setup — just choose a tool and get things done.</p>
              <button className="about-button" onClick={goToTools}>Explore all tools <ArrowRight size={17} /></button>
            </div>

            <div className="about-stats">
              <strong>100%</strong><span>Free to use</span>
              <strong>One place</strong><span>For everyday tasks</span>
            </div>
          </div>
        </section>
      </main>

      {notice && (
        <div className="easytools-toast" role="status">
          <Sparkles size={17} />
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss message"><X size={16} /></button>
        </div>
      )}

      <footer className="site-footer">
        <div className="footer-main">
          <a href="#home" className="brand">
            <span className="brand-mark"><Command size={21} /></span>
            <span className="brand-copy">
              <span className="brand-name">Easy<span>Tools</span></span>
              <small>Everyday Digital Tools</small>
            </span>
          </a>

          <nav className="footer-links">
            <a href="#home">Home</a>
            <a href="#categories">Categories</a>
            <a href="#tools">All Tools</a>
            <a href="#about">About</a>
          </nav>

          <p>Everyday problems. Simple solutions.</p>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} EasyTools. All rights reserved.</div>
      </footer>
    </div>
  )
}

export default App