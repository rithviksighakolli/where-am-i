import { useEffect } from 'react'
import type { DayResult } from '../../domain/stats'
import { getMembership, leaderboard } from '../../services/leaderboard'

/** Sends finished games to the friends' group, including one finished offline once the phone reconnects. */
export function useScoreSync(history: DayResult[], today: number): void {
  useEffect(() => {
    async function sync() {
      const member = getMembership()
      if (!member) return
      // The database accepts today and yesterday, and ignores repeats.
      for (const { puzzle, guesses } of history.filter((d) => d.puzzle >= today - 1)) {
        try {
          await leaderboard.submit(member, { puzzle, guesses })
        } catch {
          return // Tried again on reconnecting or on the next visit.
        }
      }
    }
    sync()
    addEventListener('online', sync)
    return () => removeEventListener('online', sync)
  }, [history, today])
}
