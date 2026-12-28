import type { Answer } from '../../shared/companion-messages'

const BUTTON = 'cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold'

interface Props {
  /** Appears without the pop animation. */
  still: boolean
  onAnswer: (answer: Answer) => void
}

export function SpeechBubble({ still, onAnswer }: Props) {
  return (
    <section
      data-solid
      className={`bubble ${still ? '' : 'bubble-pop'} relative mr-4 mb-4 w-64 rounded-2xl border border-slate-200 bg-white p-4 text-slate-800`}
    >
      <p className="font-semibold">Psst… time for a sip of water!</p>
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
