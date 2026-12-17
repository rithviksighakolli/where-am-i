import type { ModeId } from '../domain/types'

/** localStorage that never throws: private tabs and full storage simply mean nothing is saved. */
// From the game's first name, Map Guess India. Changing it would lose everyone's progress.
const PREFIX = 'mgi:'

/** India came first, so its keys have no mode in them. */
export const modeKey = (mode: ModeId, key: string) => (mode === 'india' ? key : `${mode}:${key}`)

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Nothing useful to do: the game still works for this visit.
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    // As above.
  }
}
