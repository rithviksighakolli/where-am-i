import { useState } from 'react'
import { getCity } from '../../domain/cities'
import { cleanGuesses, evaluate, statusOf } from '../../domain/game'
import type { City, GuessResult, Puzzle, Status } from '../../domain/types'
import { load, save } from '../../services/storage'

export interface Game {
  puzzle: Puzzle
  answer: City
  results: GuessResult[]
  status: Status
  guess: (city: City) => void
}

/** One round. Progress is saved under `saveKey`, so closing the tab never loses a game. */
export function useGame(puzzle: Puzzle, saveKey: string, onFinish?: (guesses: number | null) => void): Game {
  const [ids, setIds] = useState(() => cleanGuesses(load(saveKey, []), puzzle.id))
  const answer = getCity(puzzle.id)!
  const status = statusOf(ids, puzzle.id)

  function guess(city: City) {
    if (status !== 'playing' || ids.includes(city.id)) return
    const next = [...ids, city.id]
    setIds(next)
    save(saveKey, next)
    const after = statusOf(next, puzzle.id)
    if (after !== 'playing') onFinish?.(after === 'won' ? next.length : null)
  }

  return { puzzle, answer, results: ids.map((id) => evaluate(getCity(id)!, answer)), status, guess }
}
