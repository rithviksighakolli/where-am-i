import { useState } from 'react'
import type { Clue } from '../../domain/types'
import { OutlineShape } from '../map/OutlineShape'

/** Shows one clue at a time. Earlier clues stay available under their numbers. */
export function CluePanel({ clues, unlocked }: { clues: Clue[]; unlocked: number }) {
  const [picked, setPicked] = useState<{ index: number; unlocked: number } | null>(null)
  // A newly unlocked clue always takes over from one the player went back to.
  const index = picked?.unlocked === unlocked ? picked.index : unlocked - 1
  const clue = clues[index]!

  return (
    <section aria-label="Clues" className="bg-card border-line overflow-hidden rounded-lg border">
      <div className="border-line flex border-b">
        {clues.map((_, i) => (
          <button
            key={i}
            disabled={i >= unlocked}
            aria-label={`Clue ${i + 1}${i >= unlocked ? ', locked' : ''}`}
            aria-current={i === index}
            onClick={() => setPicked({ index: i, unlocked })}
            className="disabled:text-soft/50 aria-[current=true]:bg-board aria-[current=true]:text-tar border-line min-h-11 flex-1 border-r text-lg font-extrabold last:border-r-0"
          >
            {i + 1}
          </button>
        ))}
      </div>
      <div aria-live="polite" className="flex min-h-28 items-center p-4">
        {clue.type === 'text' ? (
          <p className="text-xl leading-snug font-semibold text-balance">{clue.text}</p>
        ) : (
          <div className="w-full">
            <p className="text-soft mb-2">
              {clue.outline.kind === 'district' ? 'This is the outline of my district.' : 'This is my outline on the map.'}
            </p>
            <OutlineShape outline={clue.outline} />
          </div>
        )}
      </div>
    </section>
  )
}
