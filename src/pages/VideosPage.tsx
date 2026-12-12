import { Clapperboard } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Breadcrumb } from '../components/common/Breadcrumb.tsx'
import { SectionHeading } from '../components/common/SectionHeading.tsx'
import { VideoCard } from '../components/video/VideoCard.tsx'
import { VideoFilterBar } from '../components/video/VideoFilterBar.tsx'
import { VideoLightbox } from '../components/video/VideoLightbox.tsx'
import '../components/video/video.css'
import { getCategoryById } from '../data/categories.ts'
import { getVideosByCategory, publishedVideos } from '../data/videos.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import type { VideoItem } from '../types/content.ts'

export function VideosPage() {
  const [filter, setFilter] = useState('all')
  const [active, setActive] = useState<VideoItem | null>(null)
  const close = useCallback(() => setActive(null), [])

  const list = useMemo(() => getVideosByCategory(filter), [filter])
  const filterLabel = filter === 'all' ? 'كل الأقسام' : getCategoryById(filter)?.name ?? 'القسم'

  usePageMeta({
    title: 'معرض الفيديو',
    description: 'معرض فيديوهات البوابة الثقافية «اللغة هوية وانتماء»: مختارات تحريرية من أبواب العربية.',
    path: '/videos',
  })

  return (
    <div className="container page">
      <section className="banner">
        <img src="/images/calligraphy-book.webp" alt="" />
        <div className="banner__content">
          <h1>معرض الفيديو</h1>
          <p className="video-page__lead">
            مختارات مصوّرة من أبواب البوابة، تُعرض داخل الموقع بأسلوب تحريري هادئ
            يليق بالعربية وهويتها.
          </p>
        </div>
      </section>

      <div data-reveal="fade">
        <Breadcrumb
          items={[
            { label: 'الرئيسية', to: '/' },
            { label: 'معرض الفيديو' },
          ]}
        />

        <SectionHeading
          title="مختارات المعرض"
          icon={<Clapperboard size={18} aria-hidden="true" />}
        />

        <VideoFilterBar value={filter} onChange={setFilter} />

        <p className="video-page__count" aria-live="polite">
          {list.length} مقطع في «{filterLabel}» من أصل {publishedVideos.length}
        </p>

        {list.length === 0 ? (
          <div className="video-empty" role="status">
            <strong>لا نتائج في هذا القسم</strong>
            <p>جرّب قسماً آخر، أو ارجع إلى «الكل» لعرض المعرض كاملاً.</p>
          </div>
        ) : (
          <div className="videos">
            {list.map((video, index) => (
              <VideoCard
                key={video.id}
                video={video}
                index={index}
                onOpen={setActive}
              />
            ))}
          </div>
        )}
      </div>

      {active ? <VideoLightbox video={active} onClose={close} /> : null}
    </div>
  )
}
