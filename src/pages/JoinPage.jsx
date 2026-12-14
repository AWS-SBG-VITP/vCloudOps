import { useState, useEffect } from 'react'
import {
  DeviceMobile,
  Globe,
  Cloud,
  ShieldCheck,
  Brain,
  Terminal,
  Gear,
  CurrencyDollar,
  Palette,
  Megaphone,
  ArrowUpRight,
  DiscordLogo,
  Compass,
  FileText,
  Sparkle,
  CalendarCheck,
  UsersThree,
} from '@phosphor-icons/react'
import { initSmoothScroll, scrollToTarget } from '../utils/smoothScroll'
import { pageMeta } from '../pageMeta'
import { usePageMeta } from '../hooks/usePageMeta'
import SpaceBackground from '../components/SpaceBackground'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'

export const DOMAIN_DETAILS_DOC_URL =
  'https://docs.google.com/document/d/1p___OpDNrDgqbVY4qeO7JE-gasVLPC4NH5fVnHik9OA/edit?tab=t.0#heading=h.u7ml3893kksh'

const DOMAINS = [
  {
    id: 'app-dev',
    name: 'App Dev',
    icon: DeviceMobile,
    accentColor: '#818CF8', // Cosmic Indigo
    glowRgba: 'rgba(129, 140, 248, 0.22)',
    borderHover: 'hover:border-indigo-400/40',
    category: 'technical',
    categoryLabel: 'Technical',
    description: 'Native iOS and Android apps with real-time cloud sync, scalable state management, and modern mobile UX.',
    tags: ['Flutter', 'React Native', 'Swift', 'Kotlin', 'Cloud Sync'],
  },
  {
    id: 'web-dev',
    name: 'Web Dev',
    icon: Globe,
    accentColor: '#22C55E', // Aurora Jade
    glowRgba: 'rgba(34, 197, 94, 0.22)',
    borderHover: 'hover:border-emerald-400/40',
    category: 'technical',
    categoryLabel: 'Technical',
    description: 'Modern full-stack web platforms, edge-rendered applications, performance tuning, and cloud-native services.',
    tags: ['Next.js', 'React', 'Node.js', 'PostgreSQL', 'Tailwind CSS'],
  },
  {
    id: 'cloud',
    name: 'Cloud & DevOps',
    icon: Cloud,
    accentColor: '#F59E0B', // Solar Gold
    glowRgba: 'rgba(245, 158, 11, 0.22)',
    borderHover: 'hover:border-amber-400/40',
    category: 'technical',
    categoryLabel: 'Technical',
    description: 'Automated CI/CD pipelines, Kubernetes orchestration, infrastructure as code, and production AWS deployments.',
    tags: ['AWS EC2/S3', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions'],
  },
  {
    id: 'cloud-security',
    name: 'Cloud Security',
    icon: ShieldCheck,
    accentColor: '#F43F5E', // Stellar Rose
    glowRgba: 'rgba(244, 63, 94, 0.22)',
    borderHover: 'hover:border-rose-400/40',
    category: 'security',
    categoryLabel: 'AI & Security',
    description: 'Zero-trust architecture, threat defense, cloud IAM security audits, vulnerability scanning, and pen-testing.',
    tags: ['Zero-Trust', 'IAM Security', 'Threat Modeling', 'Pen-Testing', 'Audits'],
  },
  {
    id: 'aiml',
    name: 'AIML',
    icon: Brain,
    accentColor: '#F97316', // Supernova Orange
    glowRgba: 'rgba(249, 115, 22, 0.22)',
    borderHover: 'hover:border-orange-400/40',
    category: 'security',
    categoryLabel: 'AI & Security',
    description: 'Generative models, neural networks, scalable MLOps, deep learning inference, and prompt engineering.',
    tags: ['PyTorch', 'Hugging Face', 'LLMs', 'MLOps', 'Computer Vision'],
  },
  {
    id: 'comp-prog',
    name: 'Comp Programming',
    icon: Terminal,
    accentColor: '#38BDF8', // Electric Cyan
    glowRgba: 'rgba(56, 189, 248, 0.22)',
    borderHover: 'hover:border-sky-400/40',
    category: 'technical',
    categoryLabel: 'Technical',
    description: 'Advanced algorithms, competitive programming, data structures mastery, ICPC prep, and coding contests.',
    tags: ['Algorithms', 'Data Structures', 'C++', 'ICPC Prep', 'Math'],
  },
  {
    id: 'operations',
    name: 'Operations',
    icon: Gear,
    accentColor: '#A855F7', // Deep Nebula Violet
    glowRgba: 'rgba(168, 85, 247, 0.22)',
    borderHover: 'hover:border-purple-400/40',
    category: 'operations',
    categoryLabel: 'Operations',
    description: 'Sprint roadmaps, hackathon logistics, cross-domain coordination, venue operations, and high-impact execution.',
    tags: ['Sprint Planning', 'Event Logistics', 'Hackathons', 'Execution'],
  },
  {
    id: 'finance-spons',
    name: 'Finance & Spons',
    icon: CurrencyDollar,
    accentColor: '#10B981', // Emerald Mint
    glowRgba: 'rgba(16, 185, 129, 0.22)',
    borderHover: 'hover:border-emerald-400/40',
    category: 'operations',
    categoryLabel: 'Operations',
    description: 'Corporate partnerships, cloud provider credits, budget allocation, grant fundraising, and sponsor outreach.',
    tags: ['Sponsorships', 'Cloud Grants', 'Budget Allocation', 'Pitch Decks'],
  },
  {
    id: 'multi-media',
    name: 'Multi Media',
    icon: Palette,
    accentColor: '#60A5FA', // Celestial Azure
    glowRgba: 'rgba(96, 165, 250, 0.22)',
    borderHover: 'hover:border-blue-400/40',
    category: 'creative',
    categoryLabel: 'Creative',
    description: 'UI/UX design systems, 3D asset generation, motion graphics, poster artworks, video editing, and visual identity.',
    tags: ['Figma', 'UI/UX Systems', 'Blender 3D', 'After Effects', 'Design'],
  },
  {
    id: 'publicity-outreach',
    name: 'Publicity & Outreach',
    icon: Megaphone,
    accentColor: '#0EA5E9', // Deep Ocean Blue
    glowRgba: 'rgba(14, 165, 233, 0.22)',
    borderHover: 'hover:border-sky-500/40',
    category: 'creative',
    categoryLabel: 'Creative',
    description: 'Campus brand growth, developer community engagement, social media campaigns, PR, and student relations.',
    tags: ['Campaign Strategy', 'Media & PR', 'Community Growth', 'Copywriting'],
  },
]

const CATEGORIES = [
  { id: 'all', label: 'All Domains' },
  { id: 'technical', label: 'Technical' },
  { id: 'security', label: 'AI & Security' },
  { id: 'operations', label: 'Operations' },
  { id: 'creative', label: 'Creative' },
]

export default function JoinPage() {
  const [selectedCategory, setSelectedCategory] = useState('all')

  usePageMeta(pageMeta.join)

  // Initialize Lenis smooth scroll
  useEffect(() => {
    const lenis = initSmoothScroll()
    window.scrollTo(0, 0)
    return () => {
      if (lenis) lenis.destroy()
    }
  }, [])

  // Smooth single-scroll transition from Hero to Domains
  useEffect(() => {
    let isTransitioning = false

    const handleWheel = (e) => {
      const scrollY = window.scrollY
      const heroThreshold = window.innerHeight * 0.45

      // If viewing the Hero screen and user scrolls down even a single tick
      if (scrollY < heroThreshold && e.deltaY > 15) {
        if (!isTransitioning) {
          isTransitioning = true
          scrollToTarget('#domains-grid', -75)
          setTimeout(() => {
            isTransitioning = false
          }, 1100)
        }
      }
    }

    let touchStartY = 0
    const handleTouchStart = (e) => {
      touchStartY = e.touches[0].clientY
    }
    const handleTouchMove = (e) => {
      const currentY = e.touches[0].clientY
      const diff = touchStartY - currentY
      const scrollY = window.scrollY
      const heroThreshold = window.innerHeight * 0.45

      if (scrollY < heroThreshold && diff > 30) {
        if (!isTransitioning) {
          isTransitioning = true
          scrollToTarget('#domains-grid', -75)
          setTimeout(() => {
            isTransitioning = false
          }, 1100)
        }
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })

    return () => {
      window.removeEventListener('wheel', handleWheel)
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
    }
  }, [])

  const handleScrollToDomains = (e) => {
    e.preventDefault()
    scrollToTarget('#domains-grid', -75)
  }

  const filteredDomains =
    selectedCategory === 'all'
      ? DOMAINS
      : DOMAINS.filter((d) => d.category === selectedCategory)

  return (
    <div className="relative min-h-screen bg-[#050B18] text-[#F8FAFC] selection:bg-sky-500/30 selection:text-sky-200">
      {/* ── Persistent Cosmic Planet Backdrop ── */}
      <SpaceBackground />

      {/* ── Fixed Floating Island Navigation ── */}
      <Navbar />

      {/* ── Main Content Container ── */}
      <main className="relative px-4 sm:px-6 md:px-8 max-w-7xl mx-auto" style={{ zIndex: 1 }}>
        {/* ── Hero Announcement (Full Viewport Height) ── */}
        <section className="relative flex flex-col items-center justify-center text-center min-h-[100dvh] pt-24 pb-16 max-w-3xl mx-auto">
          {/* Subtle Ambient Cosmic Glow */}
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[380px] sm:w-[560px] md:w-[720px] h-[300px] sm:h-[420px] pointer-events-none opacity-35 -z-10"
            style={{
              background: 'radial-gradient(circle, rgba(56, 189, 248, 0.25) 0%, rgba(99, 102, 241, 0.1) 45%, transparent 70%)',
            }}
          />

          {/* Status Badge: Recruitment Concluded */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-300 text-xs font-mono font-semibold tracking-wider uppercase mb-6">
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Recruitment 2026–27 Concluded</span>
          </div>

          {/* Headline: Solid Typography */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white mb-6 leading-[1.1] drop-shadow-[0_2px_16px_rgba(255,255,255,0.15)]">
            Recruitment Closed <span className="text-sky-400">— See You Next Year!</span>
          </h1>

          {/* Inspiring Warm Message */}
          <div className="space-y-4 max-w-2xl mx-auto mb-9">
            <p className="text-base sm:text-lg md:text-xl font-medium text-slate-200 leading-relaxed">
              Our official recruitment drive for the 2026–27 cohort has officially wrapped up. A massive thank you to everyone who applied!
            </p>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              We received an overwhelming number of brilliant applications from talented builders across campus. If you didn’t get a chance to apply or weren't selected this time, don’t be discouraged — your journey with cloud computing, DevOps, and our community is just getting started.
            </p>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              Keep building cool projects, attend our open workshops and hackathons, collaborate with us, and <strong className="text-white font-semibold">come back stronger next year</strong>!
            </p>
          </div>

          {/* 3 Value Pillars for Next Steps */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto mb-10 w-full text-left">
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-sky-400 font-bold text-xs uppercase font-mono mb-1.5">
                  <Sparkle weight="bold" className="w-3.5 h-3.5" />
                  <span>Build Skills</span>
                </div>
                <div className="text-sm font-semibold text-white mb-1">Explore Tech Stacks</div>
                <div className="text-xs text-slate-400 leading-relaxed">Study our 10 domain guidelines below to prepare for the next recruitment cycle.</div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-amber-400 font-bold text-xs uppercase font-mono mb-1.5">
                  <CalendarCheck weight="bold" className="w-3.5 h-3.5" />
                  <span>Open Events</span>
                </div>
                <div className="text-sm font-semibold text-white mb-1">Join Our Workshops</div>
                <div className="text-xs text-slate-400 leading-relaxed">Participate in open tech sprints, speaker sessions, and national hackathons.</div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs uppercase font-mono mb-1.5">
                  <UsersThree weight="bold" className="w-3.5 h-3.5" />
                  <span>Community</span>
                </div>
                <div className="text-sm font-semibold text-white mb-1">Connect on Discord</div>
                <div className="text-xs text-slate-400 leading-relaxed">Collaborate with peers, ask questions, and share projects with our crew.</div>
              </div>
            </div>
          </div>

          {/* Action Links */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto flex-wrap">
            <button
              type="button"
              onClick={handleScrollToDomains}
              className="group inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-full bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-sm transition-all duration-300 hover:shadow-[0_0_28px_rgba(56,189,248,0.55)] hover:scale-[1.02] active:scale-[0.98] w-full sm:w-auto cursor-pointer"
            >
              <Compass weight="bold" className="w-4 h-4 text-slate-950" />
              <span>Explore Domains for Next Year</span>
              <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-slate-950 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>

            <a
              href="https://discord.gg/yMZhKMhc2n"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white font-semibold text-sm transition-all duration-300 hover:border-sky-400/40 w-full sm:w-auto shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]"
            >
              <DiscordLogo weight="fill" className="w-4 h-4 text-sky-400" />
              <span>Join Discord Community</span>
            </a>

            <a
              href={DOMAIN_DETAILS_DOC_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 hover:text-white font-semibold text-sm transition-all duration-300 hover:border-sky-400/40 w-full sm:w-auto shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]"
            >
              <FileText weight="bold" className="w-4 h-4 text-sky-400" />
              <span>Domain Guidelines (Doc)</span>
              <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>

          {/* Smooth Space Scroll Cue */}
          <button
            type="button"
            onClick={handleScrollToDomains}
            aria-label="Scroll down to domains"
            className="absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-slate-400 hover:text-sky-400 transition-colors group cursor-pointer"
          >
            <span className="text-[10px] font-mono tracking-widest uppercase font-semibold">
              Scroll to Explore Domains
            </span>
            <div className="w-5 h-8 rounded-full border border-white/20 group-hover:border-sky-400/50 flex items-start justify-center p-1 transition-colors">
              <div className="w-1.5 h-2 rounded-full bg-sky-400 animate-pulse" />
            </div>
          </button>
        </section>

        {/* ── Domains Showcase ── */}
        <section id="domains-grid" className="scroll-mt-24 pt-12 pb-28">
          {/* Section Heading & Subtitle */}
          <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              Our 10 Core Domains
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed font-normal">
              Review each domain&apos;s curriculum, tech stack, and responsibilities to prepare for our next recruitment cycle.
            </p>
          </div>

          {/* Centered Minimalist Filter Bar */}
          <div className="flex items-center justify-center mb-14">
            <div className="inline-flex items-center p-1.5 rounded-full bg-white/[0.03] border border-white/10 backdrop-blur-2xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)] gap-1 flex-wrap justify-center">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat.id
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 cursor-pointer ${
                      active
                        ? 'bg-sky-400 text-slate-950 font-bold shadow-[0_0_18px_rgba(56,189,248,0.45)]'
                        : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {cat.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Spacious & Readable Domain Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
            {filteredDomains.map((domain) => {
              const IconComponent = domain.icon
              return (
                <div
                  key={domain.id}
                  className={`group relative p-[1px] rounded-3xl bg-gradient-to-b from-white/15 via-white/[0.04] to-transparent border border-white/10 transition-all duration-500 hover:-translate-y-1.5 hover:border-white/30 hover:shadow-[0_24px_50px_rgba(0,0,0,0.75)] ${domain.borderHover}`}
                >
                  {/* Subtle Localized Nebula Backlight on Hover */}
                  <div
                    className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{
                      background: `radial-gradient(circle at 50% 0%, ${domain.glowRgba} 0%, transparent 70%)`,
                    }}
                  />

                  {/* Inner Obsidian Glass Core */}
                  <div className="relative h-full flex flex-col justify-between rounded-[calc(1.5rem-1px)] bg-[#040814]/90 backdrop-blur-2xl p-7 sm:p-8 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08)]">
                    <div>
                      {/* Top Row: Icon Pod + Category Tag */}
                      <div className="flex items-center justify-between gap-3 mb-6">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 border border-white/10 bg-white/[0.04] group-hover:scale-110 group-hover:border-white/20"
                          style={{
                            color: domain.accentColor,
                            boxShadow: `0 0 24px ${domain.accentColor}25`,
                          }}
                        >
                          <IconComponent weight="duotone" className="w-6 h-6" />
                        </div>

                        <span className="px-3 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider bg-white/5 border border-white/10 text-slate-300">
                          {domain.categoryLabel}
                        </span>
                      </div>

                      {/* Domain Title */}
                      <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-3 group-hover:text-sky-200 transition-colors">
                        {domain.name}
                      </h3>

                      {/* Spacious Description */}
                      <p className="text-sm text-slate-300 leading-relaxed font-normal mb-6">
                        {domain.description}
                      </p>
                    </div>

                    {/* Bottom Area: Tech Stack & Competencies */}
                    <div className="pt-4 border-t border-white/8 space-y-4">
                      <div className="flex flex-wrap gap-1.5">
                        {domain.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/8 text-slate-300 group-hover:border-white/15 transition-colors"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Domain Guidelines link & status */}
                      <div className="flex items-center justify-between pt-1">
                        <a
                          href={DOMAIN_DETAILS_DOC_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 transition-colors"
                        >
                          <span>View Domain Guidelines</span>
                          <ArrowUpRight weight="bold" className="w-3.5 h-3.5" />
                        </a>

                        <span className="text-[11px] font-mono text-slate-500">
                          Next Drive 2027
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      {/* ── Polished Community Footer ── */}
      <Footer />
    </div>
  )
}
