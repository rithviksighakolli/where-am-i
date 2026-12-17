import type { Place, Puzzle } from '../../domain/types'

/** The answer, styled as an Indian railway station nameboard. */
export function Nameboard({ place, puzzle }: { place: Place; puzzle: Puzzle }) {
  return (
    <div className="bg-board text-tar rounded-md border-4 border-tar px-3 py-4 text-center outline-4 outline-board">
      {puzzle.local && <p className="text-2xl leading-tight font-extrabold">{puzzle.local}</p>}
      {puzzle.hindi && <p className="text-2xl leading-tight font-extrabold">{puzzle.hindi}</p>}
      <p className="text-3xl leading-tight font-extrabold break-words uppercase">{place.name}</p>
      <p className="mt-1 font-semibold">{place.region}</p>
    </div>
  )
}
