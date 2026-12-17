import { dailyPuzzle, puzzleDate } from '../../domain/daily'
import { MAX_GUESSES, cleanGuesses, statusOf } from '../../domain/game'
import type { Mode } from '../../domain/modes'
import { load, modeKey } from '../../services/storage'

function progress(mode: Mode, number: number): string {
  const answer = dailyPuzzle(mode, number).id
  const guesses = cleanGuesses(load(modeKey(mode.id, `daily:${number}`), []), answer)
  if (!guesses.length) return 'Play'
  const status = statusOf(guesses, answer)
  if (status === 'playing') return 'Continue'
  return `${status === 'won' ? guesses.length : 'X'}/${MAX_GUESSES}`
}

export function PastPage({ mode, today }: { mode: Mode; today: number }) {
  // Older days would only repeat these puzzles.
  const count = Math.min(today - 1, mode.puzzles.length - 1)
  const numbers = Array.from({ length: count }, (_, i) => today - 1 - i)

  return (
    <main className="mx-auto max-w-xl px-4 py-5">
      <h1 className="text-2xl font-extrabold">Past {mode.nouns}</h1>
      <p className="text-soft mb-4 text-lg">
        {count ? "Catch up on days you missed. These don't change your streak." : `The first ${mode.noun} is today. Come back tomorrow to find it here.`}
      </p>
      <ul className="divide-line divide-y">
        {numbers.map((n) => (
          <li key={n}>
            <a href={`#/${mode.id}/past/${n}`} className="hover:bg-card flex min-h-12 items-center gap-3 px-2 text-lg">
              <span className="w-12 font-extrabold">#{n}</span>
              <span className="flex-1">{puzzleDate(n)}</span>
              <span className="text-rail font-semibold">{progress(mode, n)}</span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  )
}
