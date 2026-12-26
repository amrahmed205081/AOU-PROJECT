import { Newspaper } from 'lucide-react'
import { useCallback, useState } from 'react'
import { InfographicGallery } from '../components/content/InfographicGallery.tsx'
import { ContentSection } from '../components/home/ContentSection.tsx'
import { FeaturedCategories } from '../components/home/FeaturedCategories.tsx'
import { HeroSlider } from '../components/home/HeroSlider.tsx'
import { HomeLead } from '../components/home/HomeLead.tsx'
import { VideosSection } from '../components/home/VideosSection.tsx'
import { VideoLightbox } from '../components/video/VideoLightbox.tsx'
import {
  type CarouselPick,
  getCarouselSlides,
  getCategoryGallery,
  getReachable,
  getVisibleCategories,
  isPathReachable,
} from '../content/selectors.ts'
import { siteSettings } from '../data/siteSettings.ts'
import { getVideoById, publishedVideos } from '../data/videos.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'
import { homeSeo } from '../seo/seo.ts'
import type { ArticleContent, InfographicContent, VideoContent, VideoItem } from '../types/content.ts'
import './home.css'

/** Carousel picks, alternating type and category; unavailable picks are replaced by the same type. */
const carouselPicks: CarouselPick[] = [
  { type: 'article', id: 'article-lisan-17d56835d7' },
  { type: 'video', id: 'vid-figures-39d59dd4e5' },
  { type: 'infographic', id: 'infographic-qul-755422964c' },
  { type: 'article', id: 'article-phenomena-b5b9137570' },
  { type: 'video', id: 'vid-dialects-1ce0e3e816' },
  { type: 'infographic', id: 'infographic-lisan-86da9065e3' },
  { type: 'article', id: 'article-proverbs-35dd93bfde' },
  { type: 'video', id: 'vid-misc-78668866cf' },
]
/** Editor's picks beside the carousel; missing slugs are skipped. */
const secondarySlugs = ['when-language-errors-trend', 'imru-al-qais', 'arabic-dialects-and-cultural-identity']
const latestLimit = 8
const infographicLimit = 4
/** Excerpts shorter than this read as fragments, so those articles fill later slots. */
const minSummary = 60

/** Interleave lists so consecutive entries come from different categories. */
function interleave<T>(groups: T[][]): T[] {
  const result: T[] = []
  const longest = Math.max(0, ...groups.map((group) => group.length))
  for (let index = 0; index < longest; index += 1) {
    for (const group of groups) if (index < group.length) result.push(group[index])
  }
  return result
}

export function HomePage() {
  usePageMeta(homeSeo())

  const [active, setActive] = useState<VideoItem | null>(null)
  const close = useCallback(() => setActive(null), [])

  const categories = getVisibleCategories()
  const reachable = getReachable()
  const articles = reachable
    .filter((item): item is ArticleContent => item.type === 'article')
    .sort((a, b) => Number(a.summary.length < minSummary) - Number(b.summary.length < minSummary))
  const bySlug = (slug: string) => articles.find((item) => item.slug === slug)

  const secondary = secondarySlugs.map(bySlug).filter((item): item is ArticleContent => Boolean(item))
  const infographics = interleave(categories.map((category) => getCategoryGallery(category.id))).slice(
    0,
    infographicLimit,
  ) as InfographicContent[]
  const featuredVideos = publishedVideos.filter((video) => video.featured)

  const shownBelow = new Set([...secondary, ...infographics, ...featuredVideos].map((item) => item.id))
  const slides = getCarouselSlides(carouselPicks, shownBelow)
  const used = new Set([...secondary, ...slides].map((item) => item.id))

  const perCategory = categories.map((category) =>
    articles.filter((item) => item.categoryId === category.id && !used.has(item.id)),
  )
  const latest = interleave(perCategory).slice(0, latestLimit)

  const openVideo = useCallback((item: VideoContent) => {
    const video = getVideoById(item.id)
    if (video) setActive(video)
  }, [])

  return (
    <div className="page-home">
      <div className="container home-intro">
        <h1>
          {siteSettings.brandName}{' '}
          <span>بوابتك إلى اللغة العربية وهويتها وثقافتها</span>
        </h1>
        <p>يجمع موقع {siteSettings.brandName} مقالات ومقاطع مصوّرة وإنفوجرافيك عن اللغة العربية وتراثها وثقافتها.</p>
      </div>
      {slides.length > 0 ? (
        <div className="container home-lead">
          <HomeLead secondary={secondary}>
            <HeroSlider items={slides} onOpenVideo={openVideo} suspended={active !== null} />
          </HomeLead>
        </div>
      ) : null}

      <div className="container">
        <ContentSection
          id="home-latest"
          title="أحدث المقالات"
          icon={<Newspaper size={18} aria-hidden="true" />}
          items={latest}
        />
      </div>

      {featuredVideos.length > 0 ? (
        <div className="home-band home-band--deep">
          <div className="container">
            <VideosSection
              videos={featuredVideos}
              onOpen={setActive}
              galleryLink={isPathReachable('/videos') ? '/videos' : undefined}
            />
          </div>
        </div>
      ) : null}

      {infographics.length > 0 ? (
        <div className="home-band home-band--paper">
          <div className="container">
            <InfographicGallery
              id="home-infographics"
              title="من معرض الإنفوجرافيك"
              items={infographics}
              showCategory
              className="infographic-gallery--strip"
            />
          </div>
        </div>
      ) : null}

      <div className="container">
        <FeaturedCategories categories={categories} />
      </div>

      {active ? <VideoLightbox video={active} onClose={close} /> : null}
    </div>
  )
}
