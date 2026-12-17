import { OUTLINES, getCity } from './cities'
import { directionTo, distanceKm } from './geo'
import type { City, Clue, GuessResult, Heat, Puzzle, Status } from './types'

export const MAX_GUESSES = 6
const OUTLINE_POSITION = 2

export function cluesFor(puzzle: Puzzle): Clue[] {
  const clues: Clue[] = puzzle.clues.map((text) => ({ type: 'text', text }))
  const outline = OUTLINES[puzzle.id]
  if (outline) clues.splice(OUTLINE_POSITION, 0, { type: 'outline', outline })
  return clues
}

export function statusOf(guessIds: string[], answerId: string): Status {
  if (guessIds.includes(answerId)) return 'won'
  return guessIds.length >= MAX_GUESSES ? 'lost' : 'playing'
}

function heatOf(km: number): Heat {
  if (km <= 250) return 'near'
  return km <= 750 ? 'warm' : 'far'
}

export function evaluate(guess: City, answer: City): GuessResult {
  if (guess.id === answer.id) return { city: guess, km: 0, arrow: '', direction: '', heat: 'correct' }
  const km = distanceKm(guess, answer)
  return { city: guess, km, ...directionTo(guess, answer), heat: heatOf(km) }
}

/** Drops anything invalid, so damaged saved data can never break a game. */
export function cleanGuesses(value: unknown, answerId: string): string[] {
  if (!Array.isArray(value)) return []
  const ids = [...new Set(value.filter((v): v is string => typeof v === 'string' && !!getCity(v)))]
  const won = ids.indexOf(answerId)
  return (won >= 0 ? ids.slice(0, won + 1) : ids).slice(0, MAX_GUESSES)
}
