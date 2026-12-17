import { Modal } from '../../components/Modal'
import type { Mode } from '../../domain/modes'
import { computeStats, type DayResult } from '../../domain/stats'

export function StatsModal({ mode, history, today, onClose }: { mode: Mode; history: DayResult[]; today: number; onClose: () => void }) {
  const stats = computeStats(history, today)
  const most = Math.max(1, ...stats.distribution)
  const todays = history.find((d) => d.puzzle === today)?.guesses

  return (
    <Modal title={`Your ${mode.name} stats`} onClose={onClose}>
      <dl className="mb-6 grid grid-cols-4 gap-2 text-center">
        {(
          [
            ['Played', stats.played],
            ['Won', `${stats.winRate}%`],
            ['Streak', stats.streak],
            ['Best', stats.best],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-soft text-sm">{label}</dt>
            <dd className="text-3xl font-extrabold">{value}</dd>
          </div>
        ))}
      </dl>
      <h3 className="mb-2 font-extrabold">Guesses needed</h3>
      <ol className="space-y-1">
        {stats.distribution.map((count, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="w-4 font-semibold">{i + 1}</span>
            <span
              className={`rounded-sm px-2 text-right font-semibold ${todays === i + 1 ? 'bg-board text-tar' : 'bg-land'}`}
              style={{ width: `${8 + (count / most) * 85}%` }}
            >
              {count}
            </span>
          </li>
        ))}
      </ol>
      <p className="text-soft mt-5 text-sm">Daily games only. Saved in this browser.</p>
    </Modal>
  )
}
