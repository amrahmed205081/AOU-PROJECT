import { Search } from 'lucide-react'
import { type FormEvent, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ContentListing } from '../components/content/ContentListing.tsx'
import { searchContent } from '../content/selectors.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const initial = params.get('q') ?? ''
  const [value, setValue] = useState(initial)
  const results = useMemo(() => searchContent(initial), [initial])

  usePageMeta({
    title: initial ? `نتائج البحث: ${initial}` : 'بحث',
    description: 'ابحث في عناوين المواد المنشورة ووصفها وأقسامها.',
    path: initial ? `/search?q=${encodeURIComponent(initial)}` : '/search',
  })

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = value.trim()
    setParams(query ? { q: query } : {})
  }

  return (
    <div className="container page">
      <div className="search-hero">
        <h1>{initial ? 'نتائج البحث' : 'كل المواد المنشورة'}</h1>
        <form className="search" role="search" onSubmit={onSubmit}>
          <label className="visually-hidden" htmlFor="page-search">عبارة البحث</label>
          <input
            id="page-search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="ابحث بالعنوان أو الوصف أو اسم القسم"
          />
          <button type="submit" aria-label="بحث">
            <Search size={18} />
          </button>
        </form>
        <p className="results-count" aria-live="polite">
          {initial ? `${results.length} نتيجة مطابقة` : `${results.length} مادة منشورة`}
        </p>
      </div>
      <div data-reveal="soft">
        {results.length === 0 ? (
          <div className="empty">لا توجد نتائج مطابقة. جرّب اسم قسم مثل «اللهجات» أو كلمة من العنوان.</div>
        ) : (
          <ContentListing items={results} idPrefix="search" />
        )}
      </div>
    </div>
  )
}
