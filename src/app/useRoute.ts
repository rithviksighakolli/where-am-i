import { useSyncExternalStore } from 'react'
import { decodeChallenge } from '../domain/challenge'

export type Route =
  | { page: 'daily' }
  | { page: 'practice' }
  | { page: 'challenge'; cityId: string }
  | { page: 'past'; number?: number }
  | { page: 'join'; code: string }
  | { page: 'badLink' }

function parse(hash: string): Route {
  if (hash === '#/practice') return { page: 'practice' }
  if (hash.startsWith('#/c/')) {
    const cityId = decodeChallenge(hash.slice(4))
    return cityId ? { page: 'challenge', cityId } : { page: 'badLink' }
  }
  const past = /^#\/past(?:\/(\d+))?$/.exec(hash)
  if (past) return { page: 'past', number: past[1] ? Number(past[1]) : undefined }
  const join = /^#\/join\/(\w{1,20})$/.exec(hash)
  if (join) return { page: 'join', code: join[1]!.toUpperCase() }
  return { page: 'daily' }
}

const subscribe = (callback: () => void) => {
  addEventListener('hashchange', callback)
  return () => removeEventListener('hashchange', callback)
}

export function useRoute(): Route {
  return parse(useSyncExternalStore(subscribe, () => location.hash))
}
