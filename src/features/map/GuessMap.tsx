import indiaMap from '../../data/india/map.json'
import worldMap from '../../data/world/map.json'
import { modeOf } from '../../domain/places'
import type { GuessResult, Heat, ModeId, Place, Point } from '../../domain/types'
import { fit, mercator, miller, toPath, type Projection } from './projection'

interface Land {
  view: Projection
  /** Everything drawn as plain land. */
  land: string
  /** One shape per country, coloured in when guessed. */
  countries: Record<string, string>
  dot: number
}

function draw(shapes: Record<string, Point[][]>, stretch: typeof mercator, padding: number, dot: number): Land {
  const view = fit(Object.values(shapes).flat(2), 600, padding, stretch)
  const { other: land = '', ...countries } = Object.fromEntries(
    Object.entries(shapes).map(([id, rings]): [string, string] => [id, toPath(rings, view)]),
  )
  return { view, land, countries, dot }
}

const LANDS: Record<ModeId, Land> = {
  india: draw({ other: indiaMap as Point[][] }, mercator, 14, 10),
  world: draw(worldMap as unknown as Record<string, Point[][]>, miller, 4, 7),
}

const FILL: Record<Heat, string> = {
  correct: 'fill-correct',
  near: 'fill-near',
  warm: 'fill-warm',
  far: 'fill-far',
}

function Label({ x, y, width, children }: { x: number; y: number; width: number; children: string }) {
  const left = x > width * 0.6
  return (
    <text
      x={x + (left ? -16 : 16)}
      y={y + 8}
      textAnchor={left ? 'end' : 'start'}
      className="fill-ink stroke-card text-[24px] font-semibold [paint-order:stroke] [stroke-width:6px]"
    >
      {children}
    </text>
  )
}

/** Guesses on the map of India or the world. The answer is only marked once the game is over. */
export function GuessMap({ results, answer, over }: { results: GuessResult[]; answer: Place; over: boolean }) {
  const mode = modeOf(answer)
  const { view, land, countries, dot } = LANDS[mode.id]
  const at = (p: Place) => view.project([p.lon, p.lat])
  const latest = results.at(-1)
  const target = at(answer)
  const mapName = mode.id === 'india' ? 'Map of India' : 'World map'
  const fills = new Map(results.filter((r) => r.place.kind === 'country').map((r) => [r.place.id, FILL[r.heat]]))
  if (over && answer.kind === 'country') fills.set(answer.id, FILL.correct)

  return (
    <svg
      viewBox={`0 0 ${view.width} ${view.height}`}
      role="img"
      aria-label={results.length ? `${mapName} with ${results.length} guesses marked` : `${mapName}, no guesses yet`}
      className="mx-auto max-h-[58dvh] w-full lg:max-h-[74dvh]"
    >
      <g className="stroke-soft" strokeWidth={mode.id === 'india' ? 1 : 0.4} strokeLinejoin="round">
        <path d={land} className="fill-land" />
        {Object.entries(countries).map(([id, path]) => (
          <path key={id} d={path} className={fills.get(id) ?? 'fill-land'} />
        ))}
      </g>
      {over &&
        results
          .filter((r) => r.heat !== 'correct')
          .map((r) => {
            const [x, y] = at(r.place)
            return (
              <line key={r.place.id} x1={x} y1={y} x2={target[0]} y2={target[1]} className="stroke-soft" strokeDasharray="3 7" strokeWidth={2} />
            )
          })}
      {results.map((r) => {
        const [x, y] = at(r.place)
        return <circle key={r.place.id} cx={x} cy={y} r={dot} strokeWidth={dot * 0.3} className={`pop stroke-card ${FILL[r.heat]}`} />
      })}
      {!over && latest && (
        <Label x={at(latest.place)[0]} y={at(latest.place)[1]} width={view.width}>
          {latest.place.name}
        </Label>
      )}
      {over && (
        <>
          <circle cx={target[0]} cy={target[1]} r={dot * 1.3} strokeWidth={dot * 0.4} className="pop fill-correct stroke-card" />
          <Label x={target[0]} y={target[1]} width={view.width}>
            {answer.name}
          </Label>
        </>
      )}
    </svg>
  )
}
