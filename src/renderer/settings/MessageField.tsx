import { useState } from 'react'
import { DEFAULT_MESSAGE, MAX_MESSAGE_LENGTH } from '../../shared/settings'

interface Props {
  saved: string
  onChange: (message: string) => void
}

export function MessageField({ saved, onChange }: Props) {
  // Saved text comes back trimmed and a moment later, which would disturb the typing.
  const [draft, setDraft] = useState(saved)

  return (
    <label className="block">
      <span className="block text-sm">Message</span>
      <input
        type="text"
        className="mt-2 block w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        placeholder={DEFAULT_MESSAGE}
        maxLength={MAX_MESSAGE_LENGTH}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value)
          onChange(event.target.value)
        }}
      />
      <span className="mt-1 block text-xs text-slate-500">
        What the character says, up to {MAX_MESSAGE_LENGTH} characters. Leave it empty for the usual
        text.
      </span>
    </label>
  )
}
