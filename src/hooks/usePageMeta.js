import { useEffect } from 'react'

function setMetaTag(selector, attrName, attrValue, content) {
  let el = document.head.querySelector(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrName, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setCanonical(url) {
  let link = document.head.querySelector('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.setAttribute('rel', 'canonical')
    document.head.appendChild(link)
  }
  link.setAttribute('href', url)
}

/**
 * Updates document title, meta description, canonical URL, and Open Graph/Twitter tags per route.
 */
export function usePageMeta({ title, description, path = '/' }) {
  useEffect(() => {
    const baseUrl = new URL(document.querySelector('link[rel="canonical"]').href).origin
    const normalizedPath = path.startsWith('/') ? path : `/${path}`
    const fullUrl = `${baseUrl}${normalizedPath}`

    if (title) {
      document.title = title
      setMetaTag('meta[property="og:title"]', 'property', 'og:title', title)
      setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title)
    }

    if (description) {
      setMetaTag('meta[name="description"]', 'name', 'description', description)
      setMetaTag('meta[property="og:description"]', 'property', 'og:description', description)
      setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', description)
    }

    setCanonical(fullUrl)
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', fullUrl)
  }, [title, description, path])
}
