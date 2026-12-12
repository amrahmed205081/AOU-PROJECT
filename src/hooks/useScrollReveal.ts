import { useEffect } from 'react'

/** One-time viewport reveals for [data-reveal]. Survives lazy route mounts. */
export function useScrollReveal(pathname: string) {
  useEffect(() => {
    const root = document.getElementById('content')
    if (!root) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tracked = new WeakSet<Element>()

    const reveal = (node: Element) => {
      node.classList.add('is-revealed')
    }

    const observer =
      !reduce && 'IntersectionObserver' in window
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (!entry.isIntersecting) continue
                reveal(entry.target)
                observer?.unobserve(entry.target)
              }
            },
            { threshold: 0.08, rootMargin: '0px 0px -4% 0px' },
          )
        : null

    const scan = () => {
      for (const node of root.querySelectorAll('[data-reveal]')) {
        if (tracked.has(node) || node.classList.contains('is-revealed')) continue
        tracked.add(node)
        if (!observer) {
          reveal(node)
          continue
        }
        observer.observe(node)
      }
    }

    scan()
    const mutations = new MutationObserver(scan)
    mutations.observe(root, { childList: true, subtree: true })

    return () => {
      mutations.disconnect()
      observer?.disconnect()
    }
  }, [pathname])
}
