import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { ShareButton } from '../../components/ShareButton'
import { challengeUrl } from '../../domain/challenge'
import type { Mode } from '../../domain/modes'
import { PLURAL, getPlace } from '../../domain/places'

export function ChallengeModal({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const options = mode.puzzles.map((p) => getPlace(p.id)!).sort((a, b) => a.name.localeCompare(b.name))
  const kinds = [...new Set(options.map((p) => p.kind))].sort()
  const [id, setId] = useState(options[0]!.id)
  const kind = getPlace(id)!.kind
  const url = challengeUrl(id)

  return (
    <Modal title="Challenge a friend" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-lg leading-snug">Pick a {mode.noun} and send the link. Your friend gets the same clues and six guesses.</p>
        <label className="block">
          <span className="mb-1 block font-semibold"><span className="capitalize">{mode.noun}</span> to guess</span>
          <select className="field" value={id} onChange={(e) => setId(e.target.value)}>
            {kinds.map((k) => (
              <optgroup key={k} label={PLURAL[k][0]!.toUpperCase() + PLURAL[k].slice(1)}>
                {options
                  .filter((p) => p.kind === k)
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="bg-page rounded-md p-3 text-sm break-all select-all">{url}</p>
        <ShareButton
          className="btn-main w-full"
          label="Share challenge"
          text={`Can you guess the ${mode.id === 'india' ? 'Indian ' : ''}${kind} I picked? Six tries.\n${url}`}
        />
      </div>
    </Modal>
  )
}
