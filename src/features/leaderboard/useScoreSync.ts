import { useEffect } from 'react'
import { MODE_IDS } from '../../domain/modes'
import type { DayResult } from '../../domain/stats'
import type { ModeId } from '../../domain/types'
import { getMembership, leaderboard } from '../../services/leaderboard'

/** Sends finished games to the friends' group, including one finished offline once the phone reconnects. */
export function useScoreSync(histories: Record<ModeId, DayResult[]>, today: number): void {
  useEffect(() => {
    async function sync() {
      const member = getMembership()
      if (!member) return
      // The database accepts today and yesterday, and ignores repeats.
      const recent = MODE_IDS.flatMap((mode) =>
        histories[mode].filter((d) => d.puzzle >= today - 1).map((d) => ({ mode, puzzle: d.puzzle, guesses: d.guesses })),
      )
      for (const score of recent) {
        try {
          await leaderboard.submit(member, score)
        } catch {
          return // Tried again on reconnecting or on the next visit.
        }
      }
    }
    sync()
    addEventListener('online', sync)
    return () => removeEventListener('online', sync)
  }, [histories, today])
}
