import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

import { pageMeta } from './src/pageMeta.js'

const DEFAULT_SITE_URL = 'https://www.awssbgvitp.in'

function renderPage(html, page, origin) {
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
  return html.replace('<!-- page metadata -->', tags.join('\n    '))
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
      handler(html, ctx) {
        const template = html.replaceAll('__SITE_URL__', origin)
        if (!isDev) return template
        const path = (ctx.originalUrl || ctx.path).split('?')[0]
        return renderPage(template, /^\/join\/?$/.test(path) ? pageMeta.join : pageMeta.home, origin)
      },
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const index = bundle['index.html']
        if (!index) return
        const template = index.source
        index.source = renderPage(template, pageMeta.home, origin)
        this.emitFile({ type: 'asset', fileName: 'join.html', source: renderPage(template, pageMeta.join, origin) })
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
