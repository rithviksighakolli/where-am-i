import { useState } from 'react'
import { Modal } from '../../components/Modal'
import { ShareButton } from '../../components/ShareButton'
import { challengeUrl } from '../../domain/challenge'
import { PUZZLES, getCity } from '../../domain/cities'

const OPTIONS = PUZZLES.map((p) => getCity(p.id)!).sort((a, b) => a.name.localeCompare(b.name))

export function ChallengeModal({ onClose }: { onClose: () => void }) {
  const [id, setId] = useState(OPTIONS[0]!.id)
  const url = challengeUrl(id)

  return (
    <Modal title="Challenge a friend" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-lg leading-snug">Pick a city and send the link. Your friend gets the same clues and six guesses.</p>
        <label className="block">
          <span className="mb-1 block font-semibold">City to guess</span>
          <select className="field" value={id} onChange={(e) => setId(e.target.value)}>
            {OPTIONS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <p className="bg-page rounded-md p-3 text-sm break-all select-all">{url}</p>
        <ShareButton
          className="btn-main w-full"
          label="Share challenge"
          text={`Can you guess the Indian city I picked? Six tries.\n${url}`}
        />
      </div>
    </Modal>
  )
}
