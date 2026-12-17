import { useState } from 'react'

const isTouch = () => matchMedia('(pointer: coarse)').matches

/** Opens the phone's share sheet (WhatsApp and so on); copies to the clipboard on a computer. */
export function ShareButton({ text, label, className = 'btn-main' }: { text: string; label: string; className?: string }) {
  const [note, setNote] = useState('')

  async function share() {
    if (isTouch() && navigator.share) {
      try {
        await navigator.share({ text })
        return
      } catch (error) {
        if ((error as Error).name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(text)
      setNote('Copied. Paste it anywhere.')
    } catch {
      setNote("Couldn't copy. Select the text and copy it yourself.")
    }
    setTimeout(() => setNote(''), 2500)
  }

  return (
    <button className={className} onClick={share} aria-live="polite">
      {note || label}
    </button>
  )
}
