import type { Answer } from '../../shared/companion-messages'

const BUTTON = 'cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold'

/** Longer messages get a wider bubble and smaller text, so they still fit above the character. */
const SHORT_MESSAGE_LENGTH = 30

interface Props {
  message: string
  /** Appears without the pop animation. */
  still: boolean
  onAnswer: (answer: Answer) => void
}

export function SpeechBubble({ message, still, onAnswer }: Props) {
  const isShort = message.length <= SHORT_MESSAGE_LENGTH
  return (
    <section
      data-solid
      className={`bubble ${still ? '' : 'bubble-pop'} relative mr-4 mb-4 ${isShort ? 'w-64' : 'w-72'} rounded-2xl border border-slate-200 bg-white p-4 text-slate-800`}
    >
      <p
        className={`${isShort ? 'text-base/snug' : 'text-sm/5'} line-clamp-3 font-semibold wrap-anywhere`}
      >
        {message}
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          className={`${BUTTON} bg-blue-600 text-white hover:bg-blue-700`}
          onClick={() => {
            onAnswer('drank')
          }}
        >
          Drank it
        </button>
        <button
          type="button"
          className={`${BUTTON} bg-slate-100 text-slate-700 hover:bg-slate-200`}
          onClick={() => {
            onAnswer('later')
          }}
        >
          Later
        </button>
      </div>
    </section>
  )
}
