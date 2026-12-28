import Store from 'electron-store'
import { parseSettings, type Settings } from '../shared/settings'
import { parsePlace, type Place } from './companion-place'
import type { Schedule } from './scheduler'
import { parseSipLog, type SipLog } from './sip-log'

export function parseSchedule(raw: unknown): Schedule | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  if (!('dueAt' in raw) || !('kind' in raw)) return undefined
  const { dueAt, kind } = raw
  if (typeof dueAt !== 'number' || !Number.isFinite(dueAt)) return undefined
  if (kind !== 'interval' && kind !== 'snooze') return undefined
  return { dueAt, kind }
}

/**
 * Everything the app remembers, in one JSON file. Values are checked when read,
 * because the file can be edited or damaged. Create this only after the userData
 * path is set, because the file is stored there.
 */
export class AppStore {
  readonly #store = new Store<Record<string, unknown>>({ clearInvalidConfig: true })

  get schedule(): Schedule | undefined {
    return parseSchedule(this.#store.get('schedule'))
  }
  saveSchedule(schedule: Schedule): void {
    this.#store.set('schedule', schedule)
  }

  get settings(): Settings {
    return parseSettings(this.#store.get('settings'))
  }
  set settings(settings: Settings) {
    this.#store.set('settings', settings)
  }

  get sips(): SipLog {
    return parseSipLog(this.#store.get('sips'))
  }
  set sips(sips: SipLog) {
    this.#store.set('sips', sips)
  }

  /** 0 when not paused. */
  get pausedUntil(): number {
    const time = this.#store.get('pausedUntil')
    return typeof time === 'number' ? time : 0
  }
  set pausedUntil(time: number) {
    this.#store.set('pausedUntil', time)
  }

  get place(): Place | undefined {
    return parsePlace(this.#store.get('place'))
  }
  set place(place: Place | undefined) {
    if (place) this.#store.set('place', place)
    else this.#store.delete('place')
  }
}
