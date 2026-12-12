import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { categoryPath, topicPath } from '../../content/routes.ts'
import { getItemTopic } from '../../content/selectors.ts'
import { getCategoryById } from '../../data/categories.ts'
import type { VideoItem } from '../../types/content.ts'

interface VideoCardProps {
  video: VideoItem
  index?: number
  onOpen: (video: VideoItem) => void
}

export function VideoCard({ video, index = 0, onOpen }: VideoCardProps) {
  const category = getCategoryById(video.categoryId)
  const topic = getItemTopic(video)
  const delay = Math.min(index, 11) * 0.05

  return (
    <article
      className="video-card"
      style={{ animationDelay: `${delay}s` }}
    >
      <button
        className="video-card__media"
        type="button"
        onClick={() => onOpen(video)}
        aria-label={
          video.source
            ? `تشغيل: ${video.title}`
            : `عرض بطاقة المقطع: ${video.title}`
        }
      >
        <img
          src={video.poster}
          alt={video.posterAlt}
          loading="lazy"
          decoding="async"
          width={640}
          height={360}
          style={video.posterFocus ? { objectPosition: video.posterFocus } : undefined}
        />
        <div className="video-card__shade" aria-hidden="true" />
        <span className="video-card__play" aria-hidden="true">
          <Play size={22} fill="currentColor" />
        </span>
        {video.duration ? (
          <span className="video-card__duration">{video.duration}</span>
        ) : null}
      </button>
      <div className="video-card__body">
        <div className="video-card__meta">
          {category ? (
            <Link className="badge" to={categoryPath(category)}>
              {category.name}
            </Link>
          ) : null}
          {category && topic ? (
            <Link className="badge badge--soft" to={topicPath(category, topic)}>
              {topic.name}
            </Link>
          ) : null}
        </div>
        <h3>
          <button className="video-card__title" type="button" onClick={() => onOpen(video)}>
            {video.title}
          </button>
        </h3>
        <p>{video.excerpt}</p>
      </div>
    </article>
  )
}
