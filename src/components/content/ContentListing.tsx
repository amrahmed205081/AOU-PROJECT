import { BarChart3, Clapperboard, Newspaper } from 'lucide-react'
import { type ReactNode, useCallback, useState } from 'react'
import { getVideoById } from '../../data/videos.ts'
import type { ArticleContent, ContentItem, ContentType, InfographicContent, VideoItem } from '../../types/content.ts'
import { SectionHeading } from '../common/SectionHeading.tsx'
import { VideoCard } from '../video/VideoCard.tsx'
import { VideoLightbox } from '../video/VideoLightbox.tsx'
import '../video/video.css'
import { ContentCard } from './ContentCard.tsx'
import { typePlural } from './labels.ts'

const icons: Record<ContentType, ReactNode> = {
  video: <Clapperboard size={18} aria-hidden="true" />,
  article: <Newspaper size={18} aria-hidden="true" />,
  infographic: <BarChart3 size={18} aria-hidden="true" />,
}

const order: ContentType[] = ['video', 'article', 'infographic']

interface ContentListingProps {
  items: ContentItem[]
  idPrefix: string
  hideCategory?: boolean
}

export function ContentListing({ items, idPrefix, hideCategory }: ContentListingProps) {
  const [active, setActive] = useState<VideoItem | null>(null)
  const close = useCallback(() => setActive(null), [])

  const groups = order
    .map((type) => ({ type, list: items.filter((item) => item.type === type) }))
    .filter((group) => group.list.length > 0)

  return (
    <>
      {groups.map(({ type, list }) => {
        const headingId = `${idPrefix}-${type}`
        return (
          <section className="band listing-group" aria-labelledby={headingId} key={type}>
            <SectionHeading id={headingId} title={typePlural[type]} icon={icons[type]} />
            {type === 'video' ? (
              <div className="videos">
                {list.map((item, index) => {
                  const video = getVideoById(item.id)
                  return video ? <VideoCard key={item.id} video={video} index={index} onOpen={setActive} /> : null
                })}
              </div>
            ) : (
              <div className="cards">
                {list.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item as ArticleContent | InfographicContent}
                    hideCategory={hideCategory}
                  />
                ))}
              </div>
            )}
          </section>
        )
      })}
      {active ? <VideoLightbox video={active} onClose={close} /> : null}
    </>
  )
}
