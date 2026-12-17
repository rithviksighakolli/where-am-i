import { MAX_GUESSES } from './game'
import type { GuessResult, Heat } from './types'

const SQUARE: Record<Heat, string> = { correct: '🟩', near: '🟨', warm: '🟧', far: '🟥' }

/** Spoiler-free result text: distances and directions, never city names. */
export function shareText(title: string, results: GuessResult[], url: string): string {
  const won = results.at(-1)?.heat === 'correct'
  const lines = results.map((r) =>
    r.heat === 'correct' ? '🟩 Got it!' : `${SQUARE[r.heat]} ${r.km.toLocaleString('en-IN')} km ${r.arrow}`,
  )
  return [`Map Guess India ${title}  ${won ? results.length : 'X'}/${MAX_GUESSES}`, ...lines, url].join('\n')
}
