import { useSyncExternalStore } from 'react'
import { load, remove, save } from '../services/storage'

type Theme = 'light' | 'dark'

const system = matchMedia('(prefers-color-scheme: dark)')
const systemTheme = (): Theme => (system.matches ? 'dark' : 'light')
const listeners = new Set<() => void>()

/** The script in index.html does the same before the first paint, so the page never flashes. */
function apply() {
  const chosen = load<unknown>('theme', null)
  if (chosen === 'light' || chosen === 'dark') document.documentElement.dataset.theme = chosen
  else delete document.documentElement.dataset.theme
  listeners.forEach((l) => l())
}

const current = (): Theme => (document.documentElement.dataset.theme as Theme | undefined) ?? systemTheme()

function subscribe(listener: () => void) {
  listeners.add(listener)
  system.addEventListener('change', listener)
  return () => {
    listeners.delete(listener)
    system.removeEventListener('change', listener)
  }
}

/** Follows the device until pressed. Switching back to the device's own theme makes it follow again. */
export function ThemeButton() {
  const next: Theme = useSyncExternalStore(subscribe, current) === 'dark' ? 'light' : 'dark'

  function toggle() {
    if (next === systemTheme()) remove('theme')
    else save('theme', next)
    apply()
  }

  return (
    <button className="btn-plain min-h-13 min-w-13 px-0" onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`}>
      <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {next === 'dark' ? (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
    </button>
  )
}
