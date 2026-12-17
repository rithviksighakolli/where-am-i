import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { puzzleNumber } from '../src/domain/daily'

interface Member {
  code: string
  nickname: string
  playerId: string
  secret: string
}

const db = new PGlite()
const call = async <T>(fn: string, ...args: unknown[]): Promise<T> => {
  const marks = args.map((_, i) => `$${i + 1}`).join(', ')
  const { rows } = await db.query<{ r: T }>(`select public.${fn}(${marks}) as r`, args)
  return rows[0]!.r
}
const submit = (m: Member, puzzle: number, guesses: number | null, mode = 'india') =>
  call('submit_score', m.playerId, m.secret, mode, puzzle, guesses)

beforeAll(async () => {
  await db.exec('create role anon; create role authenticated;')
  await db.exec(readFileSync('supabase/migrations/0001_leaderboard.sql', 'utf8'))
  // From here on, act exactly as the browser does.
  await db.exec('set role anon')
}, 30_000)

describe('leaderboard database', () => {
  it('runs a full group: create, join, score, rank', async () => {
    const asha = await call<Member>('create_group', 'Asha')
    const ravi = await call<Member>('join_group', asha.code.toLowerCase(), ' Ravi ')
    await call('join_group', asha.code, 'Meera')
    const today = puzzleNumber()

    await submit(asha, today, 4)
    await submit(asha, today, 1) // ignored: the first result counts
    await submit(ravi, today, null)

    const rows = await call<object[]>('get_leaderboard', ravi.playerId, ravi.secret, 'india')
    expect(rows).toEqual([
      { nickname: 'Asha', week: 3, isMe: false, today: 4 },
      { nickname: 'Meera', week: 0, isMe: false },
      { nickname: 'Ravi', week: 0, isMe: true, today: null },
    ])
  })

  it('keeps India and World scores apart', async () => {
    const m = await call<Member>('create_group', 'Asha')
    await submit(m, puzzleNumber(), 2)
    await submit(m, puzzleNumber(), 6, 'world')
    const board = (mode: string) => call('get_leaderboard', m.playerId, m.secret, mode)
    expect(await board('india')).toEqual([{ nickname: 'Asha', week: 5, isMe: true, today: 2 }])
    expect(await board('world')).toEqual([{ nickname: 'Asha', week: 1, isMe: true, today: 6 }])
    await expect(submit(m, puzzleNumber(), 1, 'mars')).rejects.toThrow()
  })

  it('rejects bad input', async () => {
    const m = await call<Member>('create_group', 'Asha')
    await expect(call('join_group', m.code, 'ASHA')).rejects.toThrow('nickname_taken')
    await expect(call('join_group', 'NOPE', 'Ravi')).rejects.toThrow('group_not_found')
    await expect(call('create_group', ' a ')).rejects.toThrow('invalid_nickname')
    await expect(submit(m, puzzleNumber() + 1, 1)).rejects.toThrow('wrong_day')
    await expect(submit(m, puzzleNumber(), 9)).rejects.toThrow()
    await expect(submit({ ...m, secret: crypto.randomUUID() }, puzzleNumber(), 1)).rejects.toThrow('not_allowed')
  })

  it('keeps the tables closed to the browser', async () => {
    for (const table of ['groups', 'players', 'scores'])
      await expect(db.query(`select * from public.${table}`)).rejects.toThrow('permission denied')
  })
})
