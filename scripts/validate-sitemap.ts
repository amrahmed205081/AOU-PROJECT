import { readFileSync } from 'node:fs'
import { contentSource } from '../src/content/selectors.ts'
import { summarize } from '../src/content/validate.ts'
import { checkRobots, checkSitemap } from './sitemap.ts'

const sitemapFile = new URL('../public/sitemap.xml', import.meta.url)
const robotsFile = new URL('../public/robots.txt', import.meta.url)

const report = checkSitemap(readFileSync(sitemapFile), contentSource)
const { errors, warnings } = summarize([...report.issues, ...checkRobots(readFileSync(robotsFile, 'utf8'))])

console.log(`Sitemap: ${report.locs.length} URL(s), ${report.expected.length} expected`)
for (const loc of report.locs) {
  const decoded = decodeURI(loc)
  console.log(`  ${loc}${decoded === loc ? '' : `  (${decoded})`}`)
}

for (const issue of warnings) console.warn(`WARN  [${issue.code}] ${issue.message}${issue.ref ? ` -> ${issue.ref}` : ''}`)
for (const issue of errors) console.error(`ERROR [${issue.code}] ${issue.message}${issue.ref ? ` -> ${issue.ref}` : ''}`)

console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`)
if (errors.length > 0) process.exit(1)
