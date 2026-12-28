import type { DaySummary } from '../../shared/settings-bridge'

const PLOT_HEIGHT = 96

function dateOf(day: string): Date {
  return new Date(`${day}T12:00`)
}

/** Sips per day for the last seven days, with today's goal as a line. */
export function WeekChart({ week, goal }: { week: DaySummary[]; goal: number }) {
  const top = Math.max(goal, ...week.map((day) => day.count)) * 1.1
  const height = (value: number) => (value / top) * PLOT_HEIGHT

  return (
    <figure>
      <figcaption className="mb-6 text-xs text-slate-500">Sips per day, last 7 days</figcaption>
      <div className="relative border-b border-slate-300 pr-14" style={{ height: PLOT_HEIGHT }}>
        <ol className="flex h-full">
          {week.map(({ day, count, goal: dayGoal }, index) => {
            const isToday = index === week.length - 1
            const name = dateOf(day).toLocaleDateString([], { weekday: 'long' })
            const summary = `${isToday ? 'Today' : name}: ${String(count)} of ${String(dayGoal)}`
            return (
              <li
                key={day}
                tabIndex={0}
                aria-label={summary}
                className="group relative flex h-full flex-1 items-end justify-center rounded-t outline-none hover:bg-slate-50 focus-visible:bg-slate-100"
              >
                <div
                  className="w-6 rounded-t bg-blue-600"
                  style={{ height: height(count) }}
                  data-count={count}
                />
                {isToday && count > 0 && (
                  <span
                    className="absolute bg-white/80 px-0.5 text-xs font-semibold text-slate-800"
                    style={{ bottom: height(count) + 2 }}
                  >
                    {count}
                  </span>
                )}
                <span
                  className={`pointer-events-none absolute -top-5 z-10 hidden rounded bg-slate-800 px-2 py-1 text-xs whitespace-nowrap text-white group-hover:block group-focus-visible:block ${isToday ? 'right-0' : ''}`}
                >
                  {summary}
                </span>
              </li>
            )
          })}
        </ol>
        <div
          className="pointer-events-none absolute inset-x-0 border-t-[1.5px] border-dashed border-slate-500"
          style={{ bottom: height(goal) }}
        >
          <span className="absolute right-0 bottom-0.5 text-xs text-slate-600">Goal {goal}</span>
        </div>
      </div>
      <div className="flex pt-1 pr-14 text-center text-xs" aria-hidden>
        {week.map(({ day }, index) => (
          <span
            key={day}
            className={`flex-1 ${index === week.length - 1 ? 'font-semibold text-slate-900' : 'text-slate-500'}`}
          >
            {dateOf(day).toLocaleDateString([], { weekday: 'short' })}
          </span>
        ))}
      </div>
    </figure>
  )
}
