import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { contentSource } from '../src/content/selectors.ts'
import { expectedSitemapPaths, sitemapLoc, sitemapNamespace } from './sitemap.ts'

export function renderSitemap() {
  const urls = expectedSitemapPaths(contentSource)
    .map((path) => `  <url><loc>${sitemapLoc(path).replace(/&/g, '&amp;')}</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="${sitemapNamespace}">\n${urls}\n</urlset>\n`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('../public/sitemap.xml', import.meta.url), renderSitemap())
  console.log('Updated public/sitemap.xml')
}
