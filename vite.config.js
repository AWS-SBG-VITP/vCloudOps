import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { pageMeta } from './src/pageMeta.js'

const DEFAULT_SITE_URL = 'https://www.awssbgvitp.in'

const prerenderedBody = {
  home: `<main style="background:#050B18;color:#F8FAFC;min-height:100vh;padding:6rem 1.5rem;font-family:'Plus Jakarta Sans',sans-serif;max-width:64rem;margin:0 auto;">
      <header>
        <p>AWS SBG x VIT (vCloudOps) &middot; Vishwakarma Institute of Technology, Pune</p>
        <h1>Architect the Cloud. Deploy the Future.</h1>
        <p>The official AWS Student Builder Group at VIT Pune — building hands-on cloud, DevOps, and AI systems together.</p>
        <nav aria-label="Primary">
          <a href="#about">Our Mission</a> &middot;
          <a href="#events">Events &amp; Workshops</a> &middot;
          <a href="#team">Core Leadership</a> &middot;
          <a href="#gallery">Gallery</a>
        </nav>
      </header>
      <section id="about">
        <h2>We don't just learn the cloud — we build it.</h2>
        <p>AWS SBG x VIT (vCloudOps) is a student-led engineering collective at VIT Pune bridging the gap between university coursework and production engineering. From self-healing Kubernetes clusters to immutable infrastructure — we ship real systems with measurable impact.</p>
        <ul>
          <li><strong>Cloud Systems:</strong> High-availability AWS infrastructure, multi-region setups, and secure serverless microservices.</li>
          <li><strong>Automated Delivery:</strong> Production CI/CD pipelines, containerized workloads with Docker, and automated Kubernetes orchestration.</li>
          <li><strong>Student Community:</strong> Hands-on campus lab sprints, hackathons, and real-world production engineering mentorship.</li>
        </ul>
      </section>
      <section id="events">
        <h2>Level Up Your Cloud Craft</h2>
        <ul>
          <li><strong>CodeWars: Team Coding Contest</strong> (24 Jan 2027, Online; finals 7 Feb 2027, VIT Pune) — Coding problems for teams of 1 to 3 from any college. <a href="https://unstop.com/o/6a13woZ">Register on Unstop</a></li>
          <li><strong>Rogue Protocol: Team AI and ML Contest</strong> (27 Jan 2027, Online; finals 7 Feb 2027, VIT Pune) — Machine learning for teams of 2 to 4, beginners welcome. <a href="https://unstop.com/o/T4OUJwW">Register on Unstop</a></li>
          <li><strong>RAG &amp; Roll: Intro to AWS and CNCF</strong> (5 Dec 2026, New Seminar Hall, VIT Pune) — Build your own AI chatbot on AWS and get started with Cloud Native &amp; CNCF.</li>
          <li><strong>Commit to Git: Hands-On Git &amp; GitHub Workshop</strong> (12 Oct 2026, Classroom, VIT Pune) — Repository management, branching, and real-world pull requests.</li>
          <li><strong>Weekly AWS Builder Workshops</strong> (Every Sunday, Online Live) — Serverless APIs with AWS Lambda, Amazon S3, CloudFront, and Amazon Bedrock.</li>
          <li><strong>26 Roadmap: AI &amp; Agentic AI Hackathon</strong> (TBA) — Autonomous Agentic AI, RAG, and Machine Learning on AWS.</li>
        </ul>
      </section>
      <footer>
        <p>Contact: <a href="mailto:vcloudops@vit.edu">vcloudops@vit.edu</a> &middot; VIT Pune &middot; Bibwewadi</p>
        <p>
          <a href="https://github.com/AWS-SBG-VITP">GitHub</a> &middot;
          <a href="https://www.linkedin.com/company/awssbgvit">LinkedIn</a> &middot;
          <a href="https://www.instagram.com/awssbgvit">Instagram</a> &middot;
          <a href="https://chat.whatsapp.com/DCksdZE5cH2ChTyDUolMAy">WhatsApp</a> &middot;
          <a href="https://builder.aws.com/connect/space/2efa3167-3e35-315f-968c-671760a05a75/student-builder-x-vit-pune">AWS Builder Center</a>
        </p>
      </footer>
    </main>`,
}

function renderPage(html, page, body, origin) {
  const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  const title = escape(page.title)
  const description = escape(page.description)
  const url = origin + page.path
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
  ]
  return html
    .replace('<!-- page metadata -->', tags.join('\n    '))
    .replace('<!-- prerendered content -->', body)
}

function seoPlugin() {
  let origin
  let isDev
  return {
    name: 'vcloudops-seo',
    configResolved(config) {
      origin = new URL(config.env.VITE_SITE_URL || DEFAULT_SITE_URL).origin
      isDev = config.command === 'serve'
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const template = html.replaceAll('__SITE_URL__', origin)
        if (!isDev) return template
        return renderPage(template, pageMeta.home, prerenderedBody.home, origin)
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html']
        if (!index) return
        index.source = renderPage(index.source, pageMeta.home, prerenderedBody.home, origin)
      },
    },
    writeBundle(options) {
      if (origin === DEFAULT_SITE_URL) return
      for (const file of ['robots.txt', 'sitemap.xml']) {
        const filePath = path.join(options.dir, file)
        const content = fs.readFileSync(filePath, 'utf8')
        fs.writeFileSync(filePath, content.replaceAll(DEFAULT_SITE_URL, origin))
      }
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    seoPlugin(),
  ],
  server: {
    port: 3000,
    host: true,
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('@phosphor-icons')) {
              return 'vendor-icons'
            }
            if (/[\\/]node_modules[\\/]three[\\/]/.test(id)) {
              return 'vendor-three'
            }
            if (id.includes('ogl')) {
              return 'vendor-webgl'
            }
            if (id.includes('gsap') || id.includes('framer-motion') || id.includes('lenis')) {
              return 'vendor-animation'
            }
            if (/[\\/]node_modules[\\/](react|react-dom|react-router-dom|scheduler)[\\/]/.test(id)) {
              return 'vendor-react'
            }
          }
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
})
