import { useState } from 'react'
import { challengeUrl } from '../domain/challenge'
import { practicePool } from '../domain/daily'
import type { Mode } from '../domain/modes'
import { getPlace } from '../domain/places'
import type { Puzzle } from '../domain/types'
import { GameScreen } from '../features/game/GameScreen'
import { load, modeKey, remove, save } from '../services/storage'

/** Unlimited play, from puzzles that are not coming up soon as the daily one. */
export function Practice({ mode, today }: { mode: Mode; today: number }) {
  const pool = practicePool(mode, today)
  const puzzleKey = modeKey(mode.id, 'practiceCity')
  const guessKey = modeKey(mode.id, 'practice')
  const [round, setRound] = useState(() => {
    const saved = pool.find((p) => p.id === load(puzzleKey, ''))
    return { puzzle: saved ?? start(), number: 0 }
  })

  function start(previous?: Puzzle): Puzzle {
    const choices = pool.filter((p) => p !== previous)
    const puzzle = choices[Math.floor(Math.random() * choices.length)]!
    remove(guessKey)
    save(puzzleKey, puzzle.id)
    return puzzle
  }

  function next() {
    setRound({ puzzle: start(round.puzzle), number: round.number + 1 })
    scrollTo(0, 0)
  }

  return (
    <GameScreen
      key={round.number}
      puzzle={round.puzzle}
      saveKey={guessKey}
      heading={`Practice: which ${getPlace(round.puzzle.id)!.kind} am I?`}
      shareTitle={`${mode.name} practice`}
      shareUrl={challengeUrl(round.puzzle.id)}
      afterGame={
        <button className="btn-plain" onClick={next}>
          Next {mode.noun}
        </button>
      }
    />
  )
}
