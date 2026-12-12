import { Suspense, useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useScrollReveal } from '../../hooks/useScrollReveal.ts'
import { useDisplayLocation } from '../transition/displayLocation.tsx'
import { BrandHeader } from './BrandHeader.tsx'
import { Footer } from './Footer.tsx'
import { MainNav } from './MainNav.tsx'
import { TopBar } from './TopBar.tsx'

export function SiteLayout() {
  const { pathname } = useDisplayLocation()
  useScrollReveal(pathname)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <a className="skip" href="#content">تخطي إلى المحتوى</a>
      <TopBar />
      <BrandHeader />
      <MainNav />
      <main id="content">
        <Suspense fallback={<div className="loading">جارٍ التحميل…</div>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </>
  )
}
