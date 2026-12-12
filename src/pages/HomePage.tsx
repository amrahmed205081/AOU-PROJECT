import { BarChart3, Newspaper } from 'lucide-react'
import { useCallback, useState } from 'react'
import { ContentSection } from '../components/home/ContentSection.tsx'
import { FeaturedCategories } from '../components/home/FeaturedCategories.tsx'
import { HeroSlider } from '../components/home/HeroSlider.tsx'
import { LatestAdditions } from '../components/home/LatestAdditions.tsx'
import { VideosSection } from '../components/home/VideosSection.tsx'
import { VideoLightbox } from '../components/video/VideoLightbox.tsx'
import { getFeatured, getReachable, getVisibleCategories, isPathReachable, isReachable } from '../content/selectors.ts'
import { siteSettings } from '../data/siteSettings.ts'
import { getVideoById, publishedVideos } from '../data/videos.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import type { ArticleContent, ContentItem, InfographicContent, VideoItem } from '../types/content.ts'
import './home.css'

const heroLimit = 5
const latestLimit = 5
const gridLimit = 4

export function HomePage() {
  usePageMeta({
    title: siteSettings.name,
    description: siteSettings.description,
    path: '/',
  })

  const [active, setActive] = useState<VideoItem | null>(null)
  const close = useCallback(() => setActive(null), [])
  const openItem = useCallback((item: ContentItem) => {
    const video = getVideoById(item.id)
    if (video) setActive(video)
  }, [])

  const hero = getFeatured().filter(isReachable).slice(0, heroLimit)
  const latest = getReachable()
    .filter((item) => !item.featured)
    .slice(0, latestLimit)
  const featuredVideos = publishedVideos.filter((video) => video.featured)
  const articles = getReachable('article').slice(0, gridLimit) as ArticleContent[]
  const infographics = getReachable('infographic').slice(0, gridLimit) as InfographicContent[]
  const categories = getVisibleCategories()

  return (
    <div className="container page-home">
      {hero.length > 0 || latest.length > 0 ? (
        <div className={hero.length > 0 && latest.length > 0 ? 'home-grid' : 'home-grid home-grid--single'}>
          {hero.length > 0 ? (
            <div className="home-main">
              <HeroSlider items={hero} onOpenVideo={openItem} />
            </div>
          ) : null}
          {latest.length > 0 ? (
            <aside className="home-side" data-reveal="soft">
              <LatestAdditions items={latest} onOpenVideo={openItem} />
            </aside>
          ) : null}
        </div>
      ) : null}
      <VideosSection
        videos={featuredVideos}
        onOpen={setActive}
        galleryLink={isPathReachable('/videos') ? '/videos' : undefined}
      />
      <ContentSection
        id="home-articles"
        title="مقالات"
        icon={<Newspaper size={18} aria-hidden="true" />}
        items={articles}
      />
      <ContentSection
        id="home-infographics"
        title="إنفوجرافيك"
        icon={<BarChart3 size={18} aria-hidden="true" />}
        items={infographics}
      />
      <FeaturedCategories categories={categories} />
      {active ? <VideoLightbox video={active} onClose={close} /> : null}
    </div>
  )
}
