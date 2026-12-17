import { MODES, MODE_IDS } from '../domain/modes'
import type { Route } from './useRoute'

/** India or World. Stays on the same kind of page where the other mode has one. */
export function ModeSwitch({ route }: { route: Route }) {
  const page = route.page === 'practice' || route.page === 'past' ? `/${route.page}` : ''
  return (
    <nav aria-label="Where to play" className="border-line bg-card flex flex-1 gap-1 rounded-lg border p-1 sm:max-w-xs">
      {MODE_IDS.map((id) => (
        <a
          key={id}
          href={`#/${id}${page}`}
          aria-current={id === route.mode ? 'true' : undefined}
          className="aria-[current=true]:bg-board aria-[current=true]:text-tar hover:text-rail flex min-h-11 flex-1 items-center justify-center rounded-md font-semibold"
        >
          {MODES[id].name}
        </a>
      ))}
    </nav>
  )
}
