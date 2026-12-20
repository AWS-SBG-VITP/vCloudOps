import { useRef } from 'react'
import { gsap } from 'gsap'
import { useGSAP } from '@gsap/react'
import { ArrowUpRight, ArrowRight } from '@phosphor-icons/react'
import ScrollCue from './ScrollCue'
import ParticleText from './ParticleText'
import { scrollToTarget } from '../utils/smoothScroll'
import { getHasIntroAnimated, markIntroStarted, markIntroCompleted } from '../utils/introState'

const STATS = [
  { num: 100, suffix: '+', label: 'Active Members' },
  { num: 12, suffix: '+', label: 'Sprints & Labs' },
  { num: 6, suffix: '+', label: 'Live Deployments' },
  { num: 100, suffix: '%', label: 'Student-Driven' },
]

function HeroStatCard({ stat, counterRef }) {
  const cardRef = useRef(null)

  const handleMouseMove = (e) => {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateX = ((y - centerY) / centerY) * -7
    const rotateY = ((x - centerX) / centerX) * 7

    card.style.setProperty('--mouse-x', `${x}px`)
    card.style.setProperty('--mouse-y', `${y}px`)
    card.style.transform = `perspective(700px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateZ(8px)`
  }

  const handleMouseLeave = () => {
    const card = cardRef.current
    if (!card) return
    card.style.setProperty('--mouse-x', '50%')
    card.style.setProperty('--mouse-y', '50%')
    card.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg) translateZ(0px)'
  }

  return (
    <div
      className="hero-stat-card group relative p-[1px] rounded-2xl bg-white/10 border border-white/10 backdrop-blur-md transition-[border-color,box-shadow,transform] duration-300 hover:border-sky-400/60 hover:shadow-[0_12px_28px_rgba(56,189,248,0.22),0_0_20px_rgba(56,189,248,0.18)] will-change-transform"
      style={{ transformStyle: 'preserve-3d' }}
    >
      {/* Interactive Border Spotlight Glow */}
      <div
        className="pointer-events-none absolute -inset-[1px] rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: 'radial-gradient(220px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(56, 189, 248, 0.45), transparent 70%)',
        }}
      />

      {/* Main Interactive Black Box Surface */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="relative flex flex-col items-center justify-center gap-0.5 sm:gap-1 py-3.5 sm:py-4 px-2.5 sm:px-3 rounded-[calc(1rem-1px)] overflow-hidden transition-transform duration-200 ease-out cursor-default select-none"
        style={{
          background: `
            radial-gradient(240px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(56, 189, 248, 0.18), transparent 70%),
            radial-gradient(140px circle at var(--mouse-x, 50%) var(--mouse-y, 50%), rgba(99, 102, 241, 0.14), transparent 60%),
            linear-gradient(145deg, rgba(10, 18, 38, 0.94) 0%, rgba(3, 7, 18, 0.98) 50%, rgba(5, 12, 26, 0.95) 100%)
          `,
          boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.14), inset 0 0 16px rgba(56, 189, 248, 0.04), 0 4px 20px rgba(0, 0, 0, 0.6)',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Subtle Cyber Grid Dots Texture that illuminates on hover */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08] group-hover:opacity-[0.24] transition-opacity duration-300"
          style={{
            backgroundImage: 'radial-gradient(rgba(56, 189, 248, 0.8) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
          }}
        />

        {/* Top Specular Edge Glow Light */}
        <div className="pointer-events-none absolute inset-x-3 top-0 h-[1px] bg-gradient-to-r from-transparent via-sky-400/60 to-transparent opacity-60 group-hover:opacity-100 group-hover:via-sky-300 transition-opacity duration-300" />

        {/* Soft Ambient Corner Glow Accents */}
        <div className="pointer-events-none absolute -top-8 -right-8 w-16 h-16 rounded-full bg-sky-500/15 blur-lg group-hover:bg-sky-400/30 transition-all duration-300" />
        <div className="pointer-events-none absolute -bottom-8 -left-8 w-16 h-16 rounded-full bg-indigo-500/15 blur-lg group-hover:bg-indigo-400/25 transition-all duration-300" />

        {/* Counter Number */}
        <span
          ref={counterRef}
          className="relative z-10 text-2xl sm:text-2xl md:text-3xl font-black tracking-tight text-white font-mono tabular-nums transition-all duration-300 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:via-sky-100 group-hover:to-sky-300 group-hover:drop-shadow-[0_0_14px_rgba(56,189,248,0.55)]"
        >
          0{stat.suffix}
        </span>

        {/* Label */}
        <span className="relative z-10 text-[10px] sm:text-xs tracking-wider uppercase font-bold text-slate-300 text-center transition-colors duration-300 group-hover:text-sky-200">
          {stat.label}
        </span>
      </div>
    </div>
  )
}

function AboutClubButton({ onNav }) {
  const btnRef = useRef(null)

  const handleMouseMove = (e) => {
    const btn = btnRef.current
    if (!btn) return
    const rect = btn.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    btn.style.setProperty('--btn-x', `${x}px`)
    btn.style.setProperty('--btn-y', `${y}px`)
  }

  const handleMouseLeave = () => {
    const btn = btnRef.current
    if (!btn) return
    btn.style.setProperty('--btn-x', '50%')
    btn.style.setProperty('--btn-y', '50%')
  }

  return (
    <a
      ref={btnRef}
      href="#about"
      onClick={onNav}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="hero-cta hero-cta-secondary group relative w-full sm:w-auto max-w-[270px] sm:max-w-none inline-flex items-center justify-center p-[1px] rounded-full transition-[box-shadow,transform] duration-300 hover:scale-[1.03] active:scale-[0.98] select-none hover:shadow-[0_8px_24px_rgba(56,189,248,0.25),0_0_20px_rgba(56,189,248,0.15)] will-change-transform"
      style={{
        background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.05) 50%, rgba(56, 189, 248, 0.2) 100%)',
      }}
    >
      {/* Interactive Border Spotlight Glow */}
      <div
        className="pointer-events-none absolute -inset-[1px] rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{
          background: 'radial-gradient(130px circle at var(--btn-x, 50%) var(--btn-y, 50%), rgba(56, 189, 248, 0.65), rgba(99, 102, 241, 0.35) 45%, transparent 70%)',
        }}
      />

      {/* Ambient Radial Halo Glow */}
      <div
        className="pointer-events-none absolute -inset-1 rounded-full opacity-0 group-hover:opacity-75 blur-md transition-opacity duration-300"
        style={{
          background: 'radial-gradient(140px circle at var(--btn-x, 50%) var(--btn-y, 50%), rgba(56, 189, 248, 0.35), transparent 70%)',
        }}
      />

      {/* Main Obsidian Glass Button Surface */}
      <div
        className="relative z-10 w-full sm:w-auto inline-flex items-center justify-between sm:justify-center gap-3 pl-5 pr-2 py-2 rounded-full overflow-hidden transition-colors duration-300"
        style={{
          background: `
            radial-gradient(150px circle at var(--btn-x, 50%) var(--btn-y, 50%), rgba(56, 189, 248, 0.22), transparent 70%),
            radial-gradient(90px circle at var(--btn-x, 50%) var(--btn-y, 50%), rgba(99, 102, 241, 0.16), transparent 60%),
            linear-gradient(145deg, rgba(8, 17, 36, 0.94) 0%, rgba(3, 7, 18, 0.98) 55%, rgba(6, 13, 29, 0.96) 100%)
          `,
          boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.15), inset 0 0 12px rgba(56, 189, 248, 0.05)',
        }}
      >
        {/* Subtle Cyber Grid Dots Texture */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08] group-hover:opacity-[0.25] transition-opacity duration-300"
          style={{
            backgroundImage: 'radial-gradient(rgba(56, 189, 248, 0.8) 1px, transparent 1px)',
            backgroundSize: '10px 10px',
          }}
        />

        {/* Top Specular Edge Glow Light */}
        <div className="pointer-events-none absolute inset-x-4 top-0 h-[1px] bg-gradient-to-r from-transparent via-sky-400/60 to-transparent opacity-50 group-hover:opacity-100 group-hover:via-sky-300 transition-opacity duration-300" />

        {/* Button Text */}
        <span className="relative z-10 font-semibold text-xs sm:text-sm md:text-base text-slate-100 transition-all duration-300 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:via-sky-100 group-hover:to-sky-300 group-hover:drop-shadow-[0_0_12px_rgba(56,189,248,0.55)]">
          About the Club
        </span>

        {/* Circular Icon Badge */}
        <div className="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/[0.08] border border-white/10 flex items-center justify-center transition-all duration-300 group-hover:border-sky-400/60 group-hover:bg-sky-400/20 group-hover:translate-x-0.5 group-hover:shadow-[0_0_12px_rgba(56,189,248,0.35)]">
          <ArrowRight weight="bold" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-300 group-hover:text-sky-300 transition-colors duration-300" />
        </div>
      </div>
    </a>
  )
}

export default function Hero() {
  const containerRef = useRef(null)
  const counterRefs = useRef([])

  useGSAP(() => {
    const isFirstTime = !getHasIntroAnimated()

    if (!isFirstTime) {
      // Reveal all hero elements immediately without delay or layout shift
      gsap.set('.main-nav-header', { y: 0, opacity: 1, clearProps: 'transform,opacity' })
      gsap.set('.hero-desc', { y: 0, opacity: 1, filter: 'blur(0px)' })
      gsap.set('.hero-cta', { y: 0, opacity: 1, scale: 1, filter: 'blur(0px)' })
      gsap.set('.hero-stat-card', {
        y: 0,
        opacity: 1,
        scale: 1,
        filter: 'blur(0px)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        boxShadow: '0 0 0px rgba(0, 0, 0, 0)',
      })
      gsap.set('.hero-scroll', { y: 0, opacity: 1, filter: 'blur(0px)' })

      STATS.forEach((stat, i) => {
        const el = counterRefs.current[i]
        if (el) el.textContent = `${stat.num}${stat.suffix}`
      })
      return
    }

    markIntroStarted()
    // ─── Initial States with Optical Blur & Subtle Physical Offsets ───
    gsap.set('.main-nav-header', { y: -24, opacity: 0 })
    gsap.set('.hero-desc', { y: 18, opacity: 0, filter: 'blur(8px)' })
    gsap.set('.hero-cta', {
      y: 26,
      opacity: 0,
      scale: 0.92,
      filter: 'blur(10px)',
    })
    gsap.set('.hero-stat-card', {
      y: 32,
      opacity: 0,
      scale: 0.88,
      filter: 'blur(12px)',
    })
    gsap.set('.hero-scroll', { y: 15, opacity: 0, filter: 'blur(6px)' })

    const tl = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => {
        markIntroCompleted()
      },
    })

    // Step 1: Particles gather first over ~1.6s
    // Step 2: Navbar glides down right as headline particles settle
    tl.to('.main-nav-header', {
      y: 0,
      opacity: 1,
      duration: 0.7,
      delay: 1.75,
      clearProps: 'transform,opacity',
    })
      // Step 3: Tagline fades and clears blur
      .to(
        '.hero-desc',
        {
          y: 0,
          opacity: 1,
          filter: 'blur(0px)',
          duration: 0.65,
        },
        '-=0.4'
      )
      // Step 4: CTA buttons spring into focus with tactile bloom
      .to(
        '.hero-cta',
        {
          y: 0,
          opacity: 1,
          scale: 1,
          filter: 'blur(0px)',
          duration: 0.75,
          stagger: 0.1,
          ease: 'back.out(1.18)',
        },
        '-=0.3'
      )
      // Radiant energy bloom on primary CTA button
      .fromTo(
        '.hero-cta-primary',
        {
          boxShadow: '0 0 35px rgba(56, 189, 248, 0.65), 0 4px 20px rgba(255, 255, 255, 0.3)',
        },
        {
          boxShadow: '0 4px 24px rgba(255, 255, 255, 0.2)',
          duration: 0.85,
          ease: 'power2.out',
        },
        '<0.1'
      )
      // Step 5: Stat cards cascade in with spring overshoot
      .to(
        '.hero-stat-card',
        {
          y: 0,
          opacity: 1,
          scale: 1,
          filter: 'blur(0px)',
          duration: 0.8,
          stagger: 0.08,
          ease: 'back.out(1.25)',
        },
        '-=0.45'
      )
      // Flash card borders with electric cyan glow that resolves to sleek dark glass
      .fromTo(
        '.hero-stat-card',
        {
          borderColor: 'rgba(56, 189, 248, 0.55)',
          boxShadow: '0 0 20px rgba(56, 189, 248, 0.2)',
        },
        {
          borderColor: 'rgba(255, 255, 255, 0.1)',
          boxShadow: '0 0 0px rgba(0, 0, 0, 0)',
          duration: 0.9,
          stagger: 0.08,
          ease: 'power2.out',
        },
        '<'
      )

    // Synchronized dynamic rolling counters for each stat card
    STATS.forEach((stat, i) => {
      const el = counterRefs.current[i]
      if (!el) return
      const obj = { val: 0 }
      tl.to(
        obj,
        {
          val: stat.num,
          duration: 1.25,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = `${Math.round(obj.val)}${stat.suffix}`
          },
        },
        `<${0.08 * i}`
      )
    })

    // Step 6: Scroll cue appears softly
    tl.to(
      '.hero-scroll',
      {
        y: 0,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 0.6,
      },
      '-=0.4'
    )
  })

  const handleNav = (e, href) => {
    e.preventDefault()
    scrollToTarget(href, -85)
  }

  return (
    <section
      id="home"
      ref={containerRef}
      className="relative flex flex-col items-center justify-start sm:justify-center text-center min-h-[100dvh] pt-24 pb-8 sm:pt-24 sm:pb-12 md:pt-28 md:pb-16 px-4 sm:px-6 md:px-8 scroll-mt-24 overflow-hidden"
      style={{ zIndex: 1 }}
    >
      {/* Subtle Ethereal Ambient Radial Glows */}
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden opacity-30"
        style={{ transform: 'translateZ(0)' }}
      >
        <div
          className="w-[320px] sm:w-[500px] md:w-[700px] h-[320px] sm:h-[500px] md:h-[700px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(56, 189, 248, 0.22) 0%, rgba(56, 189, 248, 0.08) 45%, transparent 70%)',
          }}
        />
        <div
          className="w-[240px] sm:w-[380px] md:w-[500px] h-[240px] sm:h-[380px] md:h-[500px] rounded-full translate-y-20"
          style={{
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.18) 0%, rgba(99, 102, 241, 0.05) 45%, transparent 70%)',
          }}
        />
      </div>

      {/* Subtle Text Contrast Shield: ensures blue & white particles pop against any background elements */}
      <div
        className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden"
        style={{ zIndex: 0 }}
      >
        <div
          className="w-[90vw] max-w-4xl h-[340px] rounded-full opacity-65"
          style={{
            background: 'radial-gradient(ellipse at center, rgba(3, 8, 20, 0.72) 0%, rgba(3, 8, 20, 0.3) 55%, transparent 75%)',
            transform: 'translateY(10px)',
          }}
        />
      </div>

      {/* Fluid Dynamic Particle Headline with whole-screen scatter & crisp white/blue colors */}
      <ParticleText
        as="h1"
        text={"Architect the Cloud.\nDeploy the Future."}
        particleSize={2.6}
        density={4}
        color="#ffffff"
        highlightColor="#0088ff"
        gatherDuration={1600}
        stagger={420}
        pointerRepel={45}
        repelRadius={120}
        idleDrift={0.8}
        trigger="mount"
        fontSize="clamp(1.65rem, 5.8vw, 4.4rem)"
        fontWeight={800}
        fontFamily="'Plus Jakarta Sans', sans-serif"
        glow
        className="w-full max-w-4xl mx-auto mt-2 sm:mt-0 mb-3 sm:mb-5"
      />

      {/* Tagline */}
      <p className="hero-desc max-w-2xl text-[13px] sm:text-base md:text-lg leading-relaxed text-slate-200/90 font-medium mb-5 sm:mb-7 px-3 sm:px-2">
        The official AWS Student Builder Group at VIT Pune — building hands-on cloud, DevOps, and AI systems together.
      </p>

      {/* Responsive CTAs (Touch & Mobile Friendly) */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 w-full sm:w-auto mb-5 sm:mb-8 px-4 sm:px-0">
        {/* Primary CTA */}
        <a
          href="#events"
          onClick={(e) => handleNav(e, '#events')}
          className="hero-cta hero-cta-primary group relative w-full sm:w-auto max-w-[270px] sm:max-w-none inline-flex items-center justify-center gap-3 pl-5 pr-2 py-2 rounded-full font-bold text-xs sm:text-sm md:text-base text-slate-950 bg-gradient-to-r from-white via-slate-100 to-sky-100 shadow-[0_4px_24px_rgba(255,255,255,0.2)] hover:shadow-[0_4px_30px_rgba(56,189,248,0.4)] transition-[box-shadow,transform] duration-300 hover:scale-[1.03] active:scale-[0.98]"
        >
          <span>Explore Workshops</span>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-950/10 flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
            <ArrowUpRight weight="bold" className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-950" />
          </div>
        </a>

        {/* Secondary CTA */}
        <AboutClubButton onNav={(e) => handleNav(e, '#about')} />
      </div>

      {/* Responsive Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3.5 md:gap-4 w-full max-w-3xl px-3 sm:px-2 mb-4 sm:mb-6">
        {STATS.map((stat, index) => (
          <HeroStatCard
            key={stat.label}
            stat={stat}
            index={index}
            counterRef={(el) => (counterRefs.current[index] = el)}
          />
        ))}
      </div>

      {/* Interactive Scroll Cue */}
      <div className="hero-scroll">
        <ScrollCue />
      </div>
    </section>
  )
}
