import { getPuzzle } from './cities'

/** Lightly scrambles the city so the link does not give it away at a glance. It is not secret. */
export function encodeChallenge(cityId: string): string {
  return btoa([...cityId].reverse().join('') + '~mgi').replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_')
}

/** City id inside a challenge code, or null if the code is not valid. */
export function decodeChallenge(code: string): string | null {
  try {
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    if (!raw.endsWith('~mgi')) return null
    const id = [...raw.slice(0, -4)].reverse().join('')
    return getPuzzle(id) ? id : null
  } catch {
    return null
  }
}

export function challengeUrl(cityId: string, base = appUrl()): string {
  return `${base}#/c/${encodeChallenge(cityId)}`
}

export const inviteUrl = (groupCode: string) => `${appUrl()}#/join/${groupCode}`

export const appUrl = () => location.origin + location.pathname
