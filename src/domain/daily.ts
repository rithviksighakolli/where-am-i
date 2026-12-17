import type { Mode } from './modes'
import type { Puzzle } from './types'

/** Puzzle #1, in both modes. Keep in step with `current_puzzle()` in supabase/migrations. */
const LAUNCH = Date.UTC(2026, 11, 17)
const DAY_MS = 86_400_000
const IST_OFFSET_MS = 5.5 * 3_600_000

/** Puzzle number for a moment in time. The day turns over at midnight in India. */
export function puzzleNumber(now = Date.now()): number {
  return Math.max(1, Math.floor((now + IST_OFFSET_MS - LAUNCH) / DAY_MS) + 1)
}

/** The schedule repeats once it runs out. */
export function dailyPuzzle(mode: Mode, number: number): Puzzle {
  return mode.puzzles[(number - 1) % mode.puzzles.length]!
}

/** Calendar day of a puzzle, such as "17 December". */
export function puzzleDate(number: number): string {
  return new Date(LAUNCH + (number - 1) * DAY_MS).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}

/** Puzzles for practice: anything not coming up as a daily one within the next month. */
export function practicePool(mode: Mode, today: number): Puzzle[] {
  const soon = new Set(Array.from({ length: Math.min(30, mode.puzzles.length / 2) }, (_, i) => dailyPuzzle(mode, today + i)))
  return mode.puzzles.filter((p) => !soon.has(p))
}

export function msUntilNextPuzzle(now = Date.now()): number {
  return DAY_MS - ((now + IST_OFFSET_MS) % DAY_MS)
}
