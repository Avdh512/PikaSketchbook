import { useEffect } from 'react'

interface SeoProps {
  title: string
  description: string
  path?: string
  image?: string
  noindex?: boolean
  jsonLd?: Record<string, unknown>
}

function setMeta(attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attribute, key)
    document.head.appendChild(element)
  }
  element.content = content
}

export default function Seo({ title, description, path, image, noindex = false, jsonLd }: SeoProps) {
  useEffect(() => {
    document.title = title
    setMeta('name', 'description', description)
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:type', 'website')
    setMeta('property', 'og:site_name', 'PikaSketchbook')
    setMeta('name', 'twitter:card', 'summary_large_image')
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)

    const origin = window.location.origin
    const canonical = `${origin}${path || window.location.pathname}`
    setMeta('property', 'og:url', canonical)

    const imageUrl = `${origin}${image || '/og-cover.jpg'}`
    setMeta('property', 'og:image', imageUrl)
    setMeta('name', 'twitter:image', imageUrl)

    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (!canonicalLink) {
      canonicalLink = document.createElement('link')
      canonicalLink.rel = 'canonical'
      document.head.appendChild(canonicalLink)
    }
    canonicalLink.href = canonical

    const existing = document.getElementById('pikasketchbook-jsonld')
    existing?.remove()
    if (jsonLd) {
      const script = document.createElement('script')
      script.id = 'pikasketchbook-jsonld'
      script.type = 'application/ld+json'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }

    return () => {
      document.getElementById('pikasketchbook-jsonld')?.remove()
    }
  }, [title, description, path, image, noindex, jsonLd])

  return null
}
