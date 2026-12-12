import { Link } from 'react-router-dom'
import { SocialIcons } from '../common/SocialIcons.tsx'
import { categoryPath } from '../../content/routes.ts'
import { getVisibleCategories } from '../../content/selectors.ts'
import { homeLink, siteLinks, utilityLinks } from '../../data/navigation.ts'
import { siteSettings } from '../../data/siteSettings.ts'

const categories = getVisibleCategories()
const [videosLink, searchLink] = siteLinks

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div>
          <img className="footer__logo" src={siteSettings.logo} alt={siteSettings.logoAlt} />
          <p>{siteSettings.tagline}</p>
        </div>
        <div>
          <h2>الأقسام</h2>
          {categories.map((category) => (
            <Link key={category.id} to={categoryPath(category)}>{category.name}</Link>
          ))}
        </div>
        <div>
          <h2>الموقع</h2>
          <Link to={homeLink.to}>{homeLink.label}</Link>
          <Link to={videosLink.to}>{videosLink.label}</Link>
          {utilityLinks.map((link) => (
            <Link key={link.to} to={link.to}>{link.label}</Link>
          ))}
          <Link to={searchLink.to}>{searchLink.label}</Link>
          <SocialIcons />
        </div>
      </div>
      <div className="container footer__base">
        <p>© {new Date().getFullYear()} {siteSettings.name}. {siteSettings.copyright}.</p>
      </div>
    </footer>
  )
}
