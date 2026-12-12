import { siteSettings } from '../data/siteSettings.ts'
import { usePageMeta } from '../hooks/usePageMeta.ts'

export function AboutPage() {
  usePageMeta({
    title: 'من نحن',
    description: siteSettings.description,
    path: '/about',
  })

  return (
    <div className="container page">
      <section className="banner">
        <img src="/images/kufic.webp" alt="" />
        <div className="banner__content">
          <h1>من نحن</h1>
          <p>{siteSettings.tagline}</p>
        </div>
      </section>
      <div className="prose-page prose" data-reveal>
        <p>
          لسان الضاد منصة ثقافية رقمية تهدف إلى الاحتفاء باللغة العربية، وإبراز جمالها وتنوعها وثرائها، من خلال محتوى مرئي ومعرفي متنوع.
        </p>
        <p>
          تجمع المنصة موضوعات عن اللغة العربية واللهجات والأمثال والتراث والظواهر اللغوية، وتسعى إلى تقديم المعرفة بأسلوب معاصر يجمع بين الأصالة وسهولة الوصول.
        </p>
      </div>
    </div>
  )
}
