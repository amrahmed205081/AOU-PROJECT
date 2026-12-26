import type { Category } from '../types/content.ts'

export const categories: Category[] = [
  {
    id: 'lisan',
    slug: 'لسان-الضاد',
    name: 'لسان الضاد',
    description:
      'مقالات عن العربية: تاريخها، وهويتها، ونحوها، ومكانتها الثقافية، وما الذي يجعلها لغة حضارة لا مجرد أداة تخاطب.',
    image: '/images/kufic.webp',
    background: '/images/categories/lisan.webp',
  },
  {
    id: 'qul',
    slug: 'قل-ولا-تقل',
    name: 'قل ولا تقل',
    description:
      'تصويب الأخطاء الشائعة في الكتابة والحديث، مع شرح مبسّط للوجه الصحيح حتى يستقيم اللسان من غير تكلّف.',
    image: '/images/reed-pens.webp',
    background: '/images/categories/qul.webp',
  },
  {
    id: 'dialects',
    slug: 'اللهجات',
    name: 'اللهجات',
    description:
      'رحلة في اللهجات المصرية والعربية: أصول الألفاظ، واختلاف المعاني، وما تحمله العامية من ذاكرة مكان.',
    image: '/images/bedouin.webp',
    background: '/images/categories/dialects.webp',
  },
  {
    id: 'figures',
    slug: 'شخصيات',
    name: 'شخصيات',
    description:
      'أعلام اللغة والأدب: نحويون وشعراء ومعجميون تركوا أثراً ما زال يُدرّس ويُقرأ حتى اليوم.',
    image: '/images/maqamat-figures.webp',
    background: '/images/categories/figures.webp',
    visibleWhenEmpty: true,
    emptyMessage: 'قريبًا… نلتقي مع شخصيات صنعت أثرًا في اللغة والثقافة العربية.',
  },
  {
    id: 'phenomena',
    slug: 'ظواهر-غريبة',
    name: 'ظواهر غريبة',
    description:
      'ظواهر لغوية وثقافية غير مألوفة: كلمات نادرة، ومعانٍ متقابلة، وحقائق طريفة عن طريقة عمل العربية.',
    image: '/images/arabic-keyboard.webp',
    background: '/images/categories/phenomena.webp',
  },
  {
    id: 'proverbs',
    slug: 'حكم-وأمثال',
    name: 'حكم وأمثال',
    description:
      'أمثال وتعبيرات وأقوال مأثورة: معانيها، ومواضع استخدامها، والحكايات التي خرجت منها.',
    image: '/images/hakawati.webp',
    background: '/images/categories/proverbs.webp',
  },
  {
    id: 'misc',
    slug: 'منوعات',
    name: 'منوعات',
    description:
      'مواد ثقافية وأدبية وتعليمية تتصل بالعربية والإعلام والخط والمخطوطات، خارج الأبواب الستة الأخرى.',
    image: '/images/dar-al-kutub.webp',
    background: '/images/categories/misc.webp',
  },
]

export function getCategoryById(id: string) {
  return categories.find((category) => category.id === id)
}

export function getCategoryBySlug(slug: string) {
  return categories.find((category) => category.slug === slug)
}
