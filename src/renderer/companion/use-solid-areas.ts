import { useEffect } from 'react'

/**
 * Tells the main process when the pointer is over an element marked
 * `data-solid`. Everywhere else, clicks go to the app behind the window.
 */
export function useSolidAreas(): void {
  useEffect(() => {
    let overSolid = false
    const report = (next: boolean) => {
      if (next === overSolid) return
      overSolid = next
      window.companion.send({ type: 'pointer', overSolid })
    }
    const onMove = (event: MouseEvent) => {
      report(event.target instanceof Element && event.target.closest('[data-solid]') !== null)
    }
    const onLeave = () => {
      report(false)
    }
    window.addEventListener('mousemove', onMove)
    document.documentElement.addEventListener('mouseleave', onLeave)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.documentElement.removeEventListener('mouseleave', onLeave)
    }
  }, [])
}
