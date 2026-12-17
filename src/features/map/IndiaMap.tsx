import india from '../../data/india.json'
import type { City, GuessResult, Heat, Point } from '../../domain/types'
import { fit, toPath } from './projection'

const RINGS = india as Point[][]
const VIEW = fit(RINGS.flat(), 600, 14)
const LAND = toPath(RINGS, VIEW)

const FILL: Record<Heat, string> = {
  correct: 'fill-correct',
  near: 'fill-near',
  warm: 'fill-warm',
  far: 'fill-far',
}

function Label({ x, y, children }: { x: number; y: number; children: string }) {
  const left = x > VIEW.width * 0.6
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

/** Guesses on the map of India. `answer` is only passed once the game is over. */
export function IndiaMap({ results, answer }: { results: GuessResult[]; answer?: City }) {
  const at = (c: City) => VIEW.project([c.lon, c.lat])
  const latest = results.at(-1)
  const target = answer && at(answer)

  return (
    <svg
      viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
      role="img"
      aria-label={results.length ? `Map of India with ${results.length} guesses marked` : 'Map of India, no guesses yet'}
      className="mx-auto max-h-[58dvh] w-full lg:max-h-[74dvh]"
    >
      <path d={LAND} className="fill-land stroke-soft" strokeWidth={1} strokeLinejoin="round" />
      {target &&
        results
          .filter((r) => r.heat !== 'correct')
          .map((r) => {
            const [x, y] = at(r.city)
            return (
              <line key={r.city.id} x1={x} y1={y} x2={target[0]} y2={target[1]} className="stroke-soft" strokeDasharray="3 7" strokeWidth={2} />
            )
          })}
      {results.map((r) => {
        const [x, y] = at(r.city)
        return <circle key={r.city.id} cx={x} cy={y} r={10} strokeWidth={3} className={`pop stroke-card ${FILL[r.heat]}`} />
      })}
      {!answer && latest && <Label x={at(latest.city)[0]} y={at(latest.city)[1]}>{latest.city.name}</Label>}
      {answer && target && (
        <>
          <circle cx={target[0]} cy={target[1]} r={13} strokeWidth={4} className="pop fill-correct stroke-card" />
          <Label x={target[0]} y={target[1]}>{answer.name}</Label>
        </>
      )}
    </svg>
  )
}
