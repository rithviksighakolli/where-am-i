import type { ReactNode } from 'react'
import { MAX_GUESSES, cluesFor } from '../../domain/game'
import type { Puzzle } from '../../domain/types'
import { GuessMap } from '../map/GuessMap'
import { ResultPanel } from '../results/ResultPanel'
import { CluePanel } from './CluePanel'
import { GuessInput } from './GuessInput'
import { GuessList } from './GuessList'
import { useGame } from './useGame'

interface Props {
  puzzle: Puzzle
  saveKey: string
  heading: string
  /** How this game is named in the shared result, such as "#12". */
  shareTitle: string
  shareUrl: string
  onFinish?: (guesses: number | null) => void
  /** Extra buttons shown once the game is over. */
  afterGame?: ReactNode
}

export function GameScreen({ puzzle, saveKey, heading, shareTitle, shareUrl, onFinish, afterGame }: Props) {
  const game = useGame(puzzle, saveKey, onFinish)
  const over = game.status !== 'playing'
  const used = game.results.map((r) => r.place.id)

  return (
    <main className="mx-auto grid max-w-5xl gap-5 px-4 py-5 lg:grid-cols-[minmax(0,26rem)_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-10">
      <div className="space-y-5">
        <h1 className="text-lg font-semibold">{heading}</h1>
        {over && (
          <ResultPanel game={game} title={shareTitle} url={shareUrl}>
            {afterGame}
          </ResultPanel>
        )}
        <CluePanel clues={cluesFor(puzzle)} unlocked={over ? MAX_GUESSES : used.length + 1} />
        {!over && <GuessInput kind={game.answer.kind} used={used} left={MAX_GUESSES - used.length} onGuess={game.guess} />}
      </div>
      <div className="lg:col-start-1 lg:row-start-2">
        <GuessList results={game.results} />
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <GuessMap results={game.results} answer={game.answer} over={over} />
      </div>
    </main>
  )
}
