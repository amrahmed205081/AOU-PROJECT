import { Link } from 'react-router-dom'
import { siteSettings } from '../../data/siteSettings.ts'

export function BrandHeader() {
  return (
    <header className="brand">
      <Link className="brand__home" to="/" aria-label={`${siteSettings.brandName} – ${siteSettings.slogan}`}>
        <img
          className="brand__banner"
          src="/images/brand/banner-panorama.jpg"
          alt={siteSettings.logoAlt}
          width={1280}
          height={260}
          fetchPriority="high"
        />
      </Link>
    </header>
  )
}
