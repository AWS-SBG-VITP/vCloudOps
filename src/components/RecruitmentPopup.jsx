import { useState, useEffect } from 'react'
import {
  X,
  ArrowUpRight,
  FileText,
  Cloud,
  Globe,
  DeviceMobile,
  Brain,
  ShieldCheck,
  Terminal,
  Gear,
  CurrencyDollar,
  Palette,
  Megaphone,
} from '@phosphor-icons/react'
import { getLenis } from '../utils/smoothScroll'

export const RECRUITMENT_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScFvDKGzzO0CzIpE4214q94NFtZC568PwSFfzP3RMy8eFdpyA/viewform'

export const DOMAIN_DETAILS_DOC_URL =
  'https://docs.google.com/document/d/1p___OpDNrDgqbVY4qeO7JE-gasVLPC4NH5fVnHik9OA/edit?tab=t.0#heading=h.u7ml3893kksh'

const DOMAINS_LIST = [
  { name: 'Cloud & DevOps', icon: Cloud, color: '#38BDF8' },
  { name: 'Web Dev', icon: Globe, color: '#22C55E' },
  { name: 'App Dev', icon: DeviceMobile, color: '#818CF8' },
  { name: 'AIML', icon: Brain, color: '#F97316' },
  { name: 'Cloud Security', icon: ShieldCheck, color: '#F43F5E' },
  { name: 'Comp Programming', icon: Terminal, color: '#00D8F6' },
  { name: 'Operations', icon: Gear, color: '#A855F7' },
  { name: 'Finance & Spons', icon: CurrencyDollar, color: '#10B981' },
  { name: 'Multi Media', icon: Palette, color: '#60A5FA' },
  { name: 'Publicity & Outreach', icon: Megaphone, color: '#0EA5E9' },
]

export default function RecruitmentPopup() {
  const [isOpen, setIsOpen] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)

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

  return (
    <>
      {/* ── Persistent Floating Trigger Pill (shown when modal is dismissed) ── */}
      {!isOpen && isDismissed && (
        <aside aria-label="Recruitment Announcement" className="fixed bottom-4 sm:bottom-6 right-4 sm:right-6 z-40">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-full bg-[#040814]/90 border border-sky-400/40 hover:border-sky-400 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.85),0_0_24px_rgba(56,189,248,0.25)] hover:shadow-[0_12px_40px_rgba(56,189,248,0.45)] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer text-xs font-semibold text-white select-none"
            aria-label="Open recruitment form popup"
          >
            {/* Pulsing Emerald Radar Dot */}
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>

            <span className="font-bold text-sky-300 tracking-wide whitespace-nowrap">Recruitment Live</span>
            <span className="hidden sm:inline text-slate-500">•</span>
            <span className="hidden sm:inline text-slate-200 font-medium">Apply Now</span>
            <ArrowUpRight
              weight="bold"
              className="w-3.5 h-3.5 text-sky-400 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
            />
          </button>
        </aside>
      )}

      {/* ── Fullscreen Backdrop & Ultra-Minimal Modal Window ── */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="recruitment-popup-title"
          className="recruitment-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-6 bg-[#020612]/80 backdrop-blur-md"
          onClick={handleClose}
        >
          {/* Minimal Modal Bezel Container */}
          <div
            className="recruitment-modal-card relative w-full max-w-[510px] rounded-3xl p-[1px] bg-gradient-to-b from-white/20 via-sky-500/20 to-white/5 border border-white/15 shadow-[0_24px_70px_rgba(0,0,0,0.95),0_0_40px_rgba(56,189,248,0.2)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ambient Cosmic Radial Glow Behind Modal Core */}
            <div
              className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full opacity-35 blur-3xl -z-10"
              style={{
                background: 'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, transparent 70%)',
              }}
            />

            {/* Inner Obsidian Glass Body */}
            <div className="relative flex flex-col w-full rounded-[calc(1.5rem-1px)] bg-[#040814]/95 backdrop-blur-2xl overflow-hidden shadow-[inset_0_1px_1px_rgba(255,255,255,0.15)]">
              {/* Top Specular Neon Cyan Energy Line */}
              <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-sky-400 to-transparent opacity-85" />

              {/* Minimal Content Body */}
              <div
                data-lenis-prevent
                className="overflow-y-auto overscroll-contain p-5 sm:p-6 md:p-7 space-y-5"
              >
                {/* ── Top Bar: Club Brand, Live Beacon & Close Button ── */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <img
                      src="/Logo/aws-logo-white.png"
                      alt="AWS SBG x VIT"
                      className="h-5 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,153,0,0.4)] shrink-0"
                    />
                    <span className="font-mono text-xs font-bold text-sky-300 tracking-wider uppercase">
                      AWS SBG × VCloudOps
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-semibold tracking-wider uppercase">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                      </span>
                      <span>Live</span>
                    </div>

                    <button
                      type="button"
                      onClick={handleClose}
                      className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 text-slate-400 hover:text-white flex items-center justify-center transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-sky-400/50"
                      aria-label="Close recruitment modal"
                    >
                      <X weight="bold" className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* ── Headline: Big, Punchy & Attractive ── */}
                <div className="pt-0.5">
                  <h2
                    id="recruitment-popup-title"
                    className="text-2xl sm:text-3xl md:text-[34px] font-black tracking-tight text-white leading-[1.15] drop-shadow-[0_2px_20px_rgba(56,189,248,0.25)]"
                  >
                    Official Recruitment <span className="text-sky-400">Is Now Live</span>
                  </h2>
                </div>

                {/* ── Domain Names Only (Clean 2-Column Grid) ── */}
                <div className="space-y-2">
                  <div className="text-[11px] font-mono font-bold tracking-wider text-slate-400 uppercase">
                    Open Domains (10)
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                    {DOMAINS_LIST.map((domain) => {
                      const IconComponent = domain.icon
                      return (
                        <div
                          key={domain.name}
                          className="group flex items-center gap-2.5 p-2 sm:p-2.5 rounded-xl bg-white/[0.03] border border-white/8 hover:border-white/20 hover:bg-white/[0.06] transition-all duration-300"
                        >
                          <div
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110"
                            style={{
                              backgroundColor: `${domain.color}18`,
                              color: domain.color,
                            }}
                          >
                            <IconComponent weight="duotone" className="w-4 h-4" />
                          </div>

                          <span className="text-xs sm:text-[13px] font-semibold text-slate-200 group-hover:text-white truncate transition-colors">
                            {domain.name}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* ── Action Buttons ── */}
                <div className="pt-1 space-y-2.5">
                  {/* Primary CTA: Apply Now (Google Form) */}
                  <a
                    href={RECRUITMENT_FORM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative w-full flex items-center justify-center gap-2 py-3 px-5 rounded-full font-bold text-xs sm:text-sm text-slate-950 bg-sky-400 hover:bg-sky-300 active:scale-[0.98] transition-all duration-300 cursor-pointer shadow-[0_4px_20px_rgba(56,189,248,0.45)] hover:shadow-[0_4px_28px_rgba(56,189,248,0.6)]"
                  >
                    <FileText weight="bold" className="w-4 h-4 text-slate-950" />
                    <span>Apply Now</span>
                    <ArrowUpRight
                      weight="bold"
                      className="w-3.5 h-3.5 text-slate-950 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    />
                  </a>

                  {/* Secondary Action: Domain Full Details (Google Docs Link) */}
                  <a
                    href={DOMAIN_DETAILS_DOC_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/12 text-slate-200 hover:text-white font-semibold text-xs sm:text-sm transition-all duration-300 hover:border-sky-400/40 cursor-pointer"
                  >
                    <span>Domain Full Details</span>
                    <ArrowUpRight weight="bold" className="w-3.5 h-3.5 text-sky-400" />
                  </a>

                  {/* Minimal Dismiss Link */}
                  <div className="text-center pt-0.5">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="text-slate-500 hover:text-slate-300 text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Maybe Later
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
