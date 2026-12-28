import { useEffect } from 'react'
import { isSolidAt } from './solid'

/**
 * Tells the main process when the pointer is over something solid. Everywhere
 * else, clicks go to the app behind the window.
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
      report(isSolidAt(event))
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
