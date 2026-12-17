import { useEffect, useSyncExternalStore } from 'react'
import { decodeChallenge } from '../domain/challenge'
import { isModeId } from '../domain/modes'
import { getPlace, modeOf } from '../domain/places'
import type { ModeId } from '../domain/types'
import { load, save } from '../services/storage'

export type Route = { mode: ModeId } & (
  | { page: 'daily' }
  | { page: 'practice' }
  | { page: 'challenge'; placeId: string }
  | { page: 'past'; number?: number }
  | { page: 'join'; code: string }
  | { page: 'badLink' }
)

/** The mode played last, for addresses that do not name one, such as the installed app's start page. */
function lastMode(): ModeId {
  const saved = load<unknown>('mode', 'india')
  return isModeId(saved) ? saved : 'india'
}

/** Addresses: #/india, #/world/practice, #/world/past/3, #/c/CODE, #/join/CODE */
function parse(hash: string): Route {
  const [first = '', second = '', third = ''] = hash.replace(/^#?\/?/, '').split('/')
  if (first === 'c') {
    const placeId = decodeChallenge(second)
    return placeId
      ? { page: 'challenge', mode: modeOf(getPlace(placeId)!).id, placeId }
      : { page: 'badLink', mode: lastMode() }
  }
  if (first === 'join' && /^\w{1,20}$/.test(second)) return { page: 'join', mode: lastMode(), code: second.toUpperCase() }
  const mode = isModeId(first) ? first : lastMode()
  if (second === 'practice') return { page: 'practice', mode }
  if (second === 'past') return { page: 'past', mode, number: /^\d+$/.test(third) ? Number(third) : undefined }
  return { page: 'daily', mode }
}

const subscribe = (callback: () => void) => {
  addEventListener('hashchange', callback)
  return () => removeEventListener('hashchange', callback)
}

export function useRoute(): Route {
  const route = parse(useSyncExternalStore(subscribe, () => location.hash))
  useEffect(() => save('mode', route.mode), [route.mode])
  return route
}
