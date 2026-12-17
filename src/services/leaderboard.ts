/**
 * Friends' leaderboard, with two interchangeable backends:
 *  - Supabase, when VITE_SUPABASE_URL and VITE_SUPABASE_KEY are set
 *  - this browser only, so the feature can be tried without an account
 */
import { puzzleNumber } from '../domain/daily'
import type { ModeId } from '../domain/types'
import { load, save } from './storage'

export interface Membership {
  code: string
  nickname: string
  playerId: string
  secret: string
}

export interface Row {
  nickname: string
  /** Today: guesses used; null when not found; undefined when not played yet. */
  today?: number | null
  /** Points over the last 7 puzzles: 6 for a first-guess win down to 1, 0 for a miss. */
  week: number
  isMe: boolean
}

export interface Score {
  mode: ModeId
  puzzle: number
  guesses: number | null
}

interface Backend {
  createGroup(nickname: string): Promise<Membership>
  joinGroup(code: string, nickname: string): Promise<Membership>
  submit(member: Membership, score: Score): Promise<void>
  rows(member: Membership, mode: ModeId): Promise<Row[]>
}

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined
export const isOnline = Boolean(URL_ && KEY)

const MESSAGES: Record<string, string> = {
  group_not_found: 'No group has that code. Check it and try again.',
  nickname_taken: 'Someone in this group already uses that name.',
  invalid_nickname: 'Use a name of 2 to 16 characters.',
  group_full: 'This group is full.',
}

async function rpc<T>(name: string, args: object): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10_000),
    })
  } catch {
    throw new Error("Can't reach the leaderboard. Check your connection and try again.")
  }
  const text = await response.text()
  if (!response.ok) {
    let code = ''
    try {
      code = JSON.parse(text).message
    } catch {
      // Not JSON: fall through to the general message.
    }
    throw new Error(MESSAGES[code] ?? 'The leaderboard had a problem. Try again in a minute.')
  }
  return (text ? JSON.parse(text) : null) as T
}

const supabase: Backend = {
  createGroup: (nickname) => rpc('create_group', { p_nickname: nickname }),
  joinGroup: (code, nickname) => rpc('join_group', { p_code: code, p_nickname: nickname }),
  submit: (m, s) =>
    rpc('submit_score', { p_player: m.playerId, p_secret: m.secret, p_mode: s.mode, p_puzzle: s.puzzle, p_guesses: s.guesses }),
  rows: (m, mode) => rpc('get_leaderboard', { p_player: m.playerId, p_secret: m.secret, p_mode: mode }),
}

const PREVIEW_ID = 'local'
/** Scores saved before World mode existed have no mode. */
const localScores = (mode: ModeId) => load<Score[]>('localScores', []).filter((s) => (s.mode ?? 'india') === mode)

const thisDevice: Backend = {
  async createGroup(nickname) {
    save('localScores', [])
    return { code: 'DEMO', nickname, playerId: PREVIEW_ID, secret: '' }
  },
  async joinGroup() {
    throw new Error('Joining needs the online leaderboard, which is not connected yet.')
  },
  async submit(_member, score) {
    if (localScores(score.mode).some((s) => s.puzzle === score.puzzle)) return
    save('localScores', [...load<Score[]>('localScores', []), score])
  },
  async rows(member, mode) {
    const today = puzzleNumber()
    const scores = localScores(mode)
    const week = scores
      .filter((s) => s.puzzle > today - 7 && s.guesses !== null)
      .reduce((sum, s) => sum + 7 - s.guesses!, 0)
    return [{ nickname: member.nickname, today: scores.find((s) => s.puzzle === today)?.guesses, week, isMe: true }]
  },
}

/** The group joined on this device. A preview group is dropped once the online leaderboard is on. */
export function getMembership(): Membership | null {
  const member = load<Membership | null>('group', null)
  return member && isOnline === (member.playerId !== PREVIEW_ID) ? member : null
}

export const leaderboard: Backend = isOnline ? supabase : thisDevice
