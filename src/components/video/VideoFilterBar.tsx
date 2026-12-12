import { getCategoryItems, getVisibleCategories } from '../../content/selectors.ts'

interface VideoFilterBarProps {
  value: string
  onChange: (categoryId: string) => void
}

const filters = [
  { id: 'all', label: 'الكل' },
  ...getVisibleCategories()
    .filter((category) => getCategoryItems(category.id, 'video').length > 0)
    .map((category) => ({ id: category.id, label: category.name })),
]

export function VideoFilterBar({ value, onChange }: VideoFilterBarProps) {
  return (
    <div className="video-filters" role="toolbar" aria-label="تصفية الفيديوهات حسب القسم">
      {filters.map((filter) => {
        const active = value === filter.id
        return (
          <button
            key={filter.id}
            className={active ? 'video-filters__chip is-active' : 'video-filters__chip'}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(filter.id)}
          >
            {filter.label}
          </button>
        )
      })}
    </div>
  )
}
