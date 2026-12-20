# ☁️ AWS SBG x VIT (vCloudOps) — Official Community Portal

> **"Architect the Cloud. Deploy the Future."**  
> The official AWS Student Builder Group at VIT Pune — building hands-on cloud, DevOps, and AI systems together.

[![Website](https://img.shields.io/badge/Website-awssbgvitp.in-FF9900?style=flat-square&logo=amazonaws&logoColor=white)](https://www.awssbgvitp.in/)
[![React](https://img.shields.io/badge/React-19.2.8-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.3.0-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.3.3-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![GSAP](https://img.shields.io/badge/GSAP-3.15.0-0AE448?style=flat-square&logo=greensock&logoColor=white)](https://greensock.com/)
[![Lenis](https://img.shields.io/badge/Lenis-1.3.26-black?style=flat-square)](https://lenis.darkroom.engineering/)
[![Phosphor Icons](https://img.shields.io/badge/Phosphor_Icons-2.1.10-6366F1?style=flat-square)](https://phosphoricons.com/)
[![Oxlint](https://img.shields.io/badge/Oxlint-1.81.0-F59E0B?style=flat-square&logo=rust&logoColor=white)](https://oxc.rs/)
[![Repository](https://img.shields.io/badge/GitHub-AWS--SBG--VITP-181717?style=flat-square&logo=github)](https://github.com/AWS-SBG-VITP/vCloudOps)

---

## 📖 Overview

**AWS SBG x VIT (vCloudOps)** is the official student-led Cloud Computing, DevOps, and AI community portal for **Vishwakarma Institute of Technology (VIT), Pune**, live at **[awssbgvitp.in](https://www.awssbgvitp.in/)**. The platform serves as the central hub for hands-on bootcamps, workshops, hackathons, cloud labs, and live infrastructure deployments.

The application is built on an **Ethereal Glass** architectural design system with an interactive cosmic space theme. It combines canvas particle physics, buttery 60+ FPS Lenis smooth scrolling, non-linear GSAP timelines, and tactile responsive design across desktop and mobile devices.

---

## 🛠️ Complete Tech Stack

| Domain | Technology / Tool | Version | Purpose & Implementation Details |
| :--- | :--- | :--- | :--- |
| **Frontend Core** | **React** | `^19.2.8` | Component-based UI library utilizing modern hooks, concurrent rendering, and clean functional architecture. |
| **DOM Engine** | **ReactDOM** | `^19.2.8` | React DOM renderer supporting React 19 fiber reconciler features. |
| **Build System** | **Vite** | `^8.3.0` | Ultra-fast build engine with Hot Module Replacement configured for port 3000. |
| **Styling Engine**| **Tailwind CSS** | `^4.3.3` | Next-generation Tailwind v4 engine using `@tailwindcss/vite` integration and custom tokens. |
| **Primary Animation**| **GSAP & @gsap/react** | `^3.15.0` / `^2.1.2` | Core cinematic timeline animation engine, ScrollTrigger kinetic reveals, and number count-up interpolation. |
| **Smooth Scrolling**| **Lenis** | `^1.3.26` | Hardware-accelerated inertial smooth scrolling synchronized with the GSAP ticker and lag smoothing. |
| **Parallax Engine**| **Framer Motion** | `^13.4.4` | Powering scroll-linked celestial transforms (`useScroll`, `useTransform`) in the cosmic background. |
| **Particle Physics**| **HTML5 Canvas 2D** | Native | Custom GPU-accelerated particle system with pre-rendered texture blitting, 360° scatter trajectories, and cursor repulsion. |
| **Iconography** | **Phosphor Icons** | `^2.1.10` | High-precision linework iconography (`@phosphor-icons/react`) tailored for modern developer interfaces. |
| **Linter & Quality**| **Oxlint** | `^1.81.0` | High-speed Rust-based linter enforcing clean React patterns and zero-warning syntax hygiene. |
| **WebGL Cursor Engine**| **OGL** | `^1.0.11` | Minimal, high-performance WebGL library rendering custom vertex & fragment shaders for the global glowing cursor trail. |
| **Typography** | **Plus Jakarta Sans & Space Grotesk** | `@fontsource` / Google Fonts | Modern geometric grotesk typography for razor-sharp legibility and futuristic headings. |

---

## 🌟 Key Features & Architecture

### 1. Interactive Particle Headline (`ParticleText.jsx`)
- **Fluid Gathering Animation**: Text forms organically from a 360° screen-wide particle scatter using parametric trajectory curves.
- **Color Segmentation**: Seamlessly highlights words—pure white (`#FFFFFF`) for `"Architect the"` / `"Deploy the"` and vibrant electric blue (`#0088FF`) for `"Cloud."` / `"Future."`.
- **Mobile Responsive Layout**: Automatically reformats to a spacious 4-line layout on viewports under 640px for maximum readability.
- **GPU-Accelerated Blitting**: Employs pre-rendered canvas sprites (`ctx.drawImage`) instead of runtime `ctx.shadowBlur` for solid 60+ FPS rendering.
- **Cursor Repulsion & Brownian Drift**: Multi-harmonic organic drift with interactive spring-damped pointer repulsion.

### 2. Ethereal Glass Hero Section (`Hero.jsx`)
- **Multi-Stage Entrance Timeline**: Orchestrated arrival sequence (particles gather → navbar slides down → tagline clears blur → CTAs spring in → stats cards cascade).
- **Radiant Energy Bloom**: Primary CTA button receives a soft cyan glow pulse (`rgba(56, 189, 248, 0.65)`).
- **Tactile Spring Physics**: Stats cards arrive with `back.out(1.25)` overshoot and neon border flash.
- **Dynamic Rolling Counters**: Live animated number counters (`0 -> 100+`, `0 -> 12+`, `0 -> 6+`, `0 -> 100%`) configured with monospace `tabular-nums`.
- **Semantic SEO Heading**: Renders the particle headline anchor as a real `<h1>` (`as="h1"`) while preserving the interactive canvas effect.

### 3. Floating Capsule Navbar (`Navbar.jsx`)
- **Detached Glass Pill**: Frosted glass backdrop blur (`backdrop-blur-xl`) with sleek white/10 borders.
- **Active Section Tracking**: Throttled with `requestAnimationFrame` to ensure zero scroll lag.
- **Mobile Drawer**: Responsive glass drawer navigation with smooth slide animations.

### 4. Mission Briefing & Bento Grid (`AboutTeaser.jsx`)
- **Asymmetrical Bento Grid**: Double-bezel (`Doppelrand`) cards highlighting Cloud Architecture, CI/CD Pipelines, Containers & Kubernetes, and DevSecOps.
- **ScrollTrigger Kinetics**: Staggered scroll reveals with smooth blur clearing.

### 5. Interactive Accordion Workshops & Events (`EventsSection.jsx` & `AccordionGallery.jsx`)
- **Pinned Responsive Storyboard**: Pinned full-viewport track with dynamically scaled scroll distance and responsive scrub (`0.35s` on mobile, `0.8s` on desktop).
- **Fluid Mobile Accordion Morphing**: Seamless height transitions (`64px` collapsed -> `clamp(350px, 49vh, 395px)` expanded) with coordinated content slide-and-fade, eliminating jarring `display: none` snapping.
- **Desktop 3D Tilt Kinetics**: Expanded cards track the with movement mouse coordinates for subtle perspective rotation.

### 6. Interactive Roster & Domains (`TeamSection.jsx`)
- **Orbital Dock Carousel**: Interactive 3D deck displaying team leads and members across 10 specialized domains.
- **Ultra-Lightweight WebP Portraits**: 30 portraits compressed to high-fidelity WebP format with `loading="lazy"` and `decoding="async"`, reducing payload from 35.7 MB to 0.57 MB.

### 7. Orbiting Moments Community Gallery (`GallerySection.jsx`)
- **Cinematic Community Highlights**: Curated snapshots from cloud workshops, hackathons, and sprint sessions.

### 8. Cosmic Parallax Universe (`SpaceBackground.jsx` & `SpaceJourneyCanvas.jsx`)
- **Multi-Layered Planetary Field**: Layered SVGs including Moon, Ocean Exoplanet, Ringed Titan, Dwarf planets, and twinkling starfields.
- **GPU Hardware Layering**: `will-change: transform, opacity` hints ensure silky 60+ FPS compositor-driven scroll parallax.

### 9. Interactive Shader Glow Cursor (`GlowCursor.jsx`)
- **Custom OGL Shaders**: Full-viewport WebGL cursor trail with cyan/violet dual-color gradient, pulse dynamics, and film grain noise.
- **Touch & Mobile Bypass**: Automatically bypasses WebGL canvas on touch devices (`pointer: coarse` / `hover: none`) to conserve mobile battery and GPU fill-rate.
- **Deep Sleep Optimization**: Automatically suspends the WebGL loop when the cursor is idle or tab is hidden.

### 10. Built-In SEO & Metadata Pipeline (`vite.config.js`, `index.html`)
- **Build-Time Injection (`seoPlugin`)**: Injects `<title>`, `<meta name="description">`, canonical URL, Open Graph/Twitter tags, and prerendered semantic HTML into `dist/index.html` using `VITE_SITE_URL` (defaults to `https://www.awssbgvitp.in`).
- **Structured Data (`JSON-LD @graph`)**: Publishes `Organization`, `WebSite`, and `Event` schema with verified profile links (`sameAs`), campus affiliation, and `512×512` logo.
- **Crawl Files**: Ships `public/robots.txt` and `public/sitemap.xml` (automatically rewritten when `VITE_SITE_URL` is customized).

---

## 📁 Project Structure

```text
vCloudOps/
├── public/
│   ├── Logo/                 # Official brand icons and marks (PNG/SVG)
│   ├── gallery/              # Community highlight images
│   ├── images/events/        # High-resolution optimized WebP event banners
│   ├── team-logos/           # Domain insignia and logos (WebP)
│   ├── team-members/roster/  # Optimized WebP team portraits
│   ├── robots.txt            # Search engine crawler directives
│   └── sitemap.xml           # XML sitemap for https://www.awssbgvitp.in
├── src/
│   ├── components/
│   │   ├── AboutTeaser.jsx   # Mission briefing & pillar cards
│   │   ├── AccordionGallery.css # Fluid accordion transitions & responsive styles
│   │   ├── AccordionGallery.jsx # Interactive horizontal/vertical event accordion
│   │   ├── CosmicWarpTransition.jsx # Route warp gateway transition effect
│   │   ├── EventsSection.jsx # Workshop cards & ScrollTrigger pinned story
│   │   ├── Footer.jsx        # Floating island footer with links & socials
│   │   ├── GallerySection.jsx# Community moments & snapshot gallery
│   │   ├── GlowCursor.jsx    # Hardware-accelerated OGL WebGL glow cursor
│   │   ├── GlowCursor.css    # Cursor canvas layering and viewport styling
│   │   ├── Hero.jsx          # Hero section with CTAs & live rolling stats
│   │   ├── MobileUfoEvents.jsx # Scroll & touch synchronized events showcase
│   │   ├── Navbar.jsx        # Floating capsule nav + Meetup Join Us CTA
│   │   ├── ParticleText.jsx  # 2D canvas particle physics headline (supports as="h1")
│   │   ├── ParticleText.css  # Particle text layout & responsive anchors
│   │   ├── ScrollCue.jsx     # Animated scroll guidance indicator
│   │   ├── SpaceBackground.jsx# Parallax cosmic vector background
│   │   ├── TeamSection.jsx   # Core leadership cards & 3D carousel
│   │   └── space/            # Modular deep-space journey celestial bodies
│   ├── hooks/
│   │   ├── usePageMeta.js    # Route-level document title, meta & canonical hook
│   │   ├── usePageTransition.js # Route transition trigger hook
│   │   ├── useReducedMotion.js # Accessibility hook for motion preferences
│   │   └── useScrolled.js    # Scroll threshold detection hook
│   ├── pages/
│   │   └── Home.jsx          # Primary single-page composition
│   ├── utils/
│   │   └── smoothScroll.js   # Lenis initialization & mobile touch inertia
│   ├── App.css               # Global utility rules
│   ├── App.jsx               # Root application component & router
│   ├── index.css             # Tailwind v4 directives & keyframes
│   ├── main.jsx              # DOM entry point
│   └── pageMeta.js           # Canonical page title & description config
├── docs/
│   └── SPACE_BACKGROUND.md   # Deep-space background architecture notes
├── scripts/
│   ├── check-roster.mjs      # Automated integrity verification for roster
│   ├── make-favicon.js       # Favicon generator
│   └── optimize-images.mjs   # Sharp image compression pipeline (WebP)
├── index.html                # HTML entry template with fonts & JSON-LD schema
├── package.json              # Project dependencies & scripts
├── vercel.json               # Vercel deployment config (cleanUrls, trailingSlash)
├── vite.config.js            # Vite config (port 3000, vendor chunks, seoPlugin)
└── README.md                 # Complete project documentation
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js**: `v18.0.0` or higher
- **npm**: `v9.0.0` or higher

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/AWS-SBG-VITP/vCloudOps.git
   cd vCloudOps
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

### Running the Development Server

Start Vite on port 3000 with Hot Module Replacement (HMR):
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### Building for Production

Compile optimized static assets to the `dist/` directory:
```bash
npm run build
```

Preview the production build locally:
```bash
npm run preview
```

### Code Quality & Lint Checks

Run the high-speed Rust-based linter:
```bash
npm run lint
```

---

## 🤝 Contribution Guidelines

1. **Branching Strategy**:
   - `main`: Production-ready code.
   - `<feature-or-contributor-branch>`: Feature and development branches.
2. **Commit Standard**: Follow [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat:` for new capabilities.
   - `fix:` for bug fixes.
   - `perf:` for performance optimizations.
   - `style:` for UI/CSS modifications.
   - `docs:` for documentation updates.
3. **Verification**: Always run `npm run lint` and verify build correctness prior to opening a pull request.

---

## 🔗 Links & Community

- **Website:** [awssbgvitp.in](https://www.awssbgvitp.in/)
- **AWS Builder Center:** [Student Builder x VIT Pune](https://builder.aws.com/connect/space/2efa3167-3e35-315f-968c-671760a05a75/student-builder-x-vit-pune)
- **Meetup:** [Join AWS SBG](https://www.meetup.com/aws-sbg-at-vishwakarma-university-pune-campus/welcome/join/)
- **GitHub:** [AWS-SBG-VITP](https://github.com/AWS-SBG-VITP)
- **LinkedIn:** [AWS SBG VIT](https://www.linkedin.com/company/awssbgvit)
- **Instagram:** [@awssbgvit](https://www.instagram.com/awssbgvit)
- **Discord:** [Community Server](https://discord.gg/yMZhKMhc2n)
- **Email:** [vcloudops@vit.edu](mailto:vcloudops@vit.edu)

---

## 📄 License

Maintained by the **AWS SBG x VIT (vCloudOps)** Community at VIT Pune.  
Built by students, for students.
