import type { Outline } from '../../domain/types'
import { fit, toPath } from './projection'

export function OutlineShape({ outline }: { outline: Outline }) {
  const view = fit(outline.rings.flat(), 300, 8)
  return (
    <svg
      viewBox={`0 0 ${view.width} ${view.height}`}
      role="img"
      aria-label={`Outline of the mystery ${outline.kind}`}
      className="h-36 w-full"
    >
      <path d={toPath(outline.rings, view)} className="fill-rail" />
    </svg>
  )
}
