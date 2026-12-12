import { Clapperboard } from 'lucide-react'
import type { VideoItem } from '../../types/content.ts'
import { SectionHeading } from '../common/SectionHeading.tsx'
import { VideoCard } from '../video/VideoCard.tsx'
import '../video/video.css'

interface VideosSectionProps {
  videos: VideoItem[]
  onOpen: (video: VideoItem) => void
  galleryLink?: string
}

export function VideosSection({ videos, onOpen, galleryLink }: VideosSectionProps) {
  if (videos.length === 0) return null

  return (
    <section className="band" aria-labelledby="videos" data-reveal>
      <SectionHeading
        id="videos"
        title="فيديوهات مختارة"
        icon={<Clapperboard size={18} aria-hidden="true" />}
        to={galleryLink}
        linkLabel="معرض الفيديو"
      />
      <div className="videos">
        {videos.map((video, index) => (
          <VideoCard key={video.id} video={video} index={index} onOpen={onOpen} />
        ))}
      </div>
    </section>
  )
}
