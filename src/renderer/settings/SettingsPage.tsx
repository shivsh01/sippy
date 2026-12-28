import { useEffect, useState } from 'react'
import { INTERVALS_MIN, MAX_DAILY_GOAL, type Settings } from '../../shared/settings'
import type { SettingsState } from '../../shared/settings-bridge'
import { Button, Section, Toggle } from './controls'
import { MessageField } from './MessageField'
import { statusText } from './status-text'
import { WeekChart } from './WeekChart'

const api = window.settingsApi

function days(count: number): string {
  return `${String(count)} ${count === 1 ? 'day' : 'days'}`
}

export function SettingsPage() {
  const [state, setState] = useState<SettingsState>()

  useEffect(() => {
    const stopListening = api.onState(setState)
    api.getState().then(setState, console.error)
    return stopListening
  }, [])

  if (!state) return null

  const { settings, stats, startAtLogin } = state
  const { workingHours } = settings
  const today = stats.week.at(-1)?.count ?? 0
  const paused = state.pausedUntil !== undefined

  const change = (changes: Partial<Settings>) => {
    const next = { ...settings, ...changes }
    // Show the change at once. The main process saves it and sends back the result.
    setState({ ...state, settings: next })
    api.send({ type: 'update', settings: next })
  }

  return (
    <main className="min-h-screen space-y-3 bg-slate-50 p-4 text-slate-800">
      <header className="flex items-center justify-between gap-4 px-1">
        <p role="status" className="text-sm text-slate-700">
          {statusText(state)}
        </p>
        <Button
          onClick={() => {
            api.send({ type: 'pause', on: !paused })
          }}
        >
          {paused ? 'Resume' : 'Pause for 1 hour'}
        </Button>
      </header>

      <Section title="Today">
        <div className="flex items-baseline justify-between">
          <p>
            <span className="text-3xl font-semibold text-slate-900">{today}</span>
            <span className="text-sm text-slate-600"> of {settings.dailyGoal} sips</span>
          </p>
          <p className="text-sm text-slate-600">
            Streak: {days(stats.streak)} · Best: {days(stats.bestStreak)}
          </p>
        </div>
        <WeekChart week={stats.week} goal={settings.dailyGoal} />
      </Section>

      <Section title="Reminders">
        <fieldset>
          <legend className="mb-2 text-sm">Remind me every</legend>
          <div className="grid grid-cols-4 gap-2">
            {INTERVALS_MIN.map((minutes) => (
              <label
                key={minutes}
                className="cursor-pointer rounded-lg border border-slate-300 py-1.5 text-center text-sm has-checked:border-blue-600 has-checked:bg-blue-600 has-checked:font-semibold has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600"
              >
                <input
                  type="radio"
                  name="interval"
                  className="sr-only"
                  checked={settings.intervalMin === minutes}
                  onChange={() => {
                    change({ intervalMin: minutes })
                  }}
                />
                {minutes} min
              </label>
            ))}
          </div>
        </fieldset>

        <Toggle
          label="Only during working hours"
          hint="The end can be after midnight, such as 22:00 to 06:00."
          checked={workingHours.enabled}
          onChange={(enabled) => {
            change({ workingHours: { ...workingHours, enabled } })
          }}
        />
        {workingHours.enabled && (
          <div className="flex gap-4 text-sm">
            {(['start', 'end'] as const).map((edge) => (
              <label key={edge} className="flex items-center gap-2">
                {edge === 'start' ? 'From' : 'To'}
                <input
                  type="time"
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1"
                  value={workingHours[edge]}
                  onChange={(event) => {
                    // Empty while the user is still typing a time.
                    if (event.target.value) {
                      change({ workingHours: { ...workingHours, [edge]: event.target.value } })
                    }
                  }}
                />
              </label>
            ))}
          </div>
        )}

        <MessageField
          saved={settings.message}
          onChange={(message) => {
            change({ message })
          }}
        />

        <div className="flex items-center justify-between">
          <span className="text-sm">Daily goal</span>
          <div className="flex items-center gap-3">
            <Button
              label="Lower the goal"
              disabled={settings.dailyGoal <= 1}
              onClick={() => {
                change({ dailyGoal: settings.dailyGoal - 1 })
              }}
            >
              −
            </Button>
            <span aria-live="polite" className="w-14 text-center text-sm tabular-nums">
              {settings.dailyGoal} {settings.dailyGoal === 1 ? 'sip' : 'sips'}
            </span>
            <Button
              label="Raise the goal"
              disabled={settings.dailyGoal >= MAX_DAILY_GOAL}
              onClick={() => {
                change({ dailyGoal: settings.dailyGoal + 1 })
              }}
            >
              +
            </Button>
          </div>
        </div>
      </Section>

      <Section title="App">
        <Toggle
          label="Start with Windows"
          {...(startAtLogin === undefined && { hint: 'Available in the Windows app.' })}
          checked={startAtLogin ?? false}
          disabled={startAtLogin === undefined}
          onChange={(on) => {
            api.send({ type: 'startAtLogin', on })
          }}
        />
        <Toggle
          label="Sound"
          hint="A soft chime when the character speaks."
          checked={settings.sound}
          onChange={(sound) => {
            change({ sound })
          }}
        />
        <Toggle
          label="Reduced animation"
          hint="The character fades in and stands still."
          checked={settings.reducedAnimation}
          onChange={(reducedAnimation) => {
            change({ reducedAnimation })
          }}
        />
        <div className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm">Position</span>
            <span className="block text-xs text-slate-500">
              Drag the character to move it, also to another monitor.
            </span>
          </span>
          <Button
            disabled={!state.moved}
            onClick={() => {
              api.send({ type: 'resetPosition' })
            }}
          >
            Reset
          </Button>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span>
            <span className="block text-sm">Character</span>
            <span className="block text-xs text-slate-500">
              {state.characterProblem === undefined
                ? 'Playing video clips.'
                : `Built-in water drop, because ${state.characterProblem}.`}
            </span>
          </span>
          <Button
            onClick={() => {
              api.send({ type: 'openCharacterFolder' })
            }}
          >
            Open folder
          </Button>
        </div>
      </Section>

      <footer className="flex items-center justify-between gap-4 px-1 text-xs text-slate-500">
        <span>
          {api.appName} {state.version}
        </span>
        {state.updateVersion !== undefined && (
          <Button
            onClick={() => {
              api.send({ type: 'installUpdate' })
            }}
          >
            Restart to update to {state.updateVersion}
          </Button>
        )}
      </footer>
    </main>
  )
}
