import { useEffect, useRef, useState, type ReactNode } from 'react'

export function DeferredContent({
  children,
  fallback,
  className,
}: {
  children: ReactNode
  fallback: ReactNode
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [nearViewport, setNearViewport] = useState(false)

  useEffect(() => {
    const element = containerRef.current
    if (!element || nearViewport) return
    if (!('IntersectionObserver' in window)) {
      setNearViewport(true)
      return
    }

    const loadIfReached = () => {
      if (element.getBoundingClientRect().top <= window.innerHeight + 240) {
        setNearViewport(true)
      }
    }
    window.addEventListener('scroll', loadIfReached, { passive: true })
    window.addEventListener('resize', loadIfReached)

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true)
          observer.disconnect()
        }
      },
      { rootMargin: '240px' },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', loadIfReached)
      window.removeEventListener('resize', loadIfReached)
    }
  }, [nearViewport])

  return (
    <div ref={containerRef} className={className} aria-busy={!nearViewport}>
      {nearViewport ? children : fallback}
    </div>
  )
}
