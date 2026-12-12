import { contentSource, currentLinks, getPublished, getVisibleCategories } from '../src/content/selectors.ts'
import { summarize, validateContent } from '../src/content/validate.ts'

const { errors, warnings } = summarize(validateContent(contentSource, currentLinks))
const byType = (type: string) => contentSource.items.filter((item) => item.type === type)

console.log('Content catalog')
for (const type of ['video', 'article', 'infographic'] as const) {
  const total = byType(type).length
  const published = getPublished(type).length
  console.log(`  ${type.padEnd(12)} ${published} published / ${total - published} hidden`)
}
console.log(`  categories   ${getVisibleCategories().map((category) => category.id).join(', ')} visible`)
console.log(`  topics       ${contentSource.topics.length} defined`)

for (const issue of warnings) console.warn(`WARN  [${issue.code}] ${issue.message}`)
for (const issue of errors) console.error(`ERROR [${issue.code}] ${issue.message}`)

console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`)
if (errors.length > 0) process.exit(1)
