import { Link } from 'react-router-dom'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { notFoundSeo } from '../seo/seo.ts'

export function NotFoundPage() {
  usePageMeta(notFoundSeo())

  return (
    <div className="container page">
      <div className="empty">
        <h1>الصفحة غير موجودة</h1>
        <p>ربما تغيّر الرابط، أو أن المادة لم تُضف بعد إلى المعاينة.</p>
        <Link className="btn" to="/">العودة إلى الرئيسية</Link>
      </div>
    </div>
  )
}
