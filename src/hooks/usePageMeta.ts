import { useEffect } from 'react'
import { headTags, jsonLdText, type PageSeo } from '../seo/seo.ts'

function upsert(selector: string, create: () => HTMLElement) {
  return document.head.querySelector<HTMLElement>(selector) ?? document.head.appendChild(create())
}

/** Applies a page's SEO head; the build writes the same tags into each route's static HTML. */
export function usePageMeta(seo: PageSeo) {
  const key = JSON.stringify(seo)
  useEffect(() => {
    const page = JSON.parse(key) as PageSeo
    document.title = page.title
    const tags = headTags(page)

    for (const tag of tags) {
      if (tag.kind === 'link') {
        const link = upsert(`link[rel="${tag.key}"]`, () => Object.assign(document.createElement('link'), { rel: tag.key }))
        link.setAttribute('href', tag.value)
      } else {
        const meta = upsert(`meta[${tag.attribute}="${tag.key}"]`, () => {
          const element = document.createElement('meta')
          element.setAttribute(tag.attribute, tag.key)
          return element
        })
        meta.setAttribute('content', tag.value)
      }
    }
    if (!page.path) {
      document.head.querySelector('link[rel="canonical"]')?.remove()
      document.head.querySelector('meta[property="og:url"]')?.remove()
    }

    document.head.querySelectorAll('script[data-seo-jsonld]').forEach((script) => script.remove())
    if (page.jsonLd) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.dataset.seoJsonld = ''
      script.text = jsonLdText(page.jsonLd)
      document.head.appendChild(script)
    }
  }, [key])
}
