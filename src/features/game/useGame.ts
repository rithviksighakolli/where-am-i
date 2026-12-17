import { useState } from 'react'
import { cleanGuesses, evaluate, statusOf } from '../../domain/game'
import { getPlace } from '../../domain/places'
import type { GuessResult, Place, Puzzle, Status } from '../../domain/types'
import { load, save } from '../../services/storage'

export interface Game {
  puzzle: Puzzle
  answer: Place
  results: GuessResult[]
  status: Status
  guess: (place: Place) => void
}

/** One round. Progress is saved under `saveKey`, so closing the tab never loses a game. */
export function useGame(puzzle: Puzzle, saveKey: string, onFinish?: (guesses: number | null) => void): Game {
  const [ids, setIds] = useState(() => cleanGuesses(load(saveKey, []), puzzle.id))
  const answer = getPlace(puzzle.id)!
  const status = statusOf(ids, puzzle.id)

  function guess(place: Place) {
    if (status !== 'playing' || ids.includes(place.id)) return
    const next = [...ids, place.id]
    setIds(next)
    save(saveKey, next)
    const after = statusOf(next, puzzle.id)
    if (after !== 'playing') onFinish?.(after === 'won' ? next.length : null)
  }

  return { puzzle, answer, results: ids.map((id) => evaluate(getPlace(id)!, answer)), status, guess }
}
