import { useEffect, useState } from 'react'
import { puzzleNumber } from '../domain/daily'

/** Today's puzzle number. Moves on by itself at midnight, or when a sleeping phone wakes up. */
export function useToday(): number {
  const [today, setToday] = useState(() => puzzleNumber())
  useEffect(() => {
    const check = () => setToday(puzzleNumber())
    const timer = setInterval(check, 15_000)
    document.addEventListener('visibilitychange', check)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])
  return today
}
