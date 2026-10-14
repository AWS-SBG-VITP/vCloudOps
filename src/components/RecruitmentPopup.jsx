import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  X,
  ArrowUpRight,
  Sparkle,
  Compass,
  RocketLaunch,
  CheckCircle,
  FileText,
} from '@phosphor-icons/react'
import { getLenis } from '../utils/smoothScroll'

export const RECRUITMENT_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScFvDKGzzO0CzIpE4214q94NFtZC568PwSFfzP3RMy8eFdpyA/viewform'

const DOMAIN_TAGS = [
  { name: 'Cloud & DevOps', color: '#38BDF8' },
  { name: 'Web Dev', color: '#22C55E' },
  { name: 'App Dev', color: '#818CF8' },
  { name: 'AIML', color: '#F97316' },
  { name: 'Cloud Security', color: '#F43F5E' },
  { name: 'Comp Prog', color: '#38BDF8' },
  { name: 'Operations', color: '#A855F7' },
  { name: 'Finance & Spons', color: '#10B981' },
  { name: 'Multi Media', color: '#60A5FA' },
  { name: 'Publicity & Outreach', color: '#0EA5E9' },
]

export default function RecruitmentPopup() {
  const [isOpen, setIsOpen] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)
  const navigate = useNavigate()

  // Open automatically on initial website entrance after a graceful delay
  useEffect(() => {
    const hasSeenInSession = sessionStorage.getItem('vcloudops_recruitment_dismissed')

    if (!hasSeenInSession) {
      const timer = setTimeout(() => {
        setIsOpen(true)
      }, 700)
      return () => clearTimeout(timer)
    } else {
      setIsDismissed(true)
    }
  }, [])

  // Listen for global custom events to reopen modal from other parts of the site
  useEffect(() => {
    const handleOpenModal = () => setIsOpen(true)
    window.addEventListener('open-recruitment-modal', handleOpenModal)
    return () => window.removeEventListener('open-recruitment-modal', handleOpenModal)
  }, [])

  // Lock body scroll and stop Lenis when modal is open
  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      const lenis = getLenis()
      if (lenis) lenis.stop()

      const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
          handleClose()
        }
      }
      window.addEventListener('keydown', handleKeyDown)

      return () => {
        document.body.style.overflow = prevOverflow
        if (lenis) lenis.start()
        window.removeEventListener('keydown', handleKeyDown)
      }
    }
  }, [isOpen])

  const handleClose = () => {
    setIsOpen(false)
    setIsDismissed(true)
    sessionStorage.setItem('vcloudops_recruitment_dismissed', 'true')
  }

  const handleExploreDomains = () => {
    handleClose()
    navigate('/join')
  }

  return (
    <>
      {/* ── Persistent Floating Trigger Pill (shown when modal is dismissed) ── */}
      {!isOpen && isDismissed && (
        <aside aria-label="Recruitment Announcement" className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-40">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#050B18]/90 border border-sky-400/40 hover:border-sky-400 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.8),0_0_20px_rgba(56,189,248,0.25)] hover:shadow-[0_8px_32px_rgba(56,189,248,0.45)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer text-xs font-semibold text-white select-none"
            aria-label="Open recruitment form popup"
          >
            {/* Pulsing Emerald Radar Dot */}
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>

            <span className="font-bold text-sky-300 whitespace-nowrap">Recruitment Live</span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span className="hidden sm:inline text-slate-200 font-medium">Apply Now</span>
            <ArrowUpRight
              weight="bold"
              className="w-3.5 h-3.5 text-sky-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
            />
          </button>
        </aside>
      )}

      {/* ── Fullscreen Backdrop & Responsive Modal Window ── */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recruitment-popup-title"
          aria-describedby="recruitment-popup-description"
          className="recruitment-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-black/75 backdrop-blur-md"
          onClick={handleClose}
        >
          {/* Modal Bezel Container */}
          <div
            className="recruitment-modal-card relative w-full max-w-[560px] rounded-3xl p-[1px] bg-gradient-to-b from-white/20 via-sky-500/20 to-white/5 border border-white/15 shadow-[0_25px_70px_rgba(0,0,0,0.9),0_0_40px_rgba(56,189,248,0.25)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ambient Cosmic Radial Glow Behind Modal Core */}
            <div
              className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full opacity-40 blur-3xl -z-10"
              style={{
                background: 'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, transparent 70%)',
              }}
            />
            <div
              className="pointer-events-none absolute -bottom-24 -right-24 w-72 h-72 rounded-full opacity-30 blur-3xl -z-10"
              style={{
                background: 'radial-gradient(circle, rgba(168, 85, 247, 0.4) 0%, transparent 70%)',
              }}
            />

            {/* Inner Obsidian Glass Body with internal scroll support */}
            <div className="relative flex flex-col w-full max-h-[90dvh] sm:max-h-[86dvh] rounded-[calc(1.5rem-1px)] bg-[#050B18]/95 backdrop-blur-2xl overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]">
              {/* Top Specular Neon Cyan Energy Line */}
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-sky-400 to-transparent opacity-80" />

              {/* Scrollable Container (with data-lenis-prevent to isolate modal scroll) */}
              <div
                data-lenis-prevent
                className="overflow-y-auto overscroll-contain p-5 sm:p-7 md:p-8 space-y-5"
              >
                {/* ── Top Row: Status Badge & Close Button ── */}
                <div className="flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] sm:text-xs font-mono font-semibold tracking-wider uppercase">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <span>Recruitments Live • 2026–27</span>
                  </div>

                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                    aria-label="Close recruitment modal"
                  >
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </div>

                {/* ── Club Brand & Headline ── */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <img
                      src="/Logo/aws-logo-white.png"
                      alt="AWS SBG x VIT"
                      className="h-5 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,153,0,0.4)]"
                    />
                    <span className="text-xs font-mono font-semibold text-sky-300 tracking-wider uppercase">
                      AWS SBG × VCloudOps
                    </span>
                  </div>

                  <h2
                    id="recruitment-popup-title"
                    className="text-2xl sm:text-3xl md:text-[32px] font-extrabold tracking-tight text-white leading-tight"
                  >
                    Recruitment Drive{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 via-cyan-300 to-indigo-300">
                      Is Now Open
                    </span>
                  </h2>

                  <p
                    id="recruitment-popup-description"
                    className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal"
                  >
                    Applications are officially live for <strong>Coheads & Core Members</strong>. Join VIT’s premier cloud computing, DevOps, and engineering student community to build production-grade systems, deploy infrastructure, and lead high-impact initiatives.
                  </p>
                </div>

                {/* ── Key Highlights Strip ── */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-1">
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-[11px] sm:text-xs text-slate-300">
                    <RocketLaunch weight="duotone" className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>Real AWS Cloud Infra</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-[11px] sm:text-xs text-slate-300">
                    <Sparkle weight="duotone" className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Lead Events & Sprints</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/8 text-[11px] sm:text-xs text-slate-300">
                    <CheckCircle weight="duotone" className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>Open to All Branches</span>
                  </div>
                </div>

                {/* ── Domains Snapshot ── */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-mono tracking-wider text-slate-400 uppercase font-semibold">
                    <span>Recruiting Across Domains</span>
                    <span className="text-sky-400">10 Domains</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {DOMAIN_TAGS.map((tag) => (
                      <span
                        key={tag.name}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] sm:text-xs font-medium text-slate-200 transition-colors hover:border-white/20"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: tag.color }}
                        />
                        {tag.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* ── Action Buttons ── */}
                <div className="pt-2 space-y-3">
                  {/* Primary CTA: Official Google Form */}
                  <a
                    href={RECRUITMENT_FORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-full font-bold text-xs sm:text-sm text-slate-950 bg-gradient-to-r from-sky-400 via-cyan-300 to-sky-200 hover:shadow-[0_0_30px_rgba(56,189,248,0.55)] hover:scale-[1.01] active:scale-[0.98] transition-all duration-300 cursor-pointer shadow-[0_4px_20px_rgba(56,189,248,0.35)]"
                  >
                    <FileText weight="bold" className="w-4 h-4 text-slate-950" />
                    <span>Apply Now — Official Recruitment Form</span>
                    <ArrowUpRight
                      weight="bold"
                      className="w-4 h-4 text-slate-950 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>

                  {/* Secondary Actions Row */}
                  <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full">
                    <button
                      type="button"
                      onClick={handleExploreDomains}
                      className="w-full sm:flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 hover:text-white font-semibold text-xs sm:text-sm transition-all duration-300 hover:border-sky-400/40 cursor-pointer"
                    >
                      <Compass weight="bold" className="w-4 h-4 text-sky-400" />
                      <span>Explore Domain Details</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClose}
                      className="w-full sm:w-auto py-2.5 px-4 rounded-full text-slate-400 hover:text-white text-xs font-medium hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      Maybe Later
                    </button>
                  </div>
                </div>

                {/* Micro note */}
                <p className="text-[10px] sm:text-[11px] text-center text-slate-500 font-mono">
                  Takes ~3–5 mins to complete • Responses reviewed by board heads
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
