# SEO audit report — لسان الضاد

Date: 26 December 2026. Local production build; not committed, pushed, or deployed.

## Brand identity

The homepage now presents **لسان الضاد** as the primary name of the website. The same name appears at the beginning of the homepage title and description, in the visible H1 and introduction, in the banner's Arabic alt text, in Open Graph and Twitter/X metadata, and in the `WebSite` and `Organization` structured data. «اللغة هوية وانتماء» is declared as the alternate name. Every other indexable page ends its title with «| لسان الضاد», and the banner links back to the homepage with an accessible label naming the brand.

These changes make the site's signals consistent. They do not guarantee indexing or any particular ranking.

## 1. Homepage title and meta description

- **Title:** لسان الضاد | بوابتك إلى اللغة العربية وهويتها وثقافتها
- **Description:** لسان الضاد بوابة ثقافية عربية تهتم باللغة العربية وآدابها، واللهجات، والأمثال الشعبية، والشخصيات الأدبية، والتعبيرات اللغوية، والمعرفة الثقافية. اللغة هوية وانتماء.
- **Canonical:** `https://lesaneldad.com/`
- **Introduction:** يجمع موقع لسان الضاد مقالات ومقاطع مصوّرة وإنفوجرافيك عن اللغة العربية وتراثها وثقافتها.
- **Banner alt text:** شعار لسان الضاد – اللغة هوية وانتماء

## 2. Homepage H1

`لسان الضاد بوابتك إلى اللغة العربية وهويتها وثقافتها`

It is the only H1 on the homepage and is visible on desktop and mobile.

## 3. Arabic keyword map

See [seo-keyword-map.md](seo-keyword-map.md). Brand searches are assigned to the homepage. Each category and all 42 articles have keywords based on their actual content. The category named لسان الضاد uses a search title beginning with «اللغة العربية», which keeps the standalone brand phrase focused on the homepage. No `meta keywords` tag was added.

| Page | Primary keyword |
| --- | --- |
| Homepage | لسان الضاد |
| لسان الضاد | اللغة العربية |
| قل ولا تقل | قل ولا تقل |
| اللهجات | اللهجات العربية |
| شخصيات | أعلام الأدب العربي |
| ظواهر غريبة | ظواهر لغوية |
| حكم وأمثال | أمثال شعبية عربية |
| منوعات | الثقافة العربية |

## 4. Pages audited

**58 indexable pages:** 1 homepage, 7 categories, 4 video topic pages, 42 published articles, and 4 static pages (`/videos`, `/about`, `/contact`, `/contribute`).

Each was checked both as initial HTML without JavaScript and after React rendered it. The final audit reported **0 issues**. All pages have unique Arabic titles and descriptions, one H1, `lang="ar"`, `dir="rtl"`, a self-referencing canonical URL matching the sitemap, matching Open Graph and Twitter/X metadata, and `index, follow, max-image-preview:large`. No skipped heading levels were found in the main content.

Also checked: search results, an unknown URL, a draft article, and a nonexistent video URL. All four are `noindex, follow`. Client-side navigation updates the metadata and restores indexing directives when returning from a 404 page.

Browser checks covered the homepage, a category, an article, and the video gallery at 1440×900 and 390×844. All 58 pages were also checked for horizontal overflow on mobile; none was found. The mobile menu, search, video viewer, image viewer, related-article navigation, and browser back button worked.

## 5. Metadata issues fixed

- Replaced the generic homepage metadata, which previously used only the slogan, with brand-first metadata.
- Gave all seven categories unique titles and descriptions reflecting their published content. Category pages retain their existing introductions and list every published article.
- Added SEO-only descriptions for 36 articles whose excerpts were short, truncated, or too general, and SEO-only titles for 6 articles with overly short or unclear titles. The remaining article metadata was preserved.
- Replaced generic descriptions on the about, contact, contribute, and video gallery pages.
- Created a readable 1200×630 homepage sharing image from the existing logo. The build generates 1200×630 sharing images for all 7 categories and the 26 articles that have their own images, without cropping. The other 16 articles use their category's image.
- All social image URLs are absolute and use `https://lesaneldad.com`.
- Search results now share one canonical URL and are excluded from indexing.

Article text, IDs, slugs, authors, publication status, and infographic associations were not changed.

## 6. Structured data

- **Homepage:** `Organization`, `WebSite`, and `WebPage`, with the name لسان الضاد, alternate name اللغة هوية وانتماء, and the existing square logo `/logo/logo.jpg`.
- **Search:** `SearchAction` points to the existing working search at `/search?q=…`.
- **Articles:** `Article` and `BreadcrumbList`. Each article uses its original headline, the displayed author, its image, the publisher, and its canonical URL. No publication dates are emitted because the article records do not contain them.
- **Categories and topics:** `CollectionPage` and `BreadcrumbList`, plus an `ItemList` of the listed articles.
- **Other static pages:** appropriate page types and breadcrumbs.
- No social `sameAs` links were added because no social profiles are configured. No reviews, ratings, or `VideoObject` entries were added.

Validation was local: every page's JSON-LD parsed successfully, graph references resolved, required fields were present, URLs used the canonical domain, and initial and rendered data matched. Google's Rich Results Test and the Schema Markup Validator were not run against this undeployed build.

## 7. Sitemap and robots.txt

The sitemap contains **58 unique URLs**, all on `https://lesaneldad.com`, without query strings or trailing slashes. Every URL returned HTTP 200 locally and matched its page's canonical URL. It includes the homepage, 7 categories, 4 topics, 42 articles, and 4 static pages.

Search, drafts, unknown routes, and video or image viewer overlays are excluded. None of the 28 draft articles is generated as a page or listed in the sitemap.

Every production build regenerates `dist/sitemap.xml` from published content. Run `npm run generate:sitemap` to update the checked-in `public/sitemap.xml`; the build's validation step fails if that file is out of date.

`public/robots.txt` allows all crawlers to access all paths, including CSS, JavaScript, and images, and references `https://lesaneldad.com/sitemap.xml`.

**Hosting:** every indexable route is now generated as static HTML. `vercel.json` uses clean URLs and redirects trailing-slash URLs to the version without a trailing slash. The previous catch-all rewrite was removed, so Vercel should serve `404.html` with HTTP 404 for unknown routes. This hosting behavior must be confirmed after deployment; the local Vite preview returns 200 for unknown routes, although those pages still carry `noindex`.

## 8. Internal linking

- The homepage, main navigation, and footer link to all seven categories.
- Each category links to all of its published articles.
- Related articles now rotate through the same category instead of always showing the first three, and each article with related content links to «جميع مقالات قسم …».
- All 58 indexable pages are reachable through normal links in both the initial HTML and the rendered site. In the rendered site, every page is at most two clicks from the homepage. No broken internal links or orphan pages were found.

## 9. Images and video

**Images:** 90 content image references were checked; none were missing, and all had Arabic alt text. Category artwork now has descriptive Arabic alt text. Existing image paths and filenames were preserved. The banner is preloaded, and the first article image loads eagerly when it appears within the first three content blocks. Other article images and card images remain lazy-loaded. Article images have width and height attributes; cards use fixed CSS aspect ratios. The infographic and image viewers remain unchanged.

The image attached to `/article/beauty-of-arabic-expression` shows an infographic about justice in society. Its alt text describes that image accurately, but the infographic appears unrelated to the article. The association was preserved for editorial review.

**Video:** the 25 published videos open in the existing lightbox from `/videos`, category pages, topic pages, and the homepage. They have no dedicated URLs. The viewer, video records, IDs, and media URLs were left unchanged. The content warning remains visible:

`WARN [route-pending] 25 published item(s) need the /video/ route before they can be linked`

### Future proposal: dedicated video pages

1. Add a route such as `/video/:slug` using each video's existing slug, keeping existing IDs and R2 media URLs.
2. Show the playable video, its Arabic title, description, category, and links to related articles or videos.
3. Record each video's real upload date and verify its thumbnail. Google requires `name`, `thumbnailUrl`, and `uploadDate` for video rich results; current video records have no upload date.
4. Add normal links to the new pages while keeping the existing lightbox, or progressively enhance those links to open it.
5. Prerender the published video pages and add only those canonical pages to the sitemap.

## 10. Performance

- All page routes are code-split. The Three.js book engine is a separate lazy chunk of 561.26 kB (142.75 kB gzip).
- The main JavaScript bundle is 617.20 kB (171.05 kB gzip). An earlier build inspected during this work had a main bundle of about 1.18 MB that included Three.js. The main bundle still contains React, the router, and the full article catalog, which the shared search and content selectors use. Separating article bodies would require a broader change to those selectors.
- The build still warns that two chunks exceed 500 kB. The warning threshold was not changed.
- Each prerendered page now preloads the JavaScript and styles for its own route. React mounts after that route is ready, keeping the initial HTML visible in the meantime.
- Local desktop and mobile measurements on four representative pages: LCP ranged from 144 ms to 688 ms, and CLS ranged from 0 to 0.031. Before the loading adjustment, CLS reached 0.392 on a mobile category page because the footer appeared during the loading state.
- Fonts are self-hosted and use `font-display: swap`.
- Some images remain large, notably `quran-naskh.webp` (about 1.43 MB) and `dar-al-kutub.webp` (about 794 KB).
- INP and field Core Web Vitals were not measured; these are local lab observations.

## 11. Google Search Console checklist

After deployment, first resolve or confirm the domain configuration described below.

1. Inspect `https://lesaneldad.com/` with URL Inspection.
2. Choose **Test live URL** and confirm the rendered page, canonical URL, and indexing permission.
3. Choose **Request indexing** for the homepage.
4. Inspect all seven category URLs listed in [seo-keyword-map.md](seo-keyword-map.md).
5. Request indexing for the most important categories.
6. Inspect selected important articles, such as `/article/imru-al-qais`, `/article/taa-marbuta-or-haa`, and `/article/arab-world-popular-proverbs`.
7. Submit or refresh `https://lesaneldad.com/sitemap.xml`, and confirm that `/robots.txt` is accessible.
8. In **Performance → Search results**, monitor queries for «لسان الضاد» and «موقع لسان الضاد», including impressions, clicks, and the pages shown.

Also test representative pages with the Rich Results Test and PageSpeed Insights after deployment. A successful test or indexing request does not mean the page has been indexed.

## 12. Remaining limitations and warnings

- **Domain conflict:** production currently redirects `https://lesaneldad.com/` with HTTP 308 to `https://www.lesaneldad.com/`. Canonical URLs, social images, and the sitemap use `https://lesaneldad.com`, as requested. The owner should choose one primary domain. Either make the apex domain primary in Vercel, or change `siteSettings.url` and regenerate the sitemap for `www`. No DNS or hosting settings were changed.
- The content validator still warns about 25 published videos without dedicated pages.
- The initial HTML is a simplified semantic version of each page, containing the same main article text and links. React replaces it with the interactive page. A brief visual change can occur, particularly on the homepage.
- 16 articles have no image of their own and use category sharing images.
- 18 page titles are longer than 70 characters because they preserve the original article headlines; search engines may shorten them in results.
- No article publication dates or verified social profiles are available.
- Build and lint warnings remain as listed below.
- Prerendering uses `sharp`, which is a development dependency. The deployment build must install development dependencies, as Vercel normally does.

## 13. Files changed for SEO

- `index.html`, `package.json`, `vercel.json`, `vite.config.ts`
- `scripts/prerender.ts`, `scripts/generate-sitemap.ts`
- `src/seo/seo.ts`, `src/seo/categorySeo.ts`, `src/seo/articleSeo.ts`, `src/seo/routeSeo.ts`
- `src/hooks/usePageMeta.ts`, `src/data/siteSettings.ts`
- `src/main.tsx`, `src/components/transition/PageTurnRouter.tsx`
- `src/components/layout/BrandHeader.tsx`, `src/components/content/ArticleBody.tsx`
- `src/pages/HomePage.tsx`, `src/pages/CategoryPage.tsx`, `src/pages/ArticlePage.tsx`, `src/pages/AboutPage.tsx`, `src/pages/ContactPage.tsx`, `src/pages/ContributePage.tsx`, `src/pages/VideosPage.tsx`, `src/pages/SearchPage.tsx`, `src/pages/NotFoundPage.tsx`
- `src/pages/home.css`, `src/styles/global.css`
- `public/images/og/home.jpg`
- `docs/seo-keyword-map.md`, `docs/seo-audit-report.md`

The working tree also contains changes from earlier work and untracked prototypes and review files. Those were preserved.

## 14. Test and build results

| Command | Result |
| --- | --- |
| `npm run test:content` | Passed: 38 tests, 0 failures |
| `npm run validate:content` | Passed: 0 errors, 1 warning about 25 videos |
| `npm run validate:sitemap` | Passed: 58 URLs, 0 errors, 0 warnings |
| `npm run lint` | Passed: 0 errors, 11 warnings |
| `npm run build` | Passed; generated 59 routes plus `404.html`; warning about two JavaScript chunks over 500 kB |

One lint warning is new: exporting the initial-page preload function from `PageTurnRouter.tsx` affects development-time fast refresh only.

## Final pre-release check — 26 December 2026

The approved primary domain is `https://lesaneldad.com`. All 58 generated pages and sitemap URLs use this domain. The production redirect still needs to be reversed in Vercel: open the project, go to **Settings → Domains**, remove the redirect from `lesaneldad.com` to `www.lesaneldad.com`, then set `www.lesaneldad.com` to redirect permanently (308) to `lesaneldad.com`.

The infographic in `/article/beauty-of-arabic-expression` was embedded in that article's original Word document. It remains unchanged pending editorial approval.

The eleventh lint warning is new from the SEO work: `src/components/transition/PageTurnRouter.tsx:54`, caused by exporting `preloadInitialPage`. The other ten warnings predate that change.
