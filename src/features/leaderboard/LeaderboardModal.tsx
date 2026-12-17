import { useEffect, useState, type FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { ShareButton } from '../../components/ShareButton'
import { inviteUrl } from '../../domain/challenge'
import type { Mode } from '../../domain/modes'
import type { DayResult } from '../../domain/stats'
import { getMembership, isOnline, leaderboard, type Membership, type Row } from '../../services/leaderboard'
import { remove, save } from '../../services/storage'

function JoinForm({ invite, onJoined }: { invite?: string; onJoined: (m: Membership) => void }) {
  const [nickname, setNickname] = useState('')
  const [code, setCode] = useState(invite ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const ready = nickname.trim().length >= 2 && !busy

  async function run(action: () => Promise<Membership>) {
    setBusy(true)
    setError('')
    try {
      onJoined(await action())
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (ready && code.trim()) run(() => leaderboard.joinGroup(code, nickname))
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <p className="text-lg leading-snug">
        {invite
          ? `You're invited to group ${invite}. Choose a name to join. No sign-up needed.`
          : "Start a group and share its code, or join a friend's group. No sign-up needed."}
      </p>
      <label className="block">
        <span className="mb-1 block font-semibold">Your name in the group</span>
        <input className="field" maxLength={16} value={nickname} onChange={(e) => setNickname(e.target.value)} />
      </label>
      {!invite && (
        <button
          type="button"
          className="btn-main w-full"
          disabled={!ready}
          onClick={() => run(() => leaderboard.createGroup(nickname.trim()))}
        >
          Start a group
        </button>
      )}
      <div className={invite ? '' : 'border-line border-t pt-4'}>
        <label className="block">
          <span className="mb-1 block font-semibold">{invite ? 'Group code' : 'Have a group code?'}</span>
          <input
            className="field uppercase"
            placeholder="MANGO4821"
            autoCapitalize="characters"
            autoComplete="off"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        <button className={`mt-3 w-full ${invite ? 'btn-main' : 'btn-plain'}`} disabled={!ready || !code.trim()}>
          Join group
        </button>
      </div>
      {error && <p role="alert" className="text-far font-semibold">{error}</p>}
    </form>
  )
}

const todayText = (today: Row['today']) => (today === undefined ? 'Not yet' : today === null ? 'X/6' : `${today}/6`)

interface BoardProps {
  member: Membership
  mode: Mode
  todayScore?: DayResult
  onLeave: () => void
}

function Board({ member, mode, todayScore, onLeave }: BoardProps) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { puzzle, guesses } = todayScore ?? {}

  useEffect(() => {
    let stale = false
    async function refresh() {
      setError('')
      try {
        // Sending again is harmless: only the first result for a day counts.
        if (puzzle !== undefined && guesses !== undefined) await leaderboard.submit(member, { mode: mode.id, puzzle, guesses })
        const next = await leaderboard.rows(member, mode.id)
        if (!stale) setRows(next)
      } catch (e) {
        if (!stale) setError((e as Error).message)
      }
    }
    refresh()
    return () => {
      stale = true
    }
  }, [member, mode.id, puzzle, guesses, attempt])

  return (
    <div className="space-y-4">
      {isOnline ? (
        <div className="bg-board text-tar flex items-center justify-between gap-3 rounded-md p-3">
          <p>
            Group code <strong className="block text-2xl leading-none font-extrabold">{member.code}</strong>
          </p>
          <ShareButton
            className="btn bg-tar text-white"
            label="Invite"
            text={`Join my Where Am I group ${member.code}\n${inviteUrl(member.code)}`}
          />
        </div>
      ) : (
        <p className="bg-page rounded-md p-3">
          Preview: the online leaderboard isn't connected yet, so this shows only your own scores on this device.
        </p>
      )}
      {error && (
        <p role="alert">
          {error}{' '}
          <button className="text-rail font-semibold underline" onClick={() => setAttempt(attempt + 1)}>
            Try again
          </button>
        </p>
      )}
      {!rows && !error && <p className="text-soft">Loading scores…</p>}
      {rows && (
        <table className="w-full text-left text-lg">
          <thead className="text-soft text-sm">
            <tr>
              <th className="py-1 font-normal">Player</th>
              <th className="text-right font-normal">Today</th>
              <th className="text-right font-normal">7-day points</th>
            </tr>
          </thead>
          <tbody className="divide-line divide-y">
            {rows.map((r) => (
              <tr key={r.nickname} className={r.isMe ? 'font-extrabold' : ''}>
                <td className="max-w-36 truncate py-2">
                  {r.nickname}
                  {r.isMe && ' (you)'}
                </td>
                <td className="text-right tabular-nums">{todayText(r.today)}</td>
                <td className="text-right tabular-nums">{r.week}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-soft text-sm">These are {mode.name} scores; switch modes to see the other board. A first-guess win is worth 6 points, a sixth-guess win 1.</p>
      <button
        className="text-rail min-h-11 font-semibold underline"
        onClick={() => confirm('Leave this group on this device? You would need a new name to rejoin.') && onLeave()}
      >
        Leave group
      </button>
    </div>
  )
}

interface Props {
  mode: Mode
  todayScore?: DayResult
  /** Group code from an invite link. */
  invite?: string
  onClose: () => void
}

export function LeaderboardModal({ mode, todayScore, invite, onClose }: Props) {
  const [member, setMember] = useState(() => getMembership())

  return (
    <Modal title={`Friends: ${mode.name}`} onClose={onClose}>
      {member && invite && invite !== member.code && (
        <p className="bg-page mb-4 rounded-md p-3">
          You're invited to group {invite}, but you're already in this one. Leave it first to switch.
        </p>
      )}
      {member ? (
        <Board
          member={member}
          mode={mode}
          todayScore={todayScore}
          onLeave={() => {
            remove('group')
            setMember(null)
          }}
        />
      ) : (
        <JoinForm
          invite={invite}
          onJoined={(m) => {
            save('group', m)
            setMember(m)
          }}
        />
      )}
    </Modal>
  )
}
