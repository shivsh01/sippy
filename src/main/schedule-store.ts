import Store from 'electron-store'
import type { Schedule } from './scheduler'

export function parseSchedule(raw: unknown): Schedule | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined
  if (!('dueAt' in raw) || !('kind' in raw)) return undefined
  const { dueAt, kind } = raw
  if (typeof dueAt !== 'number' || !Number.isFinite(dueAt)) return undefined
  if (kind !== 'interval' && kind !== 'snooze') return undefined
  return { dueAt, kind }
}

/** Create this only after the userData path is set, because the file is stored there. */
export function createScheduleStore() {
  const store = new Store<{ schedule?: Schedule }>({ clearInvalidConfig: true })
  return {
    load: () => parseSchedule(store.get('schedule')),
    save: (schedule: Schedule) => {
      store.set('schedule', schedule)
    }
  }
}
