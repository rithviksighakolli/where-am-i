import type { GuessResult, Heat } from '../../domain/types'

const SWATCH: Record<Heat, string> = {
  correct: 'bg-correct',
  near: 'bg-near',
  warm: 'bg-warm',
  far: 'bg-far',
}

export function GuessList({ results }: { results: GuessResult[] }) {
  if (!results.length) return null
  return (
    <ol aria-label="Your guesses" aria-live="polite" className="divide-line divide-y">
      {results.map((r) => (
        <li key={r.place.id} className="flex items-center gap-3 py-2">
          <span className={`size-4 shrink-0 rounded-sm ${SWATCH[r.heat]}`} />
          <span className="min-w-0 flex-1 truncate text-lg font-semibold">{r.place.name}</span>
          {r.heat === 'correct' ? (
            <span className="font-semibold">Correct</span>
          ) : (
            <span className="tabular-nums">
              {r.km.toLocaleString('en-IN')} km
              <span aria-hidden className="ml-2 inline-block w-6 text-center text-xl font-extrabold">
                {r.arrow}
              </span>
              <span className="sr-only">, go {r.direction}</span>
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}
