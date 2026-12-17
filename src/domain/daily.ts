import { PUZZLES } from './cities'
import type { Puzzle } from './types'

/** Puzzle #1. Keep in step with `current_puzzle()` in supabase/migrations. */
const LAUNCH = Date.UTC(2026, 11, 17)
const DAY_MS = 86_400_000
const IST_OFFSET_MS = 5.5 * 3_600_000

/** Puzzle number for a moment in time. The day turns over at midnight in India. */
export function puzzleNumber(now = Date.now()): number {
  return Math.max(1, Math.floor((now + IST_OFFSET_MS - LAUNCH) / DAY_MS) + 1)
}

/** The schedule is the order of puzzles.json, repeating once it runs out. Append new puzzles at the end. */
export function dailyPuzzle(number: number): Puzzle {
  return PUZZLES[(number - 1) % PUZZLES.length]!
}

/** Calendar day of a puzzle, such as "17 December". */
export function puzzleDate(number: number): string {
  return new Date(LAUNCH + (number - 1) * DAY_MS).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
}

/** Cities for practice: anything not coming up as a daily city within the next month. */
export function practicePool(today: number): Puzzle[] {
  const soon = new Set(Array.from({ length: Math.min(30, PUZZLES.length / 2) }, (_, i) => dailyPuzzle(today + i)))
  return PUZZLES.filter((p) => !soon.has(p))
}

export function msUntilNextPuzzle(now = Date.now()): number {
  return DAY_MS - ((now + IST_OFFSET_MS) % DAY_MS)
}
