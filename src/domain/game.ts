import { directionTo, distanceKm } from './geo'
import type { Mode } from './modes'
import { getPlace, modeOf } from './places'
import type { Clue, GuessResult, Heat, Place, Puzzle, Status } from './types'

export const MAX_GUESSES = 6
const OUTLINE_POSITION = 2

export function cluesFor(puzzle: Puzzle): Clue[] {
  const clues: Clue[] = puzzle.clues.map((text) => ({ type: 'text', text }))
  const outline = modeOf(getPlace(puzzle.id)!).outlines[puzzle.id]
  if (outline) clues.splice(OUTLINE_POSITION, 0, { type: 'outline', outline })
  return clues
}

export function statusOf(guessIds: string[], answerId: string): Status {
  if (guessIds.includes(answerId)) return 'won'
  return guessIds.length >= MAX_GUESSES ? 'lost' : 'playing'
}

function heatOf(km: number, { near, warm }: Mode): Heat {
  if (km <= near) return 'near'
  return km <= warm ? 'warm' : 'far'
}

export function evaluate(guess: Place, answer: Place): GuessResult {
  if (guess.id === answer.id) return { place: guess, km: 0, arrow: '', direction: '', heat: 'correct' }
  const km = Math.max(1, distanceKm(guess, answer))
  return { place: guess, km, ...directionTo(guess, answer), heat: heatOf(km, modeOf(answer)) }
}

/** Drops anything invalid, so damaged saved data can never break a game. */
export function cleanGuesses(value: unknown, answerId: string): string[] {
  if (!Array.isArray(value)) return []
  const kind = getPlace(answerId)?.kind
  const ids = [...new Set(value.filter((v): v is string => typeof v === 'string' && getPlace(v)?.kind === kind))]
  const won = ids.indexOf(answerId)
  return (won >= 0 ? ids.slice(0, won + 1) : ids).slice(0, MAX_GUESSES)
}
