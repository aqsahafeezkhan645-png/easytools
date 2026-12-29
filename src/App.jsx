import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Image,
  Images,
  Video,
  FileText,
  Calculator,
  QrCode,
  BriefcaseBusiness,
  Sparkles,
  ArrowUpRight,
  Menu,
  X,
  ShieldCheck,
  Zap,
  Globe2,
  LockKeyhole,
  Scan,
  FileImage,
  Type,
  Percent,
  CalendarDays,
  KeyRound,
  Heart,
  Command,
  ArrowRight,
  Layers3,
  WandSparkles,
  Download,
  Maximize2,
  GraduationCap,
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
    icon: Image,
    count: '2 tools',
    features: ['Image Compressor', 'Image Resizer'],
  },
  {
    name: 'Video Tools',
    description: 'Compress, resize and convert videos',
    icon: Video,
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
    name: 'QR & Generators',
    description: 'QR Code Generator · Password Generator · Password Notebook',
    icon: QrCode,
    count: '3 tools',
    features: ['QR Code Generator', 'Password Generator', 'Password Notebook'],
  },
  {
    name: 'Career Tools',
    description: 'Helpful tools for your career',
    icon: BriefcaseBusiness,
    count: '2 tools',
    features: ['Word Counter', 'CV Maker'],
  },
]

const tools = [
  // IMAGE TOOLS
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
  // VIDEO TOOLS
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

  // PDF TOOLS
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

  // QR & GENERATORS
  {
    id: 8,
    name: 'QR Code Generator',
    description: 'Create QR codes for links and text.',
    category: 'QR & Generators',
    icon: QrCode,
    tag: 'New',
    color: 'lavender',
  },
  {
    id: 9,
    name: 'Password Generator',
    description: 'Generate strong and secure passwords.',
    category: 'QR & Generators',
    icon: KeyRound,
    tag: 'New',
    color: 'sage',
  },
  {
    id: 20,
    name: 'Password Notebook',
    description: 'Save, organize, search and manage passwords in your private encrypted notebook.',
    category: 'QR & Generators',
    icon: LockKeyhole,
    tag: 'New',
    color: 'peach',
  },

  // CALCULATORS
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

  // CAREER TOOLS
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
  const [menuOpen, setMenuOpen] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [installPrompt, setInstallPrompt] = useState(null)
  const [activeTool, setActiveTool] = useState(null)

  useEffect(() => {
    const handleOnline = () => setOnline(true)
    const handleOffline = () => setOnline(false)

    const handleInstallPrompt = (event) => {
      event.preventDefault()
      setInstallPrompt(event)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('beforeinstallprompt', handleInstallPrompt)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt)
    }
  }, [])

  const filteredTools = useMemo(() => {
    return tools.filter((tool) => {
      const matchesCategory =
        activeCategory === 'All Tools' ||
        tool.category === activeCategory

      const matchesSearch =
        tool.name.toLowerCase().includes(search.toLowerCase()) ||
        tool.description.toLowerCase().includes(search.toLowerCase()) ||
        tool.category.toLowerCase().includes(search.toLowerCase())

      return matchesCategory && matchesSearch
    })
  }, [search, activeCategory])

  const goToTools = () => {
    setActiveCategory('All Tools')
    setSearch('')

    document.getElementById('tools')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  const chooseCategory = (category) => {
    setActiveCategory(category)
    setSearch('')
    setMenuOpen(false)

    document.getElementById('tools')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  const handleInstall = async () => {
    if (!installPrompt) return

    installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(null)
  }

  // These tools are functional for now
  const openTool = (tool) => {
    if (
      tool.name === 'Image Compressor' ||
      tool.name === 'Video Compressor' ||
      tool.name === 'Image Resizer' ||
      tool.name === 'Video Resizer' ||
      tool.name === 'PDF Merger' ||
      tool.name === 'PDF Splitter' ||
      tool.name === 'PDF to JPG' ||
      tool.name === 'PDF Compressor' ||
      tool.name === 'Images to PDF' ||
      tool.name === 'Percentage Calculator' ||
      tool.name === 'Age Calculator' ||
      tool.name === 'GPA Calculator' ||
      tool.name === 'QR Code Generator' ||
      tool.name === 'Password Generator' ||
      tool.name === 'Password Notebook' ||
      tool.name === 'Word Counter' ||
      tool.name === 'CV Maker'
    ) {
      setActiveTool(tool.name)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }

    alert(`${tool.name} is coming soon! We are working on this tool.`)
  }

  // Display selected working tools
  if (activeTool === 'Image Compressor') {
    return <ImageCompressor />
  }

  if (activeTool === 'Video Compressor') {
    return <VideoCompressor />
  }

  if (activeTool === 'Image Resizer') {
    return <ImageResizer />
  }

  if (activeTool === 'Video Resizer') {
    return <VideoResizer />
  }

  if (activeTool === 'PDF Merger') {
    return <PDFMerger />
  }

  if (activeTool === 'PDF Splitter') {
    return <PDFSplitter />
  }

  if (activeTool === 'PDF to JPG') {
    return <PDFToJPG />
  }

  if (activeTool === 'PDF Compressor') {
    return <PDFCompressor />
  }

  if (activeTool === 'Images to PDF') {
    return <ImagesToPDF />
  }

  if (activeTool === 'Percentage Calculator') {
    return <PercentageCalculator />
  }

  if (activeTool === 'Age Calculator') {
    return <AgeCalculator />
  }

  if (activeTool === 'GPA Calculator') {
    return <GPACalculator />
  }

  if (activeTool === 'QR Code Generator') {
    return <QRCodeGenerator />
  }

  if (activeTool === 'Password Generator') {
    return <PasswordGenerator initialTab="generate" standalone />
  }

  if (activeTool === 'Password Notebook') {
    return <PasswordGenerator initialTab="notebook" standalone />
  }

  if (activeTool === 'Word Counter') {
    return <WordCounter />
  }

  if (activeTool === 'CV Maker') {
    return <CVMaker />
  }

  return (
    <div className="app-shell">

      {/* Announcement bar */}
      <div className="top-note">
        <span className="top-note-dot"></span>
        Free tools. No complicated setup. Just simple solutions.
        <ArrowUpRight size={14} />
      </div>

      {/* Header */}
      <header className="site-header">
        <div className="header-inner">

          <a href="/" className="brand">
            <div className="brand-mark">
              <Command size={21} />
            </div>

            <span className="brand-name">
              easy<span>tools</span>
            </span>
          </a>

          <nav className={`main-nav ${menuOpen ? 'nav-open' : ''}`}>
            <a href="#home" onClick={() => setMenuOpen(false)}>
              Home
            </a>

            <a href="#categories" onClick={() => setMenuOpen(false)}>
              Categories
            </a>

            <a href="#tools" onClick={() => setMenuOpen(false)}>
              All Tools
            </a>

            <a href="#about" onClick={() => setMenuOpen(false)}>
              About
            </a>
          </nav>

          <div className="header-actions">

            <div className="connection-status">
              <span className={`status-dot ${online ? 'online' : 'offline'}`}></span>
              {online ? 'Internet connected' : 'Offline mode'}
            </div>

            {installPrompt && (
              <button className="install-btn" onClick={handleInstall}>
                <Download size={15} />
                Install App
              </button>
            )}

            <button
              className="menu-toggle"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle navigation"
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>

          </div>
        </div>
      </header>

      <main>

        {/* Hero section */}
        <section className="hero-section" id="home">
          <div className="hero-inner">

            <div className="hero-copy">

              <div className="eyebrow">
                <Sparkles size={15} />
                YOUR EVERYDAY DIGITAL TOOLKIT
              </div>

              <h1>
                Everyday problems.
                <br />
                <span>Easy solutions.</span>
              </h1>

              <p className="hero-description">
                A collection of simple, free and useful tools designed
                to make your everyday digital tasks easier.
                No unnecessary complexity. Just get things done.
              </p>

              <div className="hero-search">
                <Search size={20} />

                <input
                  type="text"
                  placeholder="What do you need help with?"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setActiveCategory('All Tools')
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') goToTools()
                  }}
                />

                <button onClick={goToTools}>
                  Find a tool
                  <ArrowRight size={16} />
                </button>
              </div>

              <div className="popular-searches">
                <span>Popular:</span>

                <button onClick={() => {
                  setSearch('Image Compressor')
                  setActiveCategory('All Tools')
                  document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })
                }}>
                  Image Compressor
                </button>

                <button onClick={() => {
                  setSearch('Video Compressor')
                  setActiveCategory('All Tools')
                  document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })
                }}>
                  Video Compressor
                </button>

                <button onClick={() => {
                  setSearch('Images to PDF')
                  setActiveCategory('All Tools')
                  document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' })
                }}>
                  Images to PDF
                </button>
              </div>

              <div className="hero-benefits">
                <div>
                  <ShieldCheck size={17} />
                  Privacy focused
                </div>

                <div>
                  <Zap size={17} />
                  Fast & simple
                </div>

                <div>
                  <Globe2 size={17} />
                  Works offline*
                </div>
              </div>

            </div>

            {/* Hero illustration */}
            <div className="hero-art">
              <div className="art-glow"></div>

              <div className="art-card art-card-back">
                <div className="art-card-line"></div>
                <div className="art-card-line short"></div>
                <div className="art-card-square"></div>
              </div>

              <div className="art-card art-card-main">

                <div className="art-card-top">
                  <div className="art-icon">
                    <Sparkles size={21} />
                  </div>

                  <span>YOUR TOOLKIT</span>
                  <div className="art-menu">•••</div>
                </div>

                <div className="art-card-title">
                  Make things
                  <br />
                  <span>easier.</span>
                </div>

                <div className="art-progress">
                  <div className="art-progress-fill"></div>
                </div>

                <div className="art-card-footer">
                  <span>Simple tools</span>
                  <span>100% useful</span>
                </div>

              </div>

              <div className="floating-icon floating-icon-one">
                <Image size={22} />
              </div>

              <div className="floating-icon floating-icon-two">
                <FileText size={22} />
              </div>

              <div className="floating-icon floating-icon-three">
                <Calculator size={22} />
              </div>

              <div className="floating-label">
                <span className="floating-label-dot"></span>
                Ready when you are
              </div>

            </div>
          </div>

          <div className="hero-bottom-line">
            <span>TOOLS FOR EVERYDAY LIFE</span>
            <span>BUILT TO KEEP THINGS SIMPLE</span>
          </div>
        </section>

        {/* Benefits section */}
        <section className="benefit-strip">
          <div className="benefit-item">
            <div className="benefit-icon">
              <LockKeyhole size={20} />
            </div>

            <div>
              <strong>Privacy first</strong>
              <span>Your files stay on your device when tools support local processing.</span>
            </div>
          </div>

          <div className="benefit-item">
            <div className="benefit-icon">
              <Zap size={20} />
            </div>

            <div>
              <strong>Simple & fast</strong>
              <span>Clean tools without unnecessary steps.</span>
            </div>
          </div>

          <div className="benefit-item">
            <div className="benefit-icon">
              <Globe2 size={20} />
            </div>

            <div>
              <strong>Offline friendly</strong>
              <span>Designed to support offline access after setup.</span>
            </div>
          </div>
        </section>

        {/* Categories section */}
        <section className="categories-section" id="categories">
          <div className="section-wrap">

            <div className="section-heading">
              <div>
                <span className="section-kicker">EXPLORE BY CATEGORY</span>
                <h2>Find what you need.</h2>
                <p>
                  Everything organized into simple categories.
                </p>
              </div>

              <button
                className="text-link"
                onClick={goToTools}
              >
                View all tools
                <ArrowUpRight size={17} />
              </button>
            </div>

            <div className="category-grid">
              {categories.map((category) => {
                const Icon = category.icon

                return (
                  <button
                    className="category-card"
                    key={category.name}
                    onClick={() => chooseCategory(category.name)}
                  >
                    <div className="category-card-content">
                      <div className="category-icon">
                        <Icon size={23} />
                      </div>

                      <span className="category-arrow">
                        <ArrowUpRight size={17} />
                      </span>
                    </div>

                    <h3>{category.name}</h3>

                    <p>{category.description}</p>

                    <span className="category-feature-label">AVAILABLE TOOLS</span>
                    <ul className="category-features">
                      {category.features.map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>

                    <span className="category-count">
                      {category.count}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        {/* Tools section */}
        <section className="tools-section" id="tools">
          <div className="section-wrap">

            <div className="section-heading">
              <div>
                <span className="section-kicker">THE TOOL COLLECTION</span>
                <h2>Useful tools. Zero fuss.</h2>
                <p>
                  Choose a tool and get straight to work.
                </p>
              </div>
            </div>

            <div className="tools-controls">

              <div className="tool-filters">
                {['All Tools', ...categories.map((category) => category.name)].map(
                  (category) => (
                    <button
                      key={category}
                      className={
                        activeCategory === category ? 'filter-active' : ''
                      }
                      onClick={() => {
                        setActiveCategory(category)
                        setSearch('')
                      }}
                    >
                      {category}
                    </button>
                  )
                )}
              </div>

              <div className="tools-search">
                <Search size={17} />

                <input
                  type="text"
                  placeholder="Search tools..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setActiveCategory('All Tools')
                  }}
                />

                {search && (
                  <button
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

            </div>

            <div className="tool-grid">
              {filteredTools.map((tool) => {
                const Icon = tool.icon

                const isAvailable = [
                  'Image Compressor',
                  'Video Compressor',
                  'Image Resizer',
                  'Video Resizer',
                  'PDF Merger',
                  'PDF Splitter',
                  'PDF to JPG',
                  'PDF Compressor',
                  'Images to PDF',
                  'Percentage Calculator',
                  'Age Calculator',
                  'GPA Calculator',
                  'QR Code Generator',
                  'Password Generator',
                                  'Password Notebook',
                  'Word Counter',
                  'CV Maker',
                ].includes(tool.name)

                return (
                  <button
                    className="tool-card"
                    key={tool.id}
                    onClick={() => openTool(tool)}
                  >
                    <div className="tool-card-top">

                      <div className={`tool-icon ${tool.color}`}>
                        <Icon size={23} />
                      </div>

                      <span className={`tool-tag ${isAvailable ? 'tag-popular' : ''}`}>
                        {
                          isAvailable
                            ? (tool.name === 'Image Compressor' ? 'Popular' : 'New')
                            : 'Coming soon'
                        }
                      </span>

                    </div>

                    <h3>{tool.name}</h3>

                    <p>{tool.description}</p>

                    <div className="tool-card-link">
                      {isAvailable ? 'Open tool' : 'Coming soon'}
                      <ArrowUpRight size={17} />
                    </div>
                  </button>
                )
              })}
            </div>

            {filteredTools.length === 0 && (
              <div className="empty-state">
                <Search size={30} />
                <h3>No tools found</h3>
                <p>Try another search or choose a different category.</p>

                <button
                  onClick={() => {
                    setSearch('')
                    setActiveCategory('All Tools')
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}

            <p className="tools-disclaimer">
              More useful tools are being added to the collection.
            </p>

          </div>
        </section>

        {/* About section */}
        <section className="about-section" id="about">
          <div className="section-wrap">

            <div className="about-panel">

              <div className="about-copy">
                <span className="section-kicker">A LITTLE ABOUT US</span>

                <h2>
                  Technology should make life
                  <span> easier, not harder.</span>
                </h2>

                <p>
                  EasyTools brings everyday digital utilities together
                  in one clean and simple place. Our goal is to make
                  useful tools accessible, straightforward and easy to use.
                </p>

                <button
                  className="about-button"
                  onClick={goToTools}
                >
                  Explore all tools
                  <ArrowRight size={17} />
                </button>
              </div>

              <div className="about-art">
                <div className="about-art-circle">
                  <Sparkles size={40} />
                </div>

                <div className="about-art-label">
                  <Heart size={15} />
                  Made for everyday use
                </div>
              </div>

            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="site-footer">
        <div className="section-wrap">

          <div className="footer-main">

            <div className="footer-brand">
              <a href="/" className="brand">
                <div className="brand-mark">
                  <Command size={21} />
                </div>

                <span className="brand-name">
                  easy<span>tools</span>
                </span>
              </a>

              <p>
                Everyday problems. Easy solutions.
                Simple digital tools for everyone.
              </p>
            </div>

            <div className="footer-links">
              <h4>Explore</h4>
              <a href="#home">Home</a>
              <a href="#categories">Categories</a>
              <a href="#tools">All Tools</a>
              <a href="#about">About</a>
            </div>

            <div className="footer-links">
              <h4>Popular tools</h4>

              <button onClick={() => openTool(tools.find(t => t.name === 'Image Compressor'))}>
                Image Compressor
              </button>

              <button onClick={() => openTool(tools.find(t => t.name === 'Video Compressor'))}>
                Video Compressor
              </button>

              <button onClick={() => openTool(tools.find(t => t.name === 'Video Resizer'))}>
                Video Resizer
              </button>

              <button onClick={() => openTool(tools.find(t => t.name === 'Images to PDF'))}>
                Images to PDF
              </button>

              <button onClick={() => openTool(tools.find(t => t.name === 'GPA Calculator'))}>
                GPA Calculator
              </button>
            </div>

          </div>

          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} EasyTools. All rights reserved.
            </span>

            <span>
              Made to make everyday tasks easier.
            </span>
          </div>

        </div>
      </footer>

    </div>
  )
}

export default App
