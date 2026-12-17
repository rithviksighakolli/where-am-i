import { getPuzzle } from './places'
import type { ModeId } from './types'

/** Lightly scrambles the place so the link does not give it away at a glance. It is not secret. */
export function encodeChallenge(placeId: string): string {
  return btoa([...placeId].reverse().join('') + '~mgi').replaceAll('=', '').replaceAll('+', '-').replaceAll('/', '_')
}

/** Place id inside a challenge code, or null if the code is not valid. */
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

export function challengeUrl(placeId: string, base = appUrl()): string {
  return `${base}#/c/${encodeChallenge(placeId)}`
}

export const inviteUrl = (groupCode: string) => `${appUrl()}#/join/${groupCode}`

export const appUrl = () => location.origin + location.pathname

export const modeUrl = (mode: ModeId) => `${appUrl()}#/${mode}`
