# اللغة هوية وانتماء

واجهة أمامية ثابتة لمشروع تخرج بكلية الإعلام. لا توجد قاعدة بيانات ولا لوحة إدارة.

## التشغيل

```bash
npm install
npm run dev
```

بناء الإنتاج:

```bash
npm run build
```

الموقع جاهز للنشر على Vercel. ملف `vercel.json` يوجّه المسارات إلى `index.html`.

## استبدال المحتوى

- المقالات: `src/data/articles.ts`
- الأقسام: `src/data/categories.ts`
- ترتيب الصفحة الرئيسية: `src/data/homepage.ts`
- الفيديوهات: `src/data/videos.ts` — ارفع الملف إلى حاوية Cloudflare R2 (`arabic-portal-videos`) ثم ضع المسار عبر `mediaUrl('اسم-الملف.mp4')` في حقل `source`. اتركه `null` إن لم يتوفر الملف بعد.
- نطاق الوسائط العام: `https://media.lesaneldad.com`
- لا ترفع ملفات الفيديو إلى المستودع أو إلى `public/` أو إلى Vercel.
- الصيغة الموصى بها للويب: MP4 (H.264 + AAC) مع `faststart`، لأن بعض ملفات MOV/HEVC لا تعمل في كل المتصفحات.
- الشعار الرسمي كما هو: `public/logo/logo.jpg` و`src/assets/logo/logo.jpg`
- الصور: `public/images/` والمسارات داخل ملفات البيانات.
- روابط التواصل والحسابات: `src/data/siteSettings.ts`

المحتوى الحالي مادة معاينة، وليس مادة تحريرية معتمدة.

## إضافة فيديو من Cloudflare R2

1. حوّل الملف إلى MP4 عند الحاجة:
   `ffmpeg -i input.mov -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart output.mp4`
2. ارفع `output.mp4` إلى الحاوية `arabic-portal-videos`.
3. في `src/data/videos.ts` أضف أو عدّل عنصراً:

```ts
{
  id: 'v-new',
  title: 'عنوان عربي',
  excerpt: 'وصف قصير',
  categoryId: 'dialects',
  poster: '/images/example.webp',
  posterAlt: 'وصف الصورة',
  duration: '05:20',
  source: mediaUrl('output.mp4'),
  featured: false,
}
```

4. تأكد أن CORS على R2 يسمح بـ `https://lesaneldad.com` و`https://www.lesaneldad.com`.
