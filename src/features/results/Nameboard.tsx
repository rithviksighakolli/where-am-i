import type { City, Puzzle } from '../../domain/types'

/** The answer, styled as an Indian railway station nameboard. */
export function Nameboard({ city, puzzle }: { city: City; puzzle: Puzzle }) {
  return (
    <div className="bg-board text-tar rounded-md border-4 border-tar px-3 py-4 text-center outline-4 outline-board">
      {puzzle.local && <p className="text-2xl leading-tight font-extrabold">{puzzle.local}</p>}
      <p className="text-2xl leading-tight font-extrabold">{puzzle.hindi}</p>
      <p className="text-3xl leading-tight font-extrabold break-words uppercase">{city.name}</p>
      <p className="mt-1 font-semibold">{city.state}</p>
    </div>
  )
}
